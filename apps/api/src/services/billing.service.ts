import type { RecordPaymentInput } from "@careflow/shared";
import { Prisma } from "@prisma/client";
import { logAudit } from "../lib/audit";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";

export const listInvoices = async (user: AuthenticatedUser) => {
  const where: Prisma.InvoiceWhereInput = {};
  if (user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({ where: { userId: user.id } });
    if (!patient) return [];
    where.patientId = patient.id;
  } else if (user.role === "RECEPTIONIST" && user.branchId) {
    where.branchId = user.branchId;
  } else if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) {
    return [];
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      patient: { select: { id: true, patientCode: true, fullName: true } },
      branch: { select: { id: true, code: true, name: true } },
      payments: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return invoices.map((inv) => ({
    ...inv,
    subtotal: Number(inv.subtotal),
    discount: Number(inv.discount),
    total: Number(inv.total),
    paidAmount: Number(inv.paidAmount),
    balanceDue: Math.max(0, Number(inv.total) - Number(inv.paidAmount)),
    payments: inv.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
  }));
};

export const recordPayment = async (
  user: AuthenticatedUser,
  invoiceId: string,
  input: RecordPaymentInput,
  ipAddress?: string,
) => {
  const existing = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!existing) {
    throw new AppError(404, "INVOICE_NOT_FOUND", "Invoice not found");
  }

  if (existing.status === "CANCELLED") {
    throw new AppError(400, "INVOICE_CANCELLED", "Cannot record payment on a cancelled invoice");
  }

  if (input.version !== undefined && existing.version !== input.version) {
    throw new AppError(
      409,
      "VERSION_CONFLICT",
      "Invoice was modified by another user. Please refresh and try again.",
      { expectedVersion: input.version, currentVersion: existing.version },
    );
  }

  const total = Number(existing.total);
  const currentPaid = Number(existing.paidAmount);

  let nextPaid = currentPaid;
  let nextStatus = existing.status;

  if (input.type === "PAYMENT") {
    nextPaid = currentPaid + input.amount;
    if (nextPaid > total + 0.001) {
      throw new AppError(
        400,
        "OVERPAYMENT",
        `Payment exceeds remaining balance of ${(total - currentPaid).toFixed(2)}`,
      );
    }
    nextStatus = nextPaid >= total ? "PAID" : "PARTIAL";
  } else {
    if (input.amount > currentPaid + 0.001) {
      throw new AppError(
        400,
        "INVALID_REFUND",
        `Refund exceeds paid amount of ${currentPaid.toFixed(2)}`,
      );
    }
    nextPaid = currentPaid - input.amount;
    nextStatus = nextPaid <= 0 ? "REFUNDED" : "PARTIAL";
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updateRes = await tx.invoice.updateMany({
      where: { id: invoiceId, version: existing.version },
      data: {
        paidAmount: new Prisma.Decimal(nextPaid.toFixed(2)),
        status: nextStatus,
        version: { increment: 1 },
      },
    });

    if (updateRes.count === 0) {
      throw new AppError(409, "VERSION_CONFLICT", "Invoice was modified concurrently.");
    }

    const payment = await tx.payment.create({
      data: {
        invoiceId,
        amount: new Prisma.Decimal(input.amount.toFixed(2)),
        method: input.method,
        type: input.type,
        reference: input.reference,
        note: input.note,
        recordedById: user.id,
      },
    });

    await logAudit(
      {
        actorId: user.id,
        action: input.type === "REFUND" ? "INVOICE_REFUND_RECORDED" : "INVOICE_PAYMENT_RECORDED",
        entityType: "Invoice",
        entityId: invoiceId,
        before: { paidAmount: currentPaid, status: existing.status },
        after: { paidAmount: nextPaid, status: nextStatus, paymentAmount: input.amount },
        reason: input.note,
        ipAddress,
      },
      tx,
    );

    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
    return {
      invoice: {
        ...invoice,
        subtotal: Number(invoice.subtotal),
        discount: Number(invoice.discount),
        total: Number(invoice.total),
        paidAmount: Number(invoice.paidAmount),
        balanceDue: Math.max(0, Number(invoice.total) - Number(invoice.paidAmount)),
      },
      payment: { ...payment, amount: Number(payment.amount) },
    };
  });

  return updated;
};

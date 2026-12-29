import {
  LAB_ALLOWED_TRANSITIONS,
  type CreateLabOrderInput,
  type LabOrderStatus,
  type UpdateLabOrderStatusInput,
} from "@careflow/shared";
import type { Prisma } from "@prisma/client";
import { logAudit } from "../lib/audit";
import { generateCode } from "../lib/codes";
import { AppError } from "../lib/errors";
import { sendNotification } from "../lib/notify";
import { prisma } from "../lib/prisma";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";

export const listDiagnosticTests = async () => {
  const tests = await prisma.diagnosticTest.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
  return tests.map((t) => ({ ...t, price: Number(t.price) }));
};

export const createLabOrder = async (
  user: AuthenticatedUser,
  input: CreateLabOrderInput,
  ipAddress?: string,
) => {
  let patientId = input.patientId;
  if (user.role === "PATIENT") {
    const own = await prisma.patient.findUnique({ where: { userId: user.id } });
    if (!own) {
      throw new AppError(404, "PATIENT_NOT_FOUND", "Patient profile not found");
    }
    patientId = own.id;
  } else if (!patientId) {
    throw new AppError(400, "PATIENT_REQUIRED", "patientId is required when ordering as staff");
  }

  const [patient, test, branch] = await Promise.all([
    prisma.patient.findUnique({ where: { id: patientId } }),
    prisma.diagnosticTest.findUnique({ where: { id: input.diagnosticTestId } }),
    prisma.branch.findUnique({ where: { id: input.branchId } }),
  ]);

  if (!patient) throw new AppError(404, "PATIENT_NOT_FOUND", "Patient not found");
  if (!test || !test.isActive)
    throw new AppError(404, "DIAGNOSTIC_TEST_NOT_FOUND", "Diagnostic test not found");
  if (!branch || !branch.isActive) throw new AppError(404, "BRANCH_NOT_FOUND", "Branch not found");

  const result = await prisma.$transaction(async (tx) => {
    const labOrder = await tx.labOrder.create({
      data: {
        orderCode: generateCode("CF-L"),
        patientId: patient.id,
        diagnosticTestId: test.id,
        branchId: branch.id,
        status: "ORDERED",
        sampleBarcode: generateCode("SMP"),
      },
      include: {
        diagnosticTest: true,
        branch: { select: { id: true, code: true, name: true } },
        patient: { select: { id: true, patientCode: true, fullName: true } },
      },
    });

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber: generateCode("CF-INV"),
        patientId: patient.id,
        branchId: branch.id,
        labOrderId: labOrder.id,
        subtotal: test.price,
        discount: 0,
        total: test.price,
        paidAmount: 0,
        status: "UNPAID",
      },
    });

    await logAudit(
      {
        actorId: user.id,
        action: "LAB_ORDER_CREATED",
        entityType: "LabOrder",
        entityId: labOrder.id,
        after: {
          orderCode: labOrder.orderCode,
          testCode: test.code,
          sampleBarcode: labOrder.sampleBarcode,
          invoiceNumber: invoice.invoiceNumber,
        },
        ipAddress,
      },
      tx,
    );

    return { labOrder, invoice };
  });

  return {
    ...result.labOrder,
    diagnosticTest: { ...result.labOrder.diagnosticTest, price: Number(test.price) },
    invoice: {
      id: result.invoice.id,
      invoiceNumber: result.invoice.invoiceNumber,
      total: Number(result.invoice.total),
      status: result.invoice.status,
    },
  };
};

export const listLabOrders = async (user: AuthenticatedUser) => {
  const where: Prisma.LabOrderWhereInput = {};
  if (user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({ where: { userId: user.id } });
    if (!patient) return [];
    where.patientId = patient.id;
  } else if (user.role === "LAB_TECH" && user.branchId) {
    where.branchId = user.branchId;
  }

  return prisma.labOrder.findMany({
    where,
    include: {
      patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
      diagnosticTest: { select: { id: true, code: true, name: true, category: true, price: true } },
      branch: { select: { id: true, code: true, name: true } },
      assignedTech: { select: { id: true, fullName: true } },
      approvedBy: { select: { id: true, fullName: true } },
      invoice: { select: { id: true, invoiceNumber: true, total: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const updateLabOrderStatus = async (
  user: AuthenticatedUser,
  orderId: string,
  input: UpdateLabOrderStatusInput,
  ipAddress?: string,
) => {
  const existing = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: {
      patient: { select: { id: true, userId: true, fullName: true } },
      diagnosticTest: { select: { name: true, code: true } },
      branch: { select: { name: true } },
    },
  });

  if (!existing) {
    throw new AppError(404, "LAB_ORDER_NOT_FOUND", "Lab order not found");
  }

  const allowed = LAB_ALLOWED_TRANSITIONS[existing.status as LabOrderStatus];
  if (!allowed.includes(input.status)) {
    throw new AppError(
      400,
      "INVALID_STATE_TRANSITION",
      `Cannot transition lab order from ${existing.status} to ${input.status}`,
      { allowedTransitions: allowed },
    );
  }

  // Segregation of duties: only authorized approvers (DOCTOR or ADMIN) can publish reports.
  if (input.status === "PUBLISHED" && !["DOCTOR", "ADMIN"].includes(user.role)) {
    throw new AppError(
      403,
      "APPROVAL_REQUIRED",
      "Only a doctor or administrator can approve and publish diagnostic reports",
    );
  }

  if (input.version !== undefined && existing.version !== input.version) {
    throw new AppError(
      409,
      "VERSION_CONFLICT",
      "This lab order was updated by another user. Please refresh and try again.",
      { expectedVersion: input.version, currentVersion: existing.version },
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.labOrder.updateMany({
      where: { id: orderId, version: existing.version },
      data: {
        status: input.status,
        sampleBarcode: input.sampleBarcode ?? existing.sampleBarcode,
        resultSummary: input.resultSummary ?? existing.resultSummary,
        resultNotes: input.resultNotes ?? existing.resultNotes,
        reportUrl: input.reportUrl ?? existing.reportUrl,
        assignedTechId: user.role === "LAB_TECH" ? user.id : existing.assignedTechId,
        approvedById: input.status === "PUBLISHED" ? user.id : existing.approvedById,
        sampleCollectedAt: input.status === "SAMPLE_COLLECTED" ? now : existing.sampleCollectedAt,
        publishedAt: input.status === "PUBLISHED" ? now : existing.publishedAt,
        version: { increment: 1 },
      },
    });

    if (res.count === 0) {
      throw new AppError(409, "VERSION_CONFLICT", "Lab order was modified concurrently.");
    }

    await logAudit(
      {
        actorId: user.id,
        action: input.status === "PUBLISHED" ? "LAB_REPORT_PUBLISHED" : "LAB_ORDER_STATUS_UPDATED",
        entityType: "LabOrder",
        entityId: orderId,
        before: { status: existing.status, version: existing.version },
        after: { status: input.status, resultSummary: input.resultSummary },
        ipAddress,
      },
      tx,
    );

    if (input.status === "PUBLISHED" && existing.patient.userId) {
      await sendNotification(
        {
          userId: existing.patient.userId,
          channel: "IN_APP",
          title: "Diagnostic Report Ready",
          message: `Your ${existing.diagnosticTest.name} (${existing.orderCode}) report from ${existing.branch.name} is approved and ready to view.`,
          metadata: { labOrderId: orderId, orderCode: existing.orderCode },
        },
        tx,
      );
    }

    return tx.labOrder.findUniqueOrThrow({ where: { id: orderId } });
  });

  return updated;
};

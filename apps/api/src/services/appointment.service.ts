import type { BookAppointmentInput, CancelAppointmentInput } from "@careflow/shared";
import { Prisma } from "@prisma/client";
import { logAudit } from "../lib/audit";
import { formatDateOnly, generateCode, toDateOnly } from "../lib/codes";
import { AppError } from "../lib/errors";
import { eventBus } from "../lib/events";
import { sendNotification } from "../lib/notify";
import { prisma } from "../lib/prisma";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";

const resolvePatientForBooking = async (user: AuthenticatedUser, requestedPatientId?: string) => {
  if (user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({ where: { userId: user.id } });
    if (!patient) {
      throw new AppError(404, "PATIENT_NOT_FOUND", "Patient profile not found for this account");
    }
    return patient;
  }

  if (!requestedPatientId) {
    throw new AppError(400, "PATIENT_REQUIRED", "patientId is required when booking as staff");
  }

  const patient = await prisma.patient.findUnique({ where: { id: requestedPatientId } });
  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient not found");
  }
  return patient;
};

export const bookAppointment = async (
  user: AuthenticatedUser,
  input: BookAppointmentInput,
  ipAddress?: string,
) => {
  const patient = await resolvePatientForBooking(user, input.patientId);

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Atomic conditional slot claim — prevents double-booking under concurrent requests.
        const claimed = await tx.timeSlot.updateMany({
          where: { id: input.slotId, status: "AVAILABLE" },
          data: { status: "BOOKED", version: { increment: 1 } },
        });

        if (claimed.count === 0) {
          const exists = await tx.timeSlot.findUnique({ where: { id: input.slotId } });
          if (!exists) {
            throw new AppError(404, "SLOT_NOT_FOUND", "Time slot not found");
          }
          throw new AppError(
            409,
            "SLOT_UNAVAILABLE",
            "This time slot has already been booked or is unavailable",
          );
        }

        const slot = await tx.timeSlot.findUniqueOrThrow({
          where: { id: input.slotId },
          include: {
            doctor: { include: { user: { select: { fullName: true } } } },
            branch: { select: { id: true, name: true, code: true } },
          },
        });

        // 2. Compute next serial number for (doctor, branch, queueDate)
        const queueDate = toDateOnly(slot.startTime);
        const lastQueue = await tx.queueEntry.findFirst({
          where: { doctorId: slot.doctorId, branchId: slot.branchId, queueDate },
          orderBy: { serialNumber: "desc" },
          select: { serialNumber: true },
        });
        const serialNumber = (lastQueue?.serialNumber ?? 0) + 1;

        // 3. Create Appointment
        const appointment = await tx.appointment.create({
          data: {
            appointmentCode: generateCode("CF-A"),
            patientId: patient.id,
            doctorId: slot.doctorId,
            branchId: slot.branchId,
            slotId: slot.id,
            status: "CONFIRMED",
            reason: input.reason,
          },
        });

        // 4. Create QueueEntry linked to appointment
        const queueEntry = await tx.queueEntry.create({
          data: {
            appointmentId: appointment.id,
            doctorId: slot.doctorId,
            branchId: slot.branchId,
            queueDate,
            serialNumber,
            status: "WAITING",
          },
        });

        // 5. Auto-create Invoice using server-side doctor consultation fee (never trust client price)
        const fee = slot.doctor.consultationFee;
        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber: generateCode("CF-INV"),
            patientId: patient.id,
            branchId: slot.branchId,
            appointmentId: appointment.id,
            subtotal: fee,
            discount: 0,
            total: fee,
            paidAmount: 0,
            status: "UNPAID",
          },
        });

        // 6. Audit trail & simulated notification
        await logAudit(
          {
            actorId: user.id,
            action: "APPOINTMENT_BOOKED",
            entityType: "Appointment",
            entityId: appointment.id,
            after: {
              appointmentCode: appointment.appointmentCode,
              slotId: slot.id,
              patientId: patient.id,
              doctorId: slot.doctorId,
              serialNumber,
              invoiceNumber: invoice.invoiceNumber,
            },
            ipAddress,
          },
          tx,
        );

        if (patient.userId) {
          await sendNotification(
            {
              userId: patient.userId,
              channel: "IN_APP",
              title: "Appointment Confirmed",
              message: `Booked with ${slot.doctor.user.fullName} at ${slot.branch.name}. Your queue serial is #${serialNumber}.`,
              metadata: {
                appointmentId: appointment.id,
                appointmentCode: appointment.appointmentCode,
                serialNumber,
              },
            },
            tx,
          );
        }

        return { appointment, queueEntry, invoice, slot };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );

    eventBus.emitQueueEvent({
      doctorId: result.slot.doctorId,
      branchId: result.slot.branchId,
      queueDate: formatDateOnly(result.queueEntry.queueDate),
      type: "APPOINTMENT_BOOKED",
      timestamp: new Date().toISOString(),
    });

    return {
      id: result.appointment.id,
      appointmentCode: result.appointment.appointmentCode,
      status: result.appointment.status,
      version: result.appointment.version,
      reason: result.appointment.reason,
      slot: {
        id: result.slot.id,
        startTime: result.slot.startTime,
        endTime: result.slot.endTime,
      },
      doctor: {
        id: result.slot.doctorId,
        fullName: result.slot.doctor.user.fullName,
        specialty: result.slot.doctor.specialty,
      },
      branch: result.slot.branch,
      queue: {
        id: result.queueEntry.id,
        serialNumber: result.queueEntry.serialNumber,
        status: result.queueEntry.status,
        queueDate: formatDateOnly(result.queueEntry.queueDate),
      },
      invoice: {
        id: result.invoice.id,
        invoiceNumber: result.invoice.invoiceNumber,
        total: Number(result.invoice.total),
        status: result.invoice.status,
      },
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "SLOT_UNAVAILABLE", "This time slot has already been booked");
    }
    throw error;
  }
};

export const listAppointments = async (user: AuthenticatedUser) => {
  const where: Prisma.AppointmentWhereInput = {};

  if (user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({ where: { userId: user.id } });
    if (!patient) return [];
    where.patientId = patient.id;
  } else if (user.role === "DOCTOR") {
    const doctor = await prisma.doctor.findUnique({ where: { userId: user.id } });
    if (!doctor) return [];
    where.doctorId = doctor.id;
  } else if (user.role === "RECEPTIONIST" && user.branchId) {
    where.branchId = user.branchId;
  }

  return prisma.appointment.findMany({
    where,
    include: {
      patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
      doctor: {
        select: {
          id: true,
          specialty: true,
          user: { select: { fullName: true } },
        },
      },
      branch: { select: { id: true, code: true, name: true } },
      slot: { select: { id: true, startTime: true, endTime: true, status: true } },
      queueEntry: { select: { id: true, serialNumber: true, status: true, queueDate: true } },
      invoice: {
        select: { id: true, invoiceNumber: true, total: true, paidAmount: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const cancelAppointment = async (
  user: AuthenticatedUser,
  appointmentId: string,
  input: CancelAppointmentInput,
  ipAddress?: string,
) => {
  const existing = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: { select: { id: true, userId: true, fullName: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
      branch: { select: { id: true, name: true } },
      queueEntry: true,
    },
  });

  if (!existing) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment not found");
  }

  // Ownership / RBAC checks
  if (user.role === "PATIENT" && existing.patient.userId !== user.id) {
    throw new AppError(403, "FORBIDDEN", "You can only cancel your own appointments");
  }
  if (user.role === "DOCTOR" && existing.doctor.userId !== user.id) {
    throw new AppError(403, "FORBIDDEN", "You can only cancel your own appointments");
  }
  if (existing.status === "CANCELLED") {
    throw new AppError(409, "ALREADY_CANCELLED", "Appointment is already cancelled");
  }

  // Optimistic locking check when client supplies version
  if (input.version !== undefined && existing.version !== input.version) {
    throw new AppError(
      409,
      "VERSION_CONFLICT",
      "This appointment was modified by another user. Please refresh and try again.",
      { expectedVersion: input.version, currentVersion: existing.version },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const apptUpdate = await tx.appointment.updateMany({
      where: { id: appointmentId, version: existing.version },
      data: {
        status: "CANCELLED",
        cancellationReason: input.reason,
        version: { increment: 1 },
      },
    });

    if (apptUpdate.count === 0) {
      throw new AppError(
        409,
        "VERSION_CONFLICT",
        "This appointment was modified concurrently. Please refresh and try again.",
      );
    }

    if (input.releaseSlot) {
      await tx.timeSlot.update({
        where: { id: existing.slotId },
        data: { status: "AVAILABLE", version: { increment: 1 } },
      });
    } else {
      await tx.timeSlot.update({
        where: { id: existing.slotId },
        data: { status: "CANCELLED", version: { increment: 1 } },
      });
    }

    if (existing.queueEntry) {
      await tx.queueEntry.update({
        where: { id: existing.queueEntry.id },
        data: { status: "SKIPPED", version: { increment: 1 } },
      });
    }

    await logAudit(
      {
        actorId: user.id,
        action: "APPOINTMENT_CANCELLED",
        entityType: "Appointment",
        entityId: appointmentId,
        before: { status: existing.status, version: existing.version },
        after: { status: "CANCELLED", releaseSlot: input.releaseSlot },
        reason: input.reason,
        ipAddress,
      },
      tx,
    );

    if (existing.patient.userId) {
      await sendNotification(
        {
          userId: existing.patient.userId,
          channel: "IN_APP",
          title: "Appointment Cancelled",
          message: `Your appointment (${existing.appointmentCode}) with ${existing.doctor.user.fullName} at ${existing.branch.name} was cancelled. Reason: ${input.reason}`,
          metadata: { appointmentId, reason: input.reason },
        },
        tx,
      );
    }

    return tx.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
  });

  if (existing.queueEntry) {
    eventBus.emitQueueEvent({
      doctorId: existing.doctorId,
      branchId: existing.branchId,
      queueDate: formatDateOnly(existing.queueEntry.queueDate),
      type: "APPOINTMENT_CANCELLED",
      timestamp: new Date().toISOString(),
    });
  }

  return updated;
};

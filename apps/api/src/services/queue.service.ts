import type { UpdateQueueStatusInput } from "@careflow/shared";
import { logAudit } from "../lib/audit";
import { formatDateOnly, toDateOnly } from "../lib/codes";
import { AppError } from "../lib/errors";
import { eventBus } from "../lib/events";
import { sendNotification } from "../lib/notify";
import { prisma } from "../lib/prisma";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";

export const getQueueBoard = async (filters: {
  doctorId?: string;
  branchId?: string;
  date?: string;
}) => {
  const queueDate = filters.date
    ? new Date(`${filters.date}T00:00:00.000Z`)
    : toDateOnly(new Date());

  const entries = await prisma.queueEntry.findMany({
    where: {
      queueDate,
      ...(filters.doctorId ? { doctorId: filters.doctorId } : {}),
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
    },
    include: {
      doctor: {
        select: {
          id: true,
          specialty: true,
          avgConsultMins: true,
          user: { select: { fullName: true } },
        },
      },
      branch: { select: { id: true, code: true, name: true } },
      appointment: {
        select: {
          id: true,
          appointmentCode: true,
          patient: { select: { id: true, patientCode: true, fullName: true } },
        },
      },
    },
    orderBy: [{ doctorId: "asc" }, { serialNumber: "asc" }],
  });

  const activeByDoctor = new Map<string, number>();
  for (const e of entries) {
    if (e.status === "CALLED" || e.status === "IN_CONSULTATION") {
      activeByDoctor.set(e.doctorId, e.serialNumber);
    }
  }

  let waitingCount = 0;
  const waitingAheadByDoctor = new Map<string, number>();

  const enriched = entries.map((e) => {
    let patientsAhead = 0;
    if (e.status === "WAITING") {
      const ahead = waitingAheadByDoctor.get(e.doctorId) ?? 0;
      patientsAhead = ahead;
      waitingAheadByDoctor.set(e.doctorId, ahead + 1);
      waitingCount++;
    }

    const estimatedWaitMinutes =
      e.status === "WAITING" ? patientsAhead * e.doctor.avgConsultMins : 0;

    return {
      id: e.id,
      serialNumber: e.serialNumber,
      status: e.status,
      version: e.version,
      queueDate: formatDateOnly(e.queueDate),
      patientsAhead,
      estimatedWaitMinutes,
      currentServingSerial: activeByDoctor.get(e.doctorId) ?? null,
      calledAt: e.calledAt,
      startedAt: e.startedAt,
      completedAt: e.completedAt,
      doctor: {
        id: e.doctor.id,
        fullName: e.doctor.user.fullName,
        specialty: e.doctor.specialty,
      },
      branch: e.branch,
      appointment: {
        id: e.appointment.id,
        appointmentCode: e.appointment.appointmentCode,
        patient: e.appointment.patient,
      },
    };
  });

  return {
    date: formatDateOnly(queueDate),
    total: enriched.length,
    waitingCount,
    entries: enriched,
  };
};

export const updateQueueStatus = async (
  user: AuthenticatedUser,
  queueEntryId: string,
  input: UpdateQueueStatusInput,
  ipAddress?: string,
) => {
  const existing = await prisma.queueEntry.findUnique({
    where: { id: queueEntryId },
    include: {
      doctor: { include: { user: { select: { id: true, fullName: true } } } },
      branch: { select: { id: true, name: true } },
      appointment: {
        include: {
          patient: { select: { id: true, userId: true, fullName: true } },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError(404, "QUEUE_ENTRY_NOT_FOUND", "Queue entry not found");
  }

  if (user.role === "DOCTOR" && existing.doctor.user.id !== user.id) {
    throw new AppError(403, "FORBIDDEN", "Doctors can only manage their own queue");
  }

  if (input.version !== undefined && existing.version !== input.version) {
    throw new AppError(
      409,
      "VERSION_CONFLICT",
      "Queue entry was updated by another user. Please refresh.",
      { expectedVersion: input.version, currentVersion: existing.version },
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.queueEntry.updateMany({
      where: { id: queueEntryId, version: existing.version },
      data: {
        status: input.status,
        calledAt: input.status === "CALLED" ? now : existing.calledAt,
        startedAt: input.status === "IN_CONSULTATION" ? now : existing.startedAt,
        completedAt: input.status === "COMPLETED" ? now : existing.completedAt,
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      throw new AppError(409, "VERSION_CONFLICT", "Queue entry was modified concurrently.");
    }

    // Sync appointment status when consultation progresses
    if (input.status === "IN_CONSULTATION") {
      await tx.appointment.update({
        where: { id: existing.appointmentId },
        data: { status: "IN_PROGRESS", version: { increment: 1 } },
      });
    } else if (input.status === "COMPLETED") {
      await tx.appointment.update({
        where: { id: existing.appointmentId },
        data: { status: "COMPLETED", version: { increment: 1 } },
      });
    }

    await logAudit(
      {
        actorId: user.id,
        action: "QUEUE_STATUS_UPDATED",
        entityType: "QueueEntry",
        entityId: queueEntryId,
        before: { status: existing.status, version: existing.version },
        after: { status: input.status },
        ipAddress,
      },
      tx,
    );

    if (input.status === "CALLED" && existing.appointment.patient.userId) {
      await sendNotification(
        {
          userId: existing.appointment.patient.userId,
          channel: "IN_APP",
          title: "Your Turn Is Next!",
          message: `Serial #${existing.serialNumber} is now being called for ${existing.doctor.user.fullName} at ${existing.branch.name}.`,
          metadata: { queueEntryId, serialNumber: existing.serialNumber },
        },
        tx,
      );
    }

    return tx.queueEntry.findUniqueOrThrow({ where: { id: queueEntryId } });
  });

  eventBus.emitQueueEvent({
    doctorId: existing.doctorId,
    branchId: existing.branchId,
    queueDate: formatDateOnly(existing.queueDate),
    type: "QUEUE_UPDATED",
    timestamp: new Date().toISOString(),
  });

  return updated;
};

import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { signAccessToken } from "./lib/jwt";
import { prisma } from "./lib/prisma";

describe("appointment booking concurrency & optimistic locking", () => {
  const app = createApp();
  let testSlotId = "";
  let doctorId = "";
  let branchId = "";
  let patientUserToken = "";
  let adminToken = "";
  let createdAppointmentId = "";

  beforeAll(async () => {
    const doctor = await prisma.doctor.findFirstOrThrow();
    const branch = await prisma.branch.findFirstOrThrow();
    const patientUser = await prisma.user.findUniqueOrThrow({
      where: { email: "patient@careflow.demo" },
    });
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: "admin@careflow.demo" },
    });

    doctorId = doctor.id;
    branchId = branch.id;

    patientUserToken = signAccessToken({
      sub: patientUser.id,
      email: patientUser.email,
      role: "PATIENT",
      branchId: null,
    });

    adminToken = signAccessToken({
      sub: adminUser.id,
      email: adminUser.email,
      role: "ADMIN",
      branchId: null,
    });

    // Dedicated far-future slot so we never touch seeded demo slots
    const startTime = new Date("2030-01-15T10:00:00.000Z");
    const endTime = new Date("2030-01-15T10:20:00.000Z");

    const slot = await prisma.timeSlot.upsert({
      where: {
        doctorId_branchId_startTime: { doctorId, branchId, startTime },
      },
      update: { status: "AVAILABLE", version: 1 },
      create: { doctorId, branchId, startTime, endTime, status: "AVAILABLE" },
    });
    testSlotId = slot.id;
  });

  afterAll(async () => {
    if (createdAppointmentId) {
      await prisma.auditLog.deleteMany({ where: { entityId: createdAppointmentId } });
      await prisma.invoice.deleteMany({ where: { appointmentId: createdAppointmentId } });
      await prisma.queueEntry.deleteMany({ where: { appointmentId: createdAppointmentId } });
      await prisma.appointment.deleteMany({ where: { id: createdAppointmentId } });
    }
    if (testSlotId) {
      await prisma.timeSlot.deleteMany({ where: { id: testSlotId } });
    }
    await prisma.$disconnect();
  });

  it("allows only 1 booking when 5 concurrent requests target the same slot", async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post("/api/appointments")
          .set("Authorization", `Bearer ${patientUserToken}`)
          .send({ slotId: testSlotId, reason: `Concurrency test #${idx + 1}` }),
      ),
    );

    const created = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(created).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    const winningBody = created[0]!.body.data;
    createdAppointmentId = winningBody.id;
    expect(winningBody.queue.serialNumber).toBeGreaterThanOrEqual(1);
    expect(winningBody.invoice.total).toBeGreaterThan(0);

    for (const conflict of conflicts) {
      expect(conflict.body.error.code).toBe("SLOT_UNAVAILABLE");
    }
  });

  it("rejects cancellation with a stale version (optimistic locking 409)", async () => {
    const res = await request(app)
      .post(`/api/appointments/${createdAppointmentId}/cancel`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "Stale update attempt", version: 999 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("VERSION_CONFLICT");
  });

  it("cancels appointment with matching version and releases the slot", async () => {
    const res = await request(app)
      .post(`/api/appointments/${createdAppointmentId}/cancel`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "Doctor emergency schedule change", version: 1, releaseSlot: true });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("CANCELLED");

    const slotAfter = await prisma.timeSlot.findUniqueOrThrow({ where: { id: testSlotId } });
    expect(slotAfter.status).toBe("AVAILABLE");
  });
});

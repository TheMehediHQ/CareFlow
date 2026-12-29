import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { signAccessToken } from "./lib/jwt";
import { prisma } from "./lib/prisma";

describe("lab workflow, billing atomicity & docs", () => {
  const app = createApp();
  let patientToken = "";
  let labTechToken = "";
  let doctorToken = "";
  let adminToken = "";
  let testId = "";
  let branchId = "";
  let labOrderId = "";
  let invoiceId = "";

  beforeAll(async () => {
    const [patientUser, labUser, doctorUser, adminUser, diagTest, branch] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { email: "patient@careflow.demo" } }),
      prisma.user.findUniqueOrThrow({ where: { email: "lab@careflow.demo" } }),
      prisma.user.findUniqueOrThrow({ where: { email: "dr.karim@careflow.demo" } }),
      prisma.user.findUniqueOrThrow({ where: { email: "admin@careflow.demo" } }),
      prisma.diagnosticTest.findFirstOrThrow(),
      prisma.branch.findFirstOrThrow(),
    ]);

    testId = diagTest.id;
    branchId = branch.id;

    patientToken = signAccessToken({
      sub: patientUser.id,
      email: patientUser.email,
      role: "PATIENT",
      branchId: null,
    });
    labTechToken = signAccessToken({
      sub: labUser.id,
      email: labUser.email,
      role: "LAB_TECH",
      branchId,
    });
    doctorToken = signAccessToken({
      sub: doctorUser.id,
      email: doctorUser.email,
      role: "DOCTOR",
      branchId,
    });
    adminToken = signAccessToken({
      sub: adminUser.id,
      email: adminUser.email,
      role: "ADMIN",
      branchId: null,
    });
  });

  afterAll(async () => {
    if (invoiceId) {
      await prisma.auditLog.deleteMany({ where: { entityId: invoiceId } });
      await prisma.payment.deleteMany({ where: { invoiceId } });
      await prisma.invoice.deleteMany({ where: { id: invoiceId } });
    }
    if (labOrderId) {
      await prisma.auditLog.deleteMany({ where: { entityId: labOrderId } });
      await prisma.labOrder.deleteMany({ where: { id: labOrderId } });
    }
    await prisma.$disconnect();
  });

  it("serves OpenAPI spec at /api/docs.json", async () => {
    const res = await request(app).get("/api/docs.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
  });

  it("creates lab order with auto-generated invoice and enforces state machine + approver RBAC", async () => {
    const createRes = await request(app)
      .post("/api/lab/orders")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ diagnosticTestId: testId, branchId });

    expect(createRes.status).toBe(201);
    labOrderId = createRes.body.data.id;
    invoiceId = createRes.body.data.invoice.id;

    // Invalid jump: ORDERED -> PUBLISHED
    const badJump = await request(app)
      .patch(`/api/lab/orders/${labOrderId}/status`)
      .set("Authorization", `Bearer ${doctorToken}`)
      .send({ status: "PUBLISHED" });
    expect(badJump.status).toBe(400);
    expect(badJump.body.error.code).toBe("INVALID_STATE_TRANSITION");

    // Advance sequentially as LAB_TECH
    for (const status of ["SAMPLE_COLLECTED", "PROCESSING", "PENDING_APPROVAL"]) {
      const r = await request(app)
        .patch(`/api/lab/orders/${labOrderId}/status`)
        .set("Authorization", `Bearer ${labTechToken}`)
        .send({
          status,
          resultSummary: status === "PENDING_APPROVAL" ? "Normal range" : undefined,
        });
      expect(r.status).toBe(200);
    }

    // Segregation of duties: LAB_TECH cannot approve/publish report
    const forbiddenPublish = await request(app)
      .patch(`/api/lab/orders/${labOrderId}/status`)
      .set("Authorization", `Bearer ${labTechToken}`)
      .send({ status: "PUBLISHED" });
    expect(forbiddenPublish.status).toBe(403);
    expect(forbiddenPublish.body.error.code).toBe("APPROVAL_REQUIRED");

    // DOCTOR can approve and publish
    const publishRes = await request(app)
      .patch(`/api/lab/orders/${labOrderId}/status`)
      .set("Authorization", `Bearer ${doctorToken}`)
      .send({ status: "PUBLISHED" });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.status).toBe("PUBLISHED");
  });

  it("handles partial payment, prevents overpayment, and supports refund atomically", async () => {
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
    const total = Number(invoice.total);
    const partial = Math.floor(total / 2);

    const p1 = await request(app)
      .post(`/api/billing/invoices/${invoiceId}/payments`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: partial, method: "CARD", type: "PAYMENT" });
    expect(p1.status).toBe(201);
    expect(p1.body.data.invoice.status).toBe("PARTIAL");

    const overpay = await request(app)
      .post(`/api/billing/invoices/${invoiceId}/payments`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: total + 500, method: "CASH", type: "PAYMENT" });
    expect(overpay.status).toBe(400);
    expect(overpay.body.error.code).toBe("OVERPAYMENT");

    const remaining = total - partial;
    const p2 = await request(app)
      .post(`/api/billing/invoices/${invoiceId}/payments`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: remaining, method: "MOBILE_BANKING", type: "PAYMENT" });
    expect(p2.status).toBe(201);
    expect(p2.body.data.invoice.status).toBe("PAID");

    const refund = await request(app)
      .post(`/api/billing/invoices/${invoiceId}/payments`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: 50, method: "SIMULATED", type: "REFUND", note: "Discount adjustment" });
    expect(refund.status).toBe(201);
    expect(refund.body.data.invoice.status).toBe("PARTIAL");
  });

  it("restricts admin dashboard to ADMIN role", async () => {
    const denied = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(denied.status).toBe(403);

    const ok = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.summary.totalBranches).toBeGreaterThanOrEqual(2);
  });
});

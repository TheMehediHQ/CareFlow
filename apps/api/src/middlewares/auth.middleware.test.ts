import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { signAccessToken } from "../lib/jwt";
import { authenticate, authorize } from "./auth.middleware";
import { errorHandler } from "./error.middleware";

describe("auth & RBAC middleware", () => {
  const buildTestApp = () => {
    const app = express();
    app.get("/admin-only", authenticate, authorize("ADMIN"), (_req, res) => {
      res.status(200).json({ success: true, data: "ok" });
    });
    app.use(errorHandler);
    return app;
  };

  it("rejects requests without Authorization header with 401", async () => {
    const res = await request(buildTestApp()).get("/admin-only");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects invalid bearer tokens with 401", async () => {
    const res = await request(buildTestApp())
      .get("/admin-only")
      .set("Authorization", "Bearer not-a-valid-token");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_TOKEN");
  });

  it("rejects authenticated users without required role with 403", async () => {
    const token = signAccessToken({
      sub: "user-1",
      email: "patient@careflow.demo",
      role: "PATIENT",
      branchId: null,
    });
    const res = await request(buildTestApp())
      .get("/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("allows authenticated users with matching role", async () => {
    const token = signAccessToken({
      sub: "admin-1",
      email: "admin@careflow.demo",
      role: "ADMIN",
      branchId: null,
    });
    const res = await request(buildTestApp())
      .get("/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

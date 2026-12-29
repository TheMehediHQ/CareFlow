import { describe, expect, it } from "vitest";
import {
  healthCheckResponseSchema,
  loginSchema,
  paginationQuerySchema,
  registerSchema,
} from "./index";

describe("shared schemas", () => {
  it("validates a valid health check response", () => {
    const result = healthCheckResponseSchema.safeParse({
      status: "ok",
      service: "careflow-api",
      timestamp: new Date().toISOString(),
      uptimeSeconds: 12.3,
      environment: "test",
    });

    expect(result.success).toBe(true);
  });

  it("coerces and validates pagination query params with defaults", () => {
    const defaults = paginationQuerySchema.parse({});
    expect(defaults).toEqual({ page: 1, limit: 20 });

    const custom = paginationQuerySchema.parse({ page: "2", limit: "50" });
    expect(custom).toEqual({ page: 2, limit: 50 });
  });

  it("validates registration and login payloads", () => {
    const reg = registerSchema.safeParse({
      fullName: "Amina Rahman",
      email: "AMINA@EXAMPLE.COM",
      phone: "+8801711000001",
      password: "Password123!",
    });
    expect(reg.success).toBe(true);
    if (reg.success) {
      expect(reg.data.email).toBe("amina@example.com");
    }

    const badLogin = loginSchema.safeParse({ email: "not-an-email", password: "" });
    expect(badLogin.success).toBe(false);
  });
});

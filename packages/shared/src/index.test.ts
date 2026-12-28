import { describe, expect, it } from "vitest";
import { healthCheckResponseSchema, paginationQuerySchema } from "./index";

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
});

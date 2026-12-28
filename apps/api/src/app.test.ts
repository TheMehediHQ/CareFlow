import { healthCheckResponseSchema } from "@careflow/shared";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("API baseline routes", () => {
  const app = createApp();

  it("GET /api/health returns valid health check payload", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const parsed = healthCheckResponseSchema.safeParse(response.body.data);
    expect(parsed.success).toBe(true);
    expect(response.body.data.service).toBe("careflow-api");
  });

  it("returns structured 404 error for unknown routes", async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Route GET /api/does-not-exist not found",
      },
    });
  });
});

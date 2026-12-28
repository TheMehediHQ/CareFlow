import type { HealthCheckResponse } from "@careflow/shared";
import { env } from "../lib/env";

export const getHealthStatus = (): HealthCheckResponse => {
  return {
    status: "ok",
    service: "careflow-api",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime() * 100) / 100,
    environment: env.NODE_ENV,
  };
};

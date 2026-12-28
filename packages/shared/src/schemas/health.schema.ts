import { z } from "zod";

export const healthCheckResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  environment: z.string(),
});

export type HealthCheckResponse = z.infer<typeof healthCheckResponseSchema>;

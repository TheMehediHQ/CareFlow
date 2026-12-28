import type { ApiSuccessResponse, HealthCheckResponse } from "@careflow/shared";
import type { RequestHandler } from "express";
import { getHealthStatus } from "../services/health.service";

export const healthCheckController: RequestHandler = (_req, res) => {
  const payload: ApiSuccessResponse<HealthCheckResponse> = {
    success: true,
    data: getHealthStatus(),
  };

  res.status(200).json(payload);
};

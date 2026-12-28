import { Router, type Router as ExpressRouter } from "express";
import { healthCheckController } from "../controllers/health.controller";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/", healthCheckController);

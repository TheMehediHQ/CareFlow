import { Router, type Router as ExpressRouter } from "express";
import { healthRouter } from "./health.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);

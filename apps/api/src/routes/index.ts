import { Router, type Router as ExpressRouter } from "express";
import { authRouter } from "./auth.routes";
import { healthRouter } from "./health.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);

import { Router, type Router as ExpressRouter } from "express";
import { appointmentRouter } from "./appointment.routes";
import { authRouter } from "./auth.routes";
import { branchRouter } from "./branch.routes";
import { doctorRouter } from "./doctor.routes";
import { healthRouter } from "./health.routes";
import { queueRouter } from "./queue.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/branches", branchRouter);
apiRouter.use("/doctors", doctorRouter);
apiRouter.use("/appointments", appointmentRouter);
apiRouter.use("/queue", queueRouter);

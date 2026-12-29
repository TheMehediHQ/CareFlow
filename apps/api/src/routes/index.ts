import { Router, type Router as ExpressRouter } from "express";
import { openApiSpec, swaggerHtml } from "../lib/openapi";
import { adminRouter } from "./admin.routes";
import { appointmentRouter } from "./appointment.routes";
import { authRouter } from "./auth.routes";
import { billingRouter } from "./billing.routes";
import { branchRouter } from "./branch.routes";
import { doctorRouter } from "./doctor.routes";
import { healthRouter } from "./health.routes";
import { labRouter } from "./lab.routes";
import { notificationRouter } from "./notification.routes";
import { queueRouter } from "./queue.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.get("/docs.json", (_req, res) => {
  res.status(200).json(openApiSpec);
});
apiRouter.get("/docs", (_req, res) => {
  res.setHeader("Content-Type", "text/html");
  res.status(200).send(swaggerHtml);
});

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/branches", branchRouter);
apiRouter.use("/doctors", doctorRouter);
apiRouter.use("/appointments", appointmentRouter);
apiRouter.use("/queue", queueRouter);
apiRouter.use("/lab", labRouter);
apiRouter.use("/billing", billingRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/admin", adminRouter);

import { Router, type Router as ExpressRouter } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { getAdminDashboard, listAuditLogs } from "../services/admin.service";

export const adminRouter: ExpressRouter = Router();

adminRouter.use(authenticate, authorize("ADMIN"));

adminRouter.get("/dashboard", async (_req, res, next) => {
  try {
    const data = await getAdminDashboard();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/audit-logs", async (req, res, next) => {
  try {
    const limit = Number(req.query.limit ?? 50);
    const data = await listAuditLogs(Number.isFinite(limit) ? limit : 50);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

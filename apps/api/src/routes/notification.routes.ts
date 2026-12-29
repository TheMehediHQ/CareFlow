import { Router, type Router as ExpressRouter } from "express";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middlewares/auth.middleware";

export const notificationRouter: ExpressRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/", async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.status(200).json({ success: true, data: notifications });
  } catch (error) {
    next(error);
  }
});

notificationRouter.patch("/:id/read", async (req, res, next) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { readAt: new Date() },
    });
    res.status(200).json({ success: true, data: { updated: updated.count } });
  } catch (error) {
    next(error);
  }
});

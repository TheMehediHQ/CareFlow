import { listQueueQuerySchema, updateQueueStatusSchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import {
  getQueueBoardController,
  queueStreamController,
  updateQueueStatusController,
} from "../controllers/queue.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";

export const queueRouter: ExpressRouter = Router();

queueRouter.get("/", validateRequest({ query: listQueueQuerySchema }), getQueueBoardController);
queueRouter.get("/stream", validateRequest({ query: listQueueQuerySchema }), queueStreamController);
queueRouter.patch(
  "/:id/status",
  authenticate,
  authorize("DOCTOR", "RECEPTIONIST", "ADMIN"),
  validateRequest({ body: updateQueueStatusSchema }),
  updateQueueStatusController,
);

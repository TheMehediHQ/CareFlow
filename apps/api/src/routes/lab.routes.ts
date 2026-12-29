import { createLabOrderSchema, updateLabOrderStatusSchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import {
  createLabOrderController,
  listDiagnosticTestsController,
  listLabOrdersController,
  updateLabOrderStatusController,
} from "../controllers/lab.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";

export const labRouter: ExpressRouter = Router();

labRouter.get("/tests", listDiagnosticTestsController);

labRouter.use(authenticate);

labRouter.get("/orders", listLabOrdersController);
labRouter.post(
  "/orders",
  authorize("PATIENT", "RECEPTIONIST", "DOCTOR", "ADMIN"),
  validateRequest({ body: createLabOrderSchema }),
  createLabOrderController,
);
labRouter.patch(
  "/orders/:id/status",
  authorize("LAB_TECH", "DOCTOR", "ADMIN"),
  validateRequest({ body: updateLabOrderStatusSchema }),
  updateLabOrderStatusController,
);

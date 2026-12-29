import { recordPaymentSchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import { listInvoicesController, recordPaymentController } from "../controllers/billing.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";

export const billingRouter: ExpressRouter = Router();

billingRouter.use(authenticate);

billingRouter.get("/invoices", listInvoicesController);
billingRouter.post(
  "/invoices/:id/payments",
  authorize("RECEPTIONIST", "ADMIN"),
  validateRequest({ body: recordPaymentSchema }),
  recordPaymentController,
);

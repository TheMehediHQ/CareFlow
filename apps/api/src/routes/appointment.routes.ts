import { bookAppointmentSchema, cancelAppointmentSchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import {
  bookAppointmentController,
  cancelAppointmentController,
  listAppointmentsController,
} from "../controllers/appointment.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";

export const appointmentRouter: ExpressRouter = Router();

appointmentRouter.use(authenticate);

appointmentRouter.get("/", listAppointmentsController);
appointmentRouter.post(
  "/",
  authorize("PATIENT", "RECEPTIONIST", "ADMIN"),
  validateRequest({ body: bookAppointmentSchema }),
  bookAppointmentController,
);
appointmentRouter.post(
  "/:id/cancel",
  authorize("PATIENT", "DOCTOR", "RECEPTIONIST", "ADMIN"),
  validateRequest({ body: cancelAppointmentSchema }),
  cancelAppointmentController,
);

import { listDoctorsQuerySchema, listSlotsQuerySchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import { listDoctorsController, listDoctorSlotsController } from "../controllers/doctor.controller";
import { validateRequest } from "../middlewares/validate.middleware";

export const doctorRouter: ExpressRouter = Router();

doctorRouter.get("/", validateRequest({ query: listDoctorsQuerySchema }), listDoctorsController);
doctorRouter.get(
  "/:id/slots",
  validateRequest({ query: listSlotsQuerySchema }),
  listDoctorSlotsController,
);

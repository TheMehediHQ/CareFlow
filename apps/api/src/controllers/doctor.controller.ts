import type { RequestHandler } from "express";
import { listDoctors, listDoctorSlots } from "../services/doctor.service";

export const listDoctorsController: RequestHandler = async (req, res, next) => {
  try {
    const doctors = await listDoctors({
      branchId: req.query.branchId as string | undefined,
      specialty: req.query.specialty as string | undefined,
    });
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
};

export const listDoctorSlotsController: RequestHandler = async (req, res, next) => {
  try {
    const slots = await listDoctorSlots(String(req.params.id), {
      branchId: req.query.branchId as string | undefined,
      date: req.query.date as string | undefined,
      includeUnavailable:
        req.query.includeUnavailable === "true" ||
        (req.query.includeUnavailable as unknown) === true,
    });
    res.status(200).json({ success: true, data: slots });
  } catch (error) {
    next(error);
  }
};

import type { RequestHandler } from "express";
import {
  bookAppointment,
  cancelAppointment,
  listAppointments,
} from "../services/appointment.service";

export const bookAppointmentController: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookAppointment(req.user!, req.body, req.ip);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const listAppointmentsController: RequestHandler = async (req, res, next) => {
  try {
    const items = await listAppointments(req.user!);
    res.status(200).json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const cancelAppointmentController: RequestHandler = async (req, res, next) => {
  try {
    const result = await cancelAppointment(req.user!, String(req.params.id), req.body, req.ip);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

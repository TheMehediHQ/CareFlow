import type { RequestHandler } from "express";
import {
  createLabOrder,
  listDiagnosticTests,
  listLabOrders,
  updateLabOrderStatus,
} from "../services/lab.service";

export const listDiagnosticTestsController: RequestHandler = async (_req, res, next) => {
  try {
    const tests = await listDiagnosticTests();
    res.status(200).json({ success: true, data: tests });
  } catch (error) {
    next(error);
  }
};

export const createLabOrderController: RequestHandler = async (req, res, next) => {
  try {
    const order = await createLabOrder(req.user!, req.body, req.ip);
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const listLabOrdersController: RequestHandler = async (req, res, next) => {
  try {
    const orders = await listLabOrders(req.user!);
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

export const updateLabOrderStatusController: RequestHandler = async (req, res, next) => {
  try {
    const updated = await updateLabOrderStatus(req.user!, String(req.params.id), req.body, req.ip);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

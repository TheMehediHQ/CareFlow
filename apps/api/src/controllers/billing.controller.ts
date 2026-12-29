import type { RequestHandler } from "express";
import { listInvoices, recordPayment } from "../services/billing.service";

export const listInvoicesController: RequestHandler = async (req, res, next) => {
  try {
    const invoices = await listInvoices(req.user!);
    res.status(200).json({ success: true, data: invoices });
  } catch (error) {
    next(error);
  }
};

export const recordPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const result = await recordPayment(req.user!, String(req.params.id), req.body, req.ip);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

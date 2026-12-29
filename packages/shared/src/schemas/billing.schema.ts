import { z } from "zod";

export const invoiceStatusSchema = z.enum(["UNPAID", "PARTIAL", "PAID", "REFUNDED", "CANCELLED"]);
export type InvoiceStatus = z.infer<typeof invoiceStatusSchema>;

export const paymentMethodSchema = z.enum(["CASH", "CARD", "MOBILE_BANKING", "SIMULATED"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const paymentTypeSchema = z.enum(["PAYMENT", "REFUND"]);
export type PaymentType = z.infer<typeof paymentTypeSchema>;

export const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  method: paymentMethodSchema.default("SIMULATED"),
  type: paymentTypeSchema.default("PAYMENT"),
  reference: z.string().trim().max(100).optional(),
  note: z.string().trim().max(500).optional(),
  version: z.coerce.number().int().min(1).optional(),
});
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

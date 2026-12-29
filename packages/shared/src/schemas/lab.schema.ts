import { z } from "zod";

export const labOrderStatusSchema = z.enum([
  "ORDERED",
  "SAMPLE_COLLECTED",
  "PROCESSING",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "CANCELLED",
]);
export type LabOrderStatus = z.infer<typeof labOrderStatusSchema>;

export const createLabOrderSchema = z.object({
  diagnosticTestId: z.string().min(1, "diagnosticTestId is required"),
  branchId: z.string().min(1, "branchId is required"),
  patientId: z.string().min(1).optional(),
});
export type CreateLabOrderInput = z.infer<typeof createLabOrderSchema>;

export const updateLabOrderStatusSchema = z.object({
  status: labOrderStatusSchema,
  sampleBarcode: z.string().trim().min(3).max(64).optional(),
  resultSummary: z.string().trim().max(1000).optional(),
  resultNotes: z.string().trim().max(2000).optional(),
  reportUrl: z.string().url().optional(),
  version: z.coerce.number().int().min(1).optional(),
});
export type UpdateLabOrderStatusInput = z.infer<typeof updateLabOrderStatusSchema>;

export const LAB_ALLOWED_TRANSITIONS: Record<LabOrderStatus, LabOrderStatus[]> = {
  ORDERED: ["SAMPLE_COLLECTED", "CANCELLED"],
  SAMPLE_COLLECTED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["PENDING_APPROVAL", "CANCELLED"],
  PENDING_APPROVAL: ["PUBLISHED", "PROCESSING", "CANCELLED"],
  PUBLISHED: [],
  CANCELLED: [],
};

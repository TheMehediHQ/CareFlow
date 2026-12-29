import { z } from "zod";

export const slotStatusSchema = z.enum(["AVAILABLE", "BOOKED", "CANCELLED", "BLOCKED"]);
export type SlotStatus = z.infer<typeof slotStatusSchema>;

export const appointmentStatusSchema = z.enum([
  "CONFIRMED",
  "CHECKED_IN",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "RESCHEDULED",
]);
export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

export const queueStatusSchema = z.enum([
  "WAITING",
  "CALLED",
  "IN_CONSULTATION",
  "COMPLETED",
  "SKIPPED",
]);
export type QueueStatus = z.infer<typeof queueStatusSchema>;

export const listDoctorsQuerySchema = z.object({
  branchId: z.string().min(1).optional(),
  specialty: z.string().trim().min(1).optional(),
});

export const listSlotsQuerySchema = z.object({
  branchId: z.string().min(1).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional(),
  includeUnavailable: z.coerce.boolean().optional().default(false),
});

export const bookAppointmentSchema = z.object({
  slotId: z.string().min(1, "slotId is required"),
  patientId: z.string().min(1).optional(), // Optional for PATIENT role (uses own profile); used by RECEPTIONIST/ADMIN
  reason: z.string().trim().max(500).optional(),
});
export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().min(3, "Cancellation reason is required").max(500),
  version: z.coerce.number().int().min(1).optional(),
  releaseSlot: z.boolean().optional().default(true),
});
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

export const updateQueueStatusSchema = z.object({
  status: queueStatusSchema,
  version: z.coerce.number().int().min(1).optional(),
});
export type UpdateQueueStatusInput = z.infer<typeof updateQueueStatusSchema>;

export const listQueueQuerySchema = z.object({
  doctorId: z.string().min(1).optional(),
  branchId: z.string().min(1).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional(),
});

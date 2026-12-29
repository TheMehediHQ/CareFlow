import { z } from "zod";

export const roleSchema = z.enum(["ADMIN", "RECEPTIONIST", "DOCTOR", "LAB_TECH", "PATIENT"]);
export type Role = z.infer<typeof roleSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  phone: z.string().trim().min(7, "Phone number must be at least 7 characters").max(20),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.string().trim().max(20).optional(),
  bloodGroup: z.string().trim().max(10).optional(),
  address: z.string().trim().max(255).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  phone: z.string().nullable(),
  role: roleSchema,
  branchId: z.string().nullable(),
  patientId: z.string().nullable().optional(),
  patientCode: z.string().nullable().optional(),
  doctorId: z.string().nullable().optional(),
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const authResponseSchema = z.object({
  token: z.string(),
  user: authUserSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;

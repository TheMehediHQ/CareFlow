import type { AuthResponse, AuthUser, LoginInput, RegisterInput, Role } from "@careflow/shared";
import { logAudit } from "../lib/audit";
import { AppError } from "../lib/errors";
import { signAccessToken } from "../lib/jwt";
import { hashPassword, verifyPassword } from "../lib/password";
import { prisma } from "../lib/prisma";

const generatePatientCode = (): string => {
  const suffix = Math.floor(10000 + Math.random() * 90000);
  return `CF-P-${Date.now().toString().slice(-4)}${suffix}`;
};

const toAuthUser = (user: {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  branchId: string | null;
  patientProfile?: { id: string; patientCode: string } | null;
  doctorProfile?: { id: string } | null;
}): AuthUser => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  phone: user.phone,
  role: user.role,
  branchId: user.branchId,
  patientId: user.patientProfile?.id ?? null,
  patientCode: user.patientProfile?.patientCode ?? null,
  doctorId: user.doctorProfile?.id ?? null,
});

export const registerPatient = async (
  input: RegisterInput,
  ipAddress?: string,
): Promise<AuthResponse> => {
  const existingEmail = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingEmail) {
    throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
  }

  const existingPhone = await prisma.patient.findUnique({ where: { phone: input.phone } });
  if (existingPhone && existingPhone.userId) {
    throw new AppError(409, "PHONE_EXISTS", "A patient account with this phone already exists");
  }

  const passwordHash = await hashPassword(input.password);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        role: "PATIENT",
      },
    });

    // If a walk-in patient record already exists with this phone, link it instead of duplicating.
    const patient = existingPhone
      ? await tx.patient.update({
          where: { id: existingPhone.id },
          data: {
            userId: user.id,
            fullName: input.fullName,
            email: input.email,
            dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
            gender: input.gender,
            bloodGroup: input.bloodGroup,
            address: input.address,
            version: { increment: 1 },
          },
        })
      : await tx.patient.create({
          data: {
            patientCode: generatePatientCode(),
            userId: user.id,
            fullName: input.fullName,
            email: input.email,
            phone: input.phone,
            dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
            gender: input.gender,
            bloodGroup: input.bloodGroup,
            address: input.address,
          },
        });

    await logAudit(
      {
        actorId: user.id,
        action: "PATIENT_REGISTERED",
        entityType: "Patient",
        entityId: patient.id,
        after: {
          patientCode: patient.patientCode,
          email: user.email,
          linkedWalkIn: !!existingPhone,
        },
        ipAddress,
      },
      tx,
    );

    return { user, patient };
  });

  const authUser = toAuthUser({
    ...created.user,
    patientProfile: { id: created.patient.id, patientCode: created.patient.patientCode },
  });

  const token = signAccessToken({
    sub: authUser.id,
    email: authUser.email,
    role: authUser.role,
    branchId: authUser.branchId,
  });

  return { token, user: authUser };
};

export const loginUser = async (input: LoginInput): Promise<AuthResponse> => {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      patientProfile: { select: { id: true, patientCode: true } },
      doctorProfile: { select: { id: true } },
    },
  });

  if (!user || !user.isActive) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const authUser = toAuthUser(user);
  const token = signAccessToken({
    sub: authUser.id,
    email: authUser.email,
    role: authUser.role,
    branchId: authUser.branchId,
  });

  return { token, user: authUser };
};

export const getCurrentUser = async (userId: string): Promise<AuthUser> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      patientProfile: { select: { id: true, patientCode: true } },
      doctorProfile: { select: { id: true } },
    },
  });

  if (!user || !user.isActive) {
    throw new AppError(404, "USER_NOT_FOUND", "User account not found");
  }

  return toAuthUser(user);
};

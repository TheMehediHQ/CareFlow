import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";

export const listDoctors = async (filters: { branchId?: string; specialty?: string }) => {
  const doctors = await prisma.doctor.findMany({
    where: {
      isActive: true,
      ...(filters.specialty
        ? { specialty: { contains: filters.specialty, mode: "insensitive" } }
        : {}),
      ...(filters.branchId
        ? {
            schedules: {
              some: { branchId: filters.branchId, isActive: true },
            },
          }
        : {}),
    },
    include: {
      user: { select: { fullName: true, email: true, phone: true, branchId: true } },
      schedules: {
        where: { isActive: true },
        include: { branch: { select: { id: true, code: true, name: true } } },
        orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
      },
    },
    orderBy: { user: { fullName: "asc" } },
  });

  return doctors.map((d) => ({
    id: d.id,
    fullName: d.user.fullName,
    email: d.user.email,
    phone: d.user.phone,
    specialty: d.specialty,
    qualification: d.qualification,
    registrationNo: d.registrationNo,
    consultationFee: Number(d.consultationFee),
    avgConsultMins: d.avgConsultMins,
    bio: d.bio,
    schedules: d.schedules.map((s) => ({
      id: s.id,
      dayOfWeek: s.dayOfWeek,
      startMinute: s.startMinute,
      endMinute: s.endMinute,
      slotDuration: s.slotDuration,
      branch: s.branch,
    })),
  }));
};

export const listDoctorSlots = async (
  doctorId: string,
  filters: { branchId?: string; date?: string; includeUnavailable?: boolean },
) => {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor || !doctor.isActive) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Doctor not found");
  }

  let startTimeFilter: { gte?: Date; lt?: Date } = { gte: new Date(Date.now() - 60 * 60_000) };
  if (filters.date) {
    const start = new Date(`${filters.date}T00:00:00.000Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60_000);
    startTimeFilter = { gte: start, lt: end };
  }

  const slots = await prisma.timeSlot.findMany({
    where: {
      doctorId,
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(filters.includeUnavailable ? {} : { status: "AVAILABLE" }),
      startTime: startTimeFilter,
    },
    include: {
      branch: { select: { id: true, code: true, name: true } },
    },
    orderBy: { startTime: "asc" },
  });

  return slots;
};

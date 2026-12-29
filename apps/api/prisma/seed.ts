import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";

async function main() {
  console.log("Seeding CareFlow database with fictional demo data...");
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Branches
  const dhanmondi = await prisma.branch.upsert({
    where: { code: "DHN" },
    update: {},
    create: {
      code: "DHN",
      name: "CareFlow Dhanmondi Center",
      address: "House 24, Road 7, Dhanmondi, Dhaka",
      phone: "+880-2-5550101",
    },
  });

  const uttara = await prisma.branch.upsert({
    where: { code: "UTR" },
    update: {},
    create: {
      code: "UTR",
      name: "CareFlow Uttara Diagnostics",
      address: "Plot 12, Sector 7, Uttara, Dhaka",
      phone: "+880-2-5550102",
    },
  });

  // 2. Staff Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@careflow.demo" },
    update: {},
    create: {
      email: "admin@careflow.demo",
      passwordHash,
      fullName: "Farhana Islam",
      phone: "+8801700000001",
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "reception@careflow.demo" },
    update: {},
    create: {
      email: "reception@careflow.demo",
      passwordHash,
      fullName: "Nusrat Jahan",
      phone: "+8801700000002",
      role: "RECEPTIONIST",
      branchId: dhanmondi.id,
    },
  });

  const labTech = await prisma.user.upsert({
    where: { email: "lab@careflow.demo" },
    update: {},
    create: {
      email: "lab@careflow.demo",
      passwordHash,
      fullName: "Rafiqul Hasan",
      phone: "+8801700000003",
      role: "LAB_TECH",
      branchId: dhanmondi.id,
    },
  });

  // 3. Doctors
  const drKarimUser = await prisma.user.upsert({
    where: { email: "dr.karim@careflow.demo" },
    update: {},
    create: {
      email: "dr.karim@careflow.demo",
      passwordHash,
      fullName: "Dr. Tariq Karim",
      phone: "+8801700000010",
      role: "DOCTOR",
      branchId: dhanmondi.id,
    },
  });

  const drKarim = await prisma.doctor.upsert({
    where: { userId: drKarimUser.id },
    update: {},
    create: {
      userId: drKarimUser.id,
      specialty: "Cardiology",
      qualification: "MBBS, MD (Cardiology)",
      registrationNo: "BMDC-DEMO-1001",
      consultationFee: 1200,
      avgConsultMins: 15,
      bio: "Preventive cardiology and hypertension specialist.",
    },
  });

  const drSadiaUser = await prisma.user.upsert({
    where: { email: "dr.sadia@careflow.demo" },
    update: {},
    create: {
      email: "dr.sadia@careflow.demo",
      passwordHash,
      fullName: "Dr. Sadia Ahmed",
      phone: "+8801700000011",
      role: "DOCTOR",
      branchId: uttara.id,
    },
  });

  const drSadia = await prisma.doctor.upsert({
    where: { userId: drSadiaUser.id },
    update: {},
    create: {
      userId: drSadiaUser.id,
      specialty: "Internal Medicine",
      qualification: "MBBS, FCPS (Medicine)",
      registrationNo: "BMDC-DEMO-1002",
      consultationFee: 1000,
      avgConsultMins: 20,
      bio: "General internal medicine, diabetes, and thyroid care.",
    },
  });

  // 4. Unified Patient Profile
  const patientUser = await prisma.user.upsert({
    where: { email: "patient@careflow.demo" },
    update: {},
    create: {
      email: "patient@careflow.demo",
      passwordHash,
      fullName: "Amina Rahman",
      phone: "+8801700000100",
      role: "PATIENT",
    },
  });

  const patient = await prisma.patient.upsert({
    where: { phone: "+8801700000100" },
    update: {},
    create: {
      patientCode: "CF-P-10001",
      userId: patientUser.id,
      fullName: "Amina Rahman",
      email: "patient@careflow.demo",
      phone: "+8801700000100",
      gender: "Female",
      bloodGroup: "O+",
      address: "Mirpur 10, Dhaka",
    },
  });

  // 5. Doctor Schedules (Sun-Thu = 0..4)
  for (const dayOfWeek of [0, 1, 2, 3, 4]) {
    await prisma.doctorSchedule.upsert({
      where: {
        doctorId_branchId_dayOfWeek_startMinute: {
          doctorId: drKarim.id,
          branchId: dhanmondi.id,
          dayOfWeek,
          startMinute: 540, // 09:00
        },
      },
      update: {},
      create: {
        doctorId: drKarim.id,
        branchId: dhanmondi.id,
        dayOfWeek,
        startMinute: 540,
        endMinute: 720, // 12:00
        slotDuration: 20,
      },
    });

    await prisma.doctorSchedule.upsert({
      where: {
        doctorId_branchId_dayOfWeek_startMinute: {
          doctorId: drSadia.id,
          branchId: uttara.id,
          dayOfWeek,
          startMinute: 600, // 10:00
        },
      },
      update: {},
      create: {
        doctorId: drSadia.id,
        branchId: uttara.id,
        dayOfWeek,
        startMinute: 600,
        endMinute: 780, // 13:00
        slotDuration: 20,
      },
    });
  }

  // 6. Generate bookable TimeSlots for today & tomorrow
  const now = new Date();
  for (let dayOffset = 0; dayOffset < 2; dayOffset++) {
    const baseDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    for (let i = 0; i < 6; i++) {
      const startTime = new Date(baseDay.getTime() + (9 * 60 + i * 20) * 60_000);
      const endTime = new Date(startTime.getTime() + 20 * 60_000);

      await prisma.timeSlot.upsert({
        where: {
          doctorId_branchId_startTime: {
            doctorId: drKarim.id,
            branchId: dhanmondi.id,
            startTime,
          },
        },
        update: {},
        create: {
          doctorId: drKarim.id,
          branchId: dhanmondi.id,
          startTime,
          endTime,
          status: "AVAILABLE",
        },
      });

      const uttaraStart = new Date(baseDay.getTime() + (10 * 60 + i * 20) * 60_000);
      const uttaraEnd = new Date(uttaraStart.getTime() + 20 * 60_000);

      await prisma.timeSlot.upsert({
        where: {
          doctorId_branchId_startTime: {
            doctorId: drSadia.id,
            branchId: uttara.id,
            startTime: uttaraStart,
          },
        },
        update: {},
        create: {
          doctorId: drSadia.id,
          branchId: uttara.id,
          startTime: uttaraStart,
          endTime: uttaraEnd,
          status: "AVAILABLE",
        },
      });
    }
  }

  // 7. Diagnostic Test Catalog
  const tests = [
    {
      code: "CBC",
      name: "Complete Blood Count",
      category: "Hematology",
      price: 550,
      turnaroundHours: 6,
      sampleType: "Blood",
    },
    {
      code: "LIPID",
      name: "Lipid Profile",
      category: "Biochemistry",
      price: 1200,
      turnaroundHours: 12,
      sampleType: "Serum",
    },
    {
      code: "HBA1C",
      name: "HbA1c (Glycated Hemoglobin)",
      category: "Endocrinology",
      price: 900,
      turnaroundHours: 12,
      sampleType: "Blood",
    },
    {
      code: "TSH",
      name: "Thyroid Stimulating Hormone",
      category: "Endocrinology",
      price: 850,
      turnaroundHours: 24,
      sampleType: "Serum",
    },
  ];

  for (const test of tests) {
    await prisma.diagnosticTest.upsert({
      where: { code: test.code },
      update: {},
      create: test,
    });
  }

  // 8. Sample Audit Log
  const existingAudit = await prisma.auditLog.findFirst({
    where: { action: "SYSTEM_SEEDED", entityId: "careflow-demo" },
  });
  if (!existingAudit) {
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "SYSTEM_SEEDED",
        entityType: "System",
        entityId: "careflow-demo",
        after: {
          branches: 2,
          doctors: 2,
          labTests: tests.length,
          patientCode: patient.patientCode,
        },
        reason: "Initial fictional demo dataset seeded",
      },
    });
  }

  // Keep labTech referenced cleanly
  void labTech;

  console.log("\n✅ Seed complete! Demo credentials (all use password: Password123!):");
  console.table([
    { role: "ADMIN", email: "admin@careflow.demo", password: DEMO_PASSWORD },
    { role: "RECEPTIONIST", email: "reception@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.karim@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.sadia@careflow.demo", password: DEMO_PASSWORD },
    { role: "LAB_TECH", email: "lab@careflow.demo", password: DEMO_PASSWORD },
    { role: "PATIENT", email: "patient@careflow.demo", password: DEMO_PASSWORD },
  ]);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

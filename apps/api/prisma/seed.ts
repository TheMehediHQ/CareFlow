import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";

const toDateOnly = (date: Date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

async function main() {
  console.log("Seeding CareFlow PostgreSQL database with realistic fictional records...");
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

  const banani = await prisma.branch.upsert({
    where: { code: "BNI" },
    update: {},
    create: {
      code: "BNI",
      name: "CareFlow Banani Specialist Hub",
      address: "Road 11, Block F, Banani, Dhaka",
      phone: "+880-2-5550103",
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

  const receptionist = await prisma.user.upsert({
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
  const drConfigs = [
    {
      email: "dr.karim@careflow.demo",
      fullName: "Dr. Tariq Karim",
      phone: "+8801700000010",
      branchId: dhanmondi.id,
      specialty: "Cardiology",
      qualification: "MBBS, MD (Cardiology)",
      registrationNo: "BMDC-DEMO-1001",
      consultationFee: 1200,
      avgConsultMins: 15,
      bio: "Preventive cardiology, echocardiography, and hypertension specialist.",
    },
    {
      email: "dr.sadia@careflow.demo",
      fullName: "Dr. Sadia Ahmed",
      phone: "+8801700000011",
      branchId: uttara.id,
      specialty: "Internal Medicine",
      qualification: "MBBS, FCPS (Medicine)",
      registrationNo: "BMDC-DEMO-1002",
      consultationFee: 1000,
      avgConsultMins: 20,
      bio: "General internal medicine, diabetes management, and thyroid care.",
    },
    {
      email: "dr.mehedi@careflow.demo",
      fullName: "Dr. Mehedi Chowdhury",
      phone: "+8801700000012",
      branchId: banani.id,
      specialty: "Orthopedics",
      qualification: "MBBS, MS (Ortho)",
      registrationNo: "BMDC-DEMO-1003",
      consultationFee: 1500,
      avgConsultMins: 20,
      bio: "Sports injury, joint care, and spine rehabilitation.",
    },
    {
      email: "dr.tania@careflow.demo",
      fullName: "Dr. Tania Sultana",
      phone: "+8801700000013",
      branchId: dhanmondi.id,
      specialty: "Pediatrics",
      qualification: "MBBS, DCH, MD (Pediatrics)",
      registrationNo: "BMDC-DEMO-1004",
      consultationFee: 900,
      avgConsultMins: 15,
      bio: "Newborn care, childhood immunization, and developmental pediatrics.",
    },
  ];

  const doctors = [];
  for (const cfg of drConfigs) {
    const user = await prisma.user.upsert({
      where: { email: cfg.email },
      update: {},
      create: {
        email: cfg.email,
        passwordHash,
        fullName: cfg.fullName,
        phone: cfg.phone,
        role: "DOCTOR",
        branchId: cfg.branchId,
      },
    });
    const doctor = await prisma.doctor.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        specialty: cfg.specialty,
        qualification: cfg.qualification,
        registrationNo: cfg.registrationNo,
        consultationFee: cfg.consultationFee,
        avgConsultMins: cfg.avgConsultMins,
        bio: cfg.bio,
      },
    });
    doctors.push({ user, doctor, branchId: cfg.branchId });
  }

  const drKarim = doctors[0]!;
  const drSadia = doctors[1]!;

  // 4. Unified Patient Profiles
  const patientConfigs = [
    {
      email: "patient@careflow.demo",
      fullName: "Amina Rahman",
      phone: "+8801700000100",
      code: "CF-P-10001",
      gender: "Female",
      bloodGroup: "O+",
      address: "Mirpur 10, Dhaka",
    },
    {
      email: "kamrul@careflow.demo",
      fullName: "Kamrul Hossain",
      phone: "+8801700000101",
      code: "CF-P-10002",
      gender: "Male",
      bloodGroup: "A+",
      address: "Dhanmondi 15, Dhaka",
    },
    {
      email: "sumaiya@careflow.demo",
      fullName: "Sumaiya Akter",
      phone: "+8801700000102",
      code: "CF-P-10003",
      gender: "Female",
      bloodGroup: "B+",
      address: "Uttara Sector 11, Dhaka",
    },
    {
      email: "rafi@careflow.demo",
      fullName: "Imran Mahmud",
      phone: "+8801700000103",
      code: "CF-P-10004",
      gender: "Male",
      bloodGroup: "AB+",
      address: "Banani DOHS, Dhaka",
    },
  ];

  const patients = [];
  for (const p of patientConfigs) {
    const user = await prisma.user.upsert({
      where: { email: p.email },
      update: {},
      create: {
        email: p.email,
        passwordHash,
        fullName: p.fullName,
        phone: p.phone,
        role: "PATIENT",
      },
    });
    const patient = await prisma.patient.upsert({
      where: { phone: p.phone },
      update: {},
      create: {
        patientCode: p.code,
        userId: user.id,
        fullName: p.fullName,
        email: p.email,
        phone: p.phone,
        gender: p.gender,
        bloodGroup: p.bloodGroup,
        address: p.address,
      },
    });
    patients.push({ user, patient });
  }

  // 5. Weekly Doctor Schedules
  for (const d of doctors) {
    for (const dayOfWeek of [0, 1, 2, 3, 4]) {
      await prisma.doctorSchedule.upsert({
        where: {
          doctorId_branchId_dayOfWeek_startMinute: {
            doctorId: d.doctor.id,
            branchId: d.branchId,
            dayOfWeek,
            startMinute: 540,
          },
        },
        update: {},
        create: {
          doctorId: d.doctor.id,
          branchId: d.branchId,
          dayOfWeek,
          startMinute: 540,
          endMinute: 720,
          slotDuration: 20,
        },
      });
    }
  }

  // 6. Generate TimeSlots for today & tomorrow for all doctors
  const now = new Date();
  const todaySlots: Array<{ id: string; doctorId: string; branchId: string; startTime: Date }> = [];
  for (let dayOffset = 0; dayOffset < 2; dayOffset++) {
    const baseDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    for (const d of doctors) {
      for (let i = 0; i < 6; i++) {
        const startTime = new Date(baseDay.getTime() + (9 * 60 + i * 20) * 60_000);
        const endTime = new Date(startTime.getTime() + 20 * 60_000);

        const slot = await prisma.timeSlot.upsert({
          where: {
            doctorId_branchId_startTime: {
              doctorId: d.doctor.id,
              branchId: d.branchId,
              startTime,
            },
          },
          update: {},
          create: {
            doctorId: d.doctor.id,
            branchId: d.branchId,
            startTime,
            endTime,
            status: "AVAILABLE",
          },
        });
        if (dayOffset === 0 && d.doctor.id === drKarim.doctor.id) {
          todaySlots.push(slot);
        }
      }
    }
  }

  // 7. Diagnostic Test Catalog
  const testConfigs = [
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
    {
      code: "ECG",
      name: "12-Lead Resting ECG",
      category: "Cardiology",
      price: 700,
      turnaroundHours: 2,
      sampleType: "Digital Trace",
    },
    {
      code: "XRAY",
      name: "Chest X-Ray (PA View)",
      category: "Radiology",
      price: 800,
      turnaroundHours: 4,
      sampleType: "Imaging",
    },
  ];

  const tests = [];
  for (const t of testConfigs) {
    tests.push(
      await prisma.diagnosticTest.upsert({
        where: { code: t.code },
        update: {},
        create: t,
      }),
    );
  }

  // 8. Seed realistic live appointments, queue entries, invoices & payments (idempotent by code)
  const queueDate = toDateOnly(now);
  const seedAppts = [
    {
      code: "CF-A-SEED-001",
      invCode: "CF-INV-SEED-001",
      patient: patients[0]!,
      doctor: drKarim,
      slotIdx: 0,
      serial: 1,
      apptStatus: "IN_PROGRESS" as const,
      queueStatus: "IN_CONSULTATION" as const,
      paid: 1200,
      invStatus: "PAID" as const,
      reason: "Routine blood pressure follow-up",
    },
    {
      code: "CF-A-SEED-002",
      invCode: "CF-INV-SEED-002",
      patient: patients[1]!,
      doctor: drKarim,
      slotIdx: 1,
      serial: 2,
      apptStatus: "CONFIRMED" as const,
      queueStatus: "CALLED" as const,
      paid: 600,
      invStatus: "PARTIAL" as const,
      reason: "Chest discomfort evaluation",
    },
    {
      code: "CF-A-SEED-003",
      invCode: "CF-INV-SEED-003",
      patient: patients[2]!,
      doctor: drKarim,
      slotIdx: 2,
      serial: 3,
      apptStatus: "CONFIRMED" as const,
      queueStatus: "WAITING" as const,
      paid: 0,
      invStatus: "UNPAID" as const,
      reason: "Annual cardiac checkup",
    },
    {
      code: "CF-A-SEED-004",
      invCode: "CF-INV-SEED-004",
      patient: patients[3]!,
      doctor: drKarim,
      slotIdx: 3,
      serial: 4,
      apptStatus: "CONFIRMED" as const,
      queueStatus: "WAITING" as const,
      paid: 1200,
      invStatus: "PAID" as const,
      reason: "ECG review consultation",
    },
  ];

  for (const s of seedAppts) {
    const slot = todaySlots[s.slotIdx];
    if (!slot) continue;

    const existing = await prisma.appointment.findUnique({ where: { appointmentCode: s.code } });
    if (existing) continue;

    await prisma.$transaction(async (tx) => {
      await tx.timeSlot.update({
        where: { id: slot.id },
        data: { status: "BOOKED", version: { increment: 1 } },
      });

      const appt = await tx.appointment.create({
        data: {
          appointmentCode: s.code,
          patientId: s.patient.patient.id,
          doctorId: s.doctor.doctor.id,
          branchId: s.doctor.branchId,
          slotId: slot.id,
          status: s.apptStatus,
          reason: s.reason,
        },
      });

      await tx.queueEntry.create({
        data: {
          appointmentId: appt.id,
          doctorId: s.doctor.doctor.id,
          branchId: s.doctor.branchId,
          queueDate,
          serialNumber: s.serial,
          status: s.queueStatus,
          calledAt: ["CALLED", "IN_CONSULTATION"].includes(s.queueStatus) ? now : null,
          startedAt: s.queueStatus === "IN_CONSULTATION" ? now : null,
        },
      });

      const inv = await tx.invoice.create({
        data: {
          invoiceNumber: s.invCode,
          patientId: s.patient.patient.id,
          branchId: s.doctor.branchId,
          appointmentId: appt.id,
          subtotal: 1200,
          discount: 0,
          total: 1200,
          paidAmount: s.paid,
          status: s.invStatus,
        },
      });

      if (s.paid > 0) {
        await tx.payment.create({
          data: {
            invoiceId: inv.id,
            amount: s.paid,
            method: s.invStatus === "PAID" ? "CARD" : "CASH",
            type: "PAYMENT",
            reference: `TXN-${s.serial}001`,
            recordedById: receptionist.id,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: receptionist.id,
          action: "APPOINTMENT_BOOKED",
          entityType: "Appointment",
          entityId: appt.id,
          after: { appointmentCode: s.code, serialNumber: s.serial, status: s.apptStatus },
        },
      });
    });
  }

  // 9. Seed realistic Diagnostic Lab Orders across branches & stages
  const seedLabs = [
    {
      orderCode: "CF-L-SEED-001",
      barcode: "SMP-SEED-001",
      invCode: "CF-INV-LAB-001",
      patient: patients[0]!,
      test: tests[0]!, // CBC
      branch: dhanmondi,
      status: "PUBLISHED" as const,
      summary: "WBC 6.8, Hb 13.4 g/dL, Platelets 245k — Normal reference range",
      approvedById: drKarim.user.id,
      paid: 550,
      invStatus: "PAID" as const,
    },
    {
      orderCode: "CF-L-SEED-002",
      barcode: "SMP-SEED-002",
      invCode: "CF-INV-LAB-002",
      patient: patients[1]!,
      test: tests[1]!, // LIPID
      branch: dhanmondi,
      status: "PENDING_APPROVAL" as const,
      summary: "LDL 118 mg/dL, HDL 48 mg/dL, Triglycerides 142 mg/dL",
      approvedById: null,
      paid: 1200,
      invStatus: "PAID" as const,
    },
    {
      orderCode: "CF-L-SEED-003",
      barcode: "SMP-SEED-003",
      invCode: "CF-INV-LAB-003",
      patient: patients[2]!,
      test: tests[2]!, // HBA1C
      branch: uttara,
      status: "PROCESSING" as const,
      summary: null,
      approvedById: null,
      paid: 450,
      invStatus: "PARTIAL" as const,
    },
    {
      orderCode: "CF-L-SEED-004",
      barcode: "SMP-SEED-004",
      invCode: "CF-INV-LAB-004",
      patient: patients[3]!,
      test: tests[4]!, // ECG
      branch: banani,
      status: "SAMPLE_COLLECTED" as const,
      summary: null,
      approvedById: null,
      paid: 700,
      invStatus: "PAID" as const,
    },
  ];

  for (const l of seedLabs) {
    const existing = await prisma.labOrder.findUnique({ where: { orderCode: l.orderCode } });
    if (existing) continue;

    await prisma.$transaction(async (tx) => {
      const order = await tx.labOrder.create({
        data: {
          orderCode: l.orderCode,
          patientId: l.patient.patient.id,
          diagnosticTestId: l.test.id,
          branchId: l.branch.id,
          status: l.status,
          sampleBarcode: l.barcode,
          resultSummary: l.summary,
          assignedTechId: labTech.id,
          approvedById: l.approvedById,
          sampleCollectedAt: now,
          publishedAt: l.status === "PUBLISHED" ? now : null,
        },
      });

      const inv = await tx.invoice.create({
        data: {
          invoiceNumber: l.invCode,
          patientId: l.patient.patient.id,
          branchId: l.branch.id,
          labOrderId: order.id,
          subtotal: l.test.price,
          discount: 0,
          total: l.test.price,
          paidAmount: l.paid,
          status: l.invStatus,
        },
      });

      if (l.paid > 0) {
        await tx.payment.create({
          data: {
            invoiceId: inv.id,
            amount: l.paid,
            method: "MOBILE_BANKING",
            type: "PAYMENT",
            recordedById: receptionist.id,
          },
        });
      }

      if (l.status === "PUBLISHED") {
        await tx.notification.create({
          data: {
            userId: l.patient.user.id,
            channel: "IN_APP",
            title: "Diagnostic Report Ready",
            message: `Your ${l.test.name} (${l.orderCode}) report from ${l.branch.name} is approved and ready to view.`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: l.approvedById ?? labTech.id,
          action: l.status === "PUBLISHED" ? "LAB_REPORT_PUBLISHED" : "LAB_ORDER_UPDATED",
          entityType: "LabOrder",
          entityId: order.id,
          after: { orderCode: l.orderCode, status: l.status },
        },
      });
    });
  }

  // Keep references used cleanly
  void admin;
  void drSadia;

  console.log("\n✅ Rich PostgreSQL seed complete! Demo credentials (password: Password123!):");
  console.table([
    { role: "ADMIN", email: "admin@careflow.demo", password: DEMO_PASSWORD },
    { role: "RECEPTIONIST", email: "reception@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.karim@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.sadia@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.mehedi@careflow.demo", password: DEMO_PASSWORD },
    { role: "DOCTOR", email: "dr.tania@careflow.demo", password: DEMO_PASSWORD },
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

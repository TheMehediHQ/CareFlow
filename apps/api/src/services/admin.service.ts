import { prisma } from "../lib/prisma";

export const getAdminDashboard = async () => {
  const [
    branches,
    totalPatients,
    totalDoctors,
    appointmentsByStatus,
    waitingQueueCount,
    labOrdersByStatus,
    invoices,
  ] = await Promise.all([
    prisma.branch.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true },
    }),
    prisma.patient.count(),
    prisma.doctor.count({ where: { isActive: true } }),
    prisma.appointment.groupBy({ by: ["status", "branchId"], _count: { _all: true } }),
    prisma.queueEntry.count({ where: { status: { in: ["WAITING", "CALLED"] } } }),
    prisma.labOrder.groupBy({ by: ["status", "branchId"], _count: { _all: true } }),
    prisma.invoice.findMany({
      select: { branchId: true, total: true, paidAmount: true, status: true },
    }),
  ]);

  let totalBilled = 0;
  let totalCollected = 0;
  const branchStats = branches.map((b) => {
    const branchInvoices = invoices.filter((i) => i.branchId === b.id);
    const billed = branchInvoices.reduce((sum, i) => sum + Number(i.total), 0);
    const collected = branchInvoices.reduce((sum, i) => sum + Number(i.paidAmount), 0);
    totalBilled += billed;
    totalCollected += collected;

    const appts = appointmentsByStatus
      .filter((a) => a.branchId === b.id)
      .reduce((sum, a) => sum + a._count._all, 0);
    const pendingLabs = labOrdersByStatus
      .filter(
        (l) =>
          l.branchId === b.id &&
          ["ORDERED", "SAMPLE_COLLECTED", "PROCESSING", "PENDING_APPROVAL"].includes(l.status),
      )
      .reduce((sum, l) => sum + l._count._all, 0);
    const publishedLabs = labOrdersByStatus
      .filter((l) => l.branchId === b.id && l.status === "PUBLISHED")
      .reduce((sum, l) => sum + l._count._all, 0);

    return {
      branch: b,
      appointments: appts,
      pendingLabOrders: pendingLabs,
      publishedLabOrders: publishedLabs,
      billedAmount: billed,
      collectedAmount: collected,
      outstandingBalance: Math.max(0, billed - collected),
    };
  });

  return {
    summary: {
      totalBranches: branches.length,
      totalPatients,
      totalDoctors,
      activeQueueCount: waitingQueueCount,
      totalBilled,
      totalCollected,
      totalOutstanding: Math.max(0, totalBilled - totalCollected),
    },
    branchPerformance: branchStats,
  };
};

export const listAuditLogs = async (limit = 50) => {
  return prisma.auditLog.findMany({
    take: Math.min(Math.max(limit, 1), 200),
    orderBy: { createdAt: "desc" },
    include: {
      actor: { select: { id: true, fullName: true, email: true, role: true } },
    },
  });
};

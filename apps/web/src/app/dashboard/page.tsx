"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FlaskConical,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "appointments" | "lab" | "billing" | "notifications" | "admin";

interface AppointmentItem {
  id: string;
  appointmentCode: string;
  status: string;
  version: number;
  patient: { fullName: string; patientCode: string };
  doctor: { specialty: string; user: { fullName: string } };
  branch: { code: string; name: string };
  slot: { startTime: string };
  queueEntry: { serialNumber: number; status: string } | null;
  invoice: { invoiceNumber: string; total: string; status: string } | null;
}

interface DiagnosticTest {
  id: string;
  code: string;
  name: string;
  price: number;
}

interface Branch {
  id: string;
  code: string;
  name: string;
}

interface LabOrderItem {
  id: string;
  orderCode: string;
  status: string;
  version: number;
  sampleBarcode: string | null;
  resultSummary: string | null;
  patient: { fullName: string; patientCode: string };
  diagnosticTest: { code: string; name: string; price: string };
  branch: { code: string; name: string };
  approvedBy: { fullName: string } | null;
}

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  total: number;
  paidAmount: number;
  balanceDue: number;
  status: string;
  version: number;
  patient: { fullName: string; patientCode: string };
  branch: { code: string; name: string };
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  channel: string;
  readAt: string | null;
  createdAt: string;
}

interface AdminDashboard {
  summary: {
    totalBranches: number;
    totalPatients: number;
    totalDoctors: number;
    activeQueueCount: number;
    totalBilled: number;
    totalCollected: number;
    totalOutstanding: number;
  };
  branchPerformance: Array<{
    branch: { id: string; code: string; name: string };
    appointments: number;
    pendingLabOrders: number;
    publishedLabOrders: number;
    billedAmount: number;
    collectedAmount: number;
    outstandingBalance: number;
  }>;
}

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  createdAt: string;
  actor: { fullName: string; role: string } | null;
}

const LAB_STEPS = [
  "ORDERED",
  "SAMPLE_COLLECTED",
  "PROCESSING",
  "PENDING_APPROVAL",
  "PUBLISHED",
] as const;

const NEXT_LAB_STATUS: Record<string, string | null> = {
  ORDERED: "SAMPLE_COLLECTED",
  SAMPLE_COLLECTED: "PROCESSING",
  PROCESSING: "PENDING_APPROVAL",
  PENDING_APPROVAL: "PUBLISHED",
  PUBLISHED: null,
  CANCELLED: null,
};

const formatCurrency = (val: number) => `৳${val.toLocaleString("en-US")}`;

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("appointments");
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrderItem[]>([]);
  const [tests, setTests] = useState<DiagnosticTest[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [resultDrafts, setResultDrafts] = useState<Record<string, string>>({});
  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [releaseSlot, setReleaseSlot] = useState(true);
  const [refundTarget, setRefundTarget] = useState<InvoiceItem | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [appts, labs, testCatalog, branchList, invs, notifs] = await Promise.all([
        apiFetch<AppointmentItem[]>("/api/appointments"),
        apiFetch<LabOrderItem[]>("/api/lab/orders"),
        apiFetch<DiagnosticTest[]>("/api/lab/tests", { token: null }),
        apiFetch<Branch[]>("/api/branches", { token: null }),
        apiFetch<InvoiceItem[]>("/api/billing/invoices"),
        apiFetch<NotificationItem[]>("/api/notifications"),
      ]);
      setAppointments(appts);
      setLabOrders(labs);
      setTests(testCatalog);
      setBranches(branchList);
      setInvoices(invs);
      setNotifications(notifs);

      if (user.role === "ADMIN") {
        const [dash, logs] = await Promise.all([
          apiFetch<AdminDashboard>("/api/admin/dashboard"),
          apiFetch<AuditLogItem[]>("/api/admin/audit-logs?limit=15"),
        ]);
        setAdminData(dash);
        setAuditLogs(logs);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load workspace",
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (user?.role === "ADMIN") setTab("admin");
  }, [user?.role]);

  if (authLoading || loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl bg-muted/60 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-9">
          <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
          <div className="h-72 animate-pulse rounded-2xl bg-muted/60" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
          <LayoutDashboard className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Sign in to Workspace</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a demo role to manage appointments, lab reports, billing, or branch analytics.
        </p>
        <div className="mt-6">
          <Link href="/login">
            <Button size="lg" className="px-8">
              Sign in
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const totalDue = invoices.reduce((sum, i) => sum + i.balanceDue, 0);
  const pendingLabs = labOrders.filter(
    (l) => !["PUBLISHED", "CANCELLED"].includes(l.status),
  ).length;

  const sidebarItems: Array<{
    id: Tab;
    label: string;
    icon: typeof CalendarCheck;
    count?: number;
  }> = [
    ...(user.role === "ADMIN"
      ? [{ id: "admin" as Tab, label: "Overview", icon: ShieldAlert }]
      : []),
    { id: "appointments", label: "Appointments", icon: CalendarCheck, count: appointments.length },
    { id: "lab", label: "Diagnostics", icon: FlaskConical, count: labOrders.length },
    { id: "billing", label: "Billing", icon: CreditCard, count: invoices.length },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      count: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const tabMeta: Record<Tab, { title: string; description: string }> = {
    admin: {
      title: "Operations Overview",
      description: "Live branch performance and immutable audit trail.",
    },
    appointments: {
      title: "Appointments",
      description: "Role-scoped bookings with optimistic-locked cancellations.",
    },
    lab: {
      title: "Diagnostics & Lab",
      description: "5-stage sample pipeline with Doctor/Admin report approval.",
    },
    billing: {
      title: "Billing & Invoices",
      description: "Server-calculated balances with atomic payments and refunds.",
    },
    notifications: {
      title: "Notifications",
      description: "Alerts for bookings, queue calls, cancellations, and published reports.",
    },
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setFeedback(null);
    await loadData();
    setRefreshing(false);
  };

  const openCancelModal = (appt: AppointmentItem) => {
    setCancelTarget(appt);
    setCancelReason("");
    setReleaseSlot(true);
    setModalError(null);
  };

  const confirmCancelAppointment = async () => {
    if (!cancelTarget) return;
    if (cancelReason.trim().length < 3) {
      setModalError("Please provide a cancellation reason (at least 3 characters).");
      return;
    }
    setBusyId(cancelTarget.id);
    setModalError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/appointments/${cancelTarget.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({
          reason: cancelReason.trim(),
          version: cancelTarget.version,
          releaseSlot,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Cancelled ${cancelTarget.appointmentCode}${releaseSlot ? " and released slot" : ""}.`,
      });
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setBusyId(null);
    }
  };

  const openRefundModal = (inv: InvoiceItem) => {
    setRefundTarget(inv);
    setRefundAmount(String(inv.paidAmount));
    setRefundNote("");
    setModalError(null);
  };

  const confirmRefund = async () => {
    if (!refundTarget) return;
    const amt = Number(refundAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > refundTarget.paidAmount) {
      setModalError(`Enter a valid amount between 1 and ${refundTarget.paidAmount}.`);
      return;
    }
    setBusyId(refundTarget.id);
    setModalError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/billing/invoices/${refundTarget.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount: amt,
          method: "SIMULATED",
          type: "REFUND",
          note: refundNote.trim() || "Refund issued via workspace",
          version: refundTarget.version,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Refunded ${formatCurrency(amt)} for ${refundTarget.invoiceNumber}.`,
      });
      setRefundTarget(null);
      await loadData();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Refund failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderLab = async (diagnosticTestId: string) => {
    if (!branches[0]) return;
    setBusyId(diagnosticTestId);
    setFeedback(null);
    try {
      await apiFetch("/api/lab/orders", {
        method: "POST",
        body: JSON.stringify({ diagnosticTestId, branchId: user.branchId ?? branches[0].id }),
      });
      setFeedback({ type: "ok", text: "Lab order created and invoice generated." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Order failed" });
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceLab = async (order: LabOrderItem, nextStatus: string) => {
    const summary = resultDrafts[order.id]?.trim();
    if (nextStatus === "PENDING_APPROVAL" && !summary) {
      setFeedback({
        type: "error",
        text: "Please enter a result summary before submitting for Doctor approval.",
      });
      return;
    }
    setBusyId(order.id);
    setFeedback(null);
    try {
      await apiFetch(`/api/lab/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          version: order.version,
          resultSummary: summary || undefined,
        }),
      });
      setFeedback({ type: "ok", text: `${order.orderCode} moved to ${nextStatus}.` });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Transition failed",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePayInvoice = async (
    inv: InvoiceItem,
    amount: number,
    type: "PAYMENT" | "REFUND" = "PAYMENT",
  ) => {
    setBusyId(inv.id);
    setFeedback(null);
    try {
      await apiFetch(`/api/billing/invoices/${inv.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount,
          method: type === "REFUND" ? "SIMULATED" : "CARD",
          type,
          note: type === "REFUND" ? "Refund issued via workspace" : undefined,
          version: inv.version,
        }),
      });
      setFeedback({
        type: "ok",
        text: `${type === "REFUND" ? "Refunded" : "Recorded"} ${formatCurrency(amount)} for ${inv.invoiceNumber}.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Transaction failed",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.readAt);
    if (unread.length === 0) return;
    setBusyId("all-read");
    try {
      await Promise.all(
        unread.map((n) => apiFetch(`/api/notifications/${n.id}/read`, { method: "PATCH" })),
      );
      setFeedback({ type: "ok", text: `Marked ${unread.length} notifications as read.` });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid items-start gap-8 pb-8 lg:grid-cols-12">
      {/* Minimal Left Rail */}
      <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-3">
        <div className="border-b border-border/70 pb-4">
          <p className="text-[11px] font-semibold tracking-wider text-primary uppercase">
            {user.role}
          </p>
          <p className="mt-1 truncate text-base font-semibold">{user.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {user.patientCode ? `ID: ${user.patientCode}` : user.email}
          </p>
        </div>

        <nav className="space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className={cn("h-4 w-4", active && "text-primary")} />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="text-xs text-muted-foreground tabular-nums">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border/70 pt-4 text-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Pending labs</span>
            <span className="font-medium text-foreground tabular-nums">{pendingLabs}</span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Balance due</span>
            <span className="font-medium text-foreground tabular-nums">
              {formatCurrency(totalDue)}
            </span>
          </div>
        </div>
      </aside>

      {/* Clean Main Panel */}
      <section className="space-y-6 lg:col-span-9">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{tabMeta[tab].title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{tabMeta[tab].description}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
              className="gap-1.5"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              Refresh
            </Button>
            {tab === "appointments" && (
              <Link href="/doctors">
                <Button size="sm">Book Appointment</Button>
              </Link>
            )}
            {tab === "notifications" && unreadCount > 0 && (
              <Button size="sm" onClick={handleMarkAllRead} disabled={busyId === "all-read"}>
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700",
            )}
          >
            <span className="inline-flex items-center gap-2">
              {feedback.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              {feedback.text}
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ADMIN OVERVIEW */}
        {tab === "admin" && user.role === "ADMIN" && adminData && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Patients" value={adminData.summary.totalPatients} icon={Users} />
              <Stat
                label="Active Queue"
                value={adminData.summary.activeQueueCount}
                icon={ClipboardList}
              />
              <Stat
                label="Collected"
                value={formatCurrency(adminData.summary.totalCollected)}
                icon={TrendingUp}
              />
              <Stat
                label="Outstanding"
                value={formatCurrency(adminData.summary.totalOutstanding)}
                icon={Wallet}
              />
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border/70 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3">Branch</th>
                    <th className="px-4 py-3 text-right">Appointments</th>
                    <th className="px-4 py-3 text-right">Pending</th>
                    <th className="px-4 py-3 text-right">Published</th>
                    <th className="px-4 py-3 text-right">Collected</th>
                    <th className="px-5 py-3 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {adminData.branchPerformance.map((row) => (
                    <tr key={row.branch.id} className="hover:bg-muted/20">
                      <td className="px-5 py-3.5 font-medium">{row.branch.name}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{row.appointments}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {row.pendingLabOrders}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {row.publishedLabOrders}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-emerald-700 tabular-nums">
                        {formatCurrency(row.collectedAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">
                        {formatCurrency(row.outstandingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Recent Audit Trail</h2>
              <div className="divide-y divide-border/60 border-y border-border/60">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-medium text-foreground">{log.action}</span>
                      <span className="text-muted-foreground">
                        {log.entityType} ·{" "}
                        {log.actor ? `${log.actor.fullName} (${log.actor.role})` : "System"}
                      </span>
                    </div>
                    <span className="text-muted-foreground tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* APPOINTMENTS */}
        {tab === "appointments" && (
          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white">
            {appointments.length === 0 ? (
              <p className="py-14 text-center text-sm text-muted-foreground">
                No appointments scheduled yet.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border/70 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Doctor &amp; Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {appointments.map((appt) => (
                    <tr key={appt.id} className="hover:bg-muted/20">
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs">{appt.appointmentCode}</p>
                        {appt.queueEntry && (
                          <p className="text-xs font-semibold text-primary">
                            Serial #{appt.queueEntry.serialNumber}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{appt.patient.fullName}</p>
                        <p className="text-xs text-muted-foreground">{appt.patient.patientCode}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{appt.doctor.user.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {appt.branch.code} · {new Date(appt.slot.startTime).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            appt.status === "CANCELLED"
                              ? "danger"
                              : appt.status === "COMPLETED"
                                ? "success"
                                : "info"
                          }
                        >
                          {appt.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                          <Button size="sm" variant="outline" onClick={() => openCancelModal(appt)}>
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* LAB ORDERS */}
        {tab === "lab" && (
          <div className="space-y-6">
            {user.role === "PATIENT" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Quick Order Test
                </p>
                <div className="flex flex-wrap gap-2">
                  {tests.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleOrderLab(t.id)}
                      className="rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                    >
                      {t.name} · {formatCurrency(t.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-border/70 border-y border-border/70">
              {labOrders.length === 0 ? (
                <p className="py-14 text-center text-sm text-muted-foreground">
                  No diagnostic orders yet.
                </p>
              ) : (
                labOrders.map((order) => {
                  const stepIndex = LAB_STEPS.indexOf(order.status as (typeof LAB_STEPS)[number]);
                  const next = NEXT_LAB_STATUS[order.status];
                  const canAdvance =
                    next &&
                    ((next === "PUBLISHED" && ["DOCTOR", "ADMIN"].includes(user.role)) ||
                      (next !== "PUBLISHED" &&
                        ["LAB_TECH", "DOCTOR", "ADMIN"].includes(user.role)));

                  return (
                    <div key={order.id} className="space-y-3 py-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{order.diagnosticTest.name}</span>
                            <Badge variant={order.status === "PUBLISHED" ? "success" : "warning"}>
                              {order.status}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {order.orderCode} · {order.patient.fullName} · {order.branch.name}
                          </p>
                        </div>
                        {canAdvance && next && (
                          <div className="flex flex-wrap items-center gap-2">
                            {next === "PENDING_APPROVAL" && (
                              <input
                                type="text"
                                placeholder="Enter result summary..."
                                value={resultDrafts[order.id] ?? ""}
                                onChange={(e) =>
                                  setResultDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="h-9 rounded-md border border-border bg-white px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              />
                            )}
                            <Button
                              size="sm"
                              disabled={busyId === order.id}
                              onClick={() => handleAdvanceLab(order, next)}
                            >
                              {next === "PUBLISHED" ? "Approve & Publish" : `Move to ${next}`}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {LAB_STEPS.map((step, idx) => (
                          <div
                            key={step}
                            className={cn(
                              "h-1 rounded-full",
                              idx <= stepIndex ? "bg-primary" : "bg-muted",
                            )}
                          />
                        ))}
                      </div>

                      {order.resultSummary && (
                        <p className="text-xs text-emerald-700">
                          <span className="font-semibold">Result:</span> {order.resultSummary}
                          {order.approvedBy ? ` · Approved by ${order.approvedBy.fullName}` : ""}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* BILLING */}
        {tab === "billing" && (
          <div className="divide-y divide-border/70 border-y border-border/70">
            {invoices.length === 0 ? (
              <p className="py-14 text-center text-sm text-muted-foreground">No invoices yet.</p>
            ) : (
              invoices.map((inv) => {
                const pct = inv.total > 0 ? Math.min(100, (inv.paidAmount / inv.total) * 100) : 0;
                return (
                  <div
                    key={inv.id}
                    className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{inv.invoiceNumber}</span>
                        <Badge
                          variant={
                            inv.status === "PAID"
                              ? "success"
                              : inv.status === "PARTIAL"
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {inv.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {inv.patient.fullName} · {inv.branch.code}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              pct >= 100 ? "bg-emerald-500" : "bg-primary",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatCurrency(inv.paidAmount)} / {formatCurrency(inv.total)}
                          {inv.balanceDue > 0 ? ` · Due ${formatCurrency(inv.balanceDue)}` : ""}
                        </span>
                      </div>
                    </div>

                    {["ADMIN", "RECEPTIONIST"].includes(user.role) && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {inv.balanceDue > 0 && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === inv.id}
                              onClick={() =>
                                handlePayInvoice(inv, Math.ceil(inv.balanceDue / 2), "PAYMENT")
                              }
                            >
                              Pay 50%
                            </Button>
                            <Button
                              size="sm"
                              disabled={busyId === inv.id}
                              onClick={() => handlePayInvoice(inv, inv.balanceDue, "PAYMENT")}
                            >
                              Settle Due
                            </Button>
                          </>
                        )}
                        {inv.paidAmount > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === inv.id}
                            onClick={() => openRefundModal(inv)}
                          >
                            Refund
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {tab === "notifications" && (
          <div className="divide-y divide-border/70 border-y border-border/70">
            {notifications.length === 0 ? (
              <p className="py-14 text-center text-sm text-muted-foreground">
                You&apos;re all caught up.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      {!n.readAt && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                  </div>
                  {!n.readAt && (
                    <Button size="sm" variant="outline" onClick={() => handleMarkRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Cancel Appointment Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
        description={
          cancelTarget
            ? `${cancelTarget.appointmentCode} · ${cancelTarget.patient.fullName} with ${cancelTarget.doctor.user.fullName}`
            : undefined
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Cancellation reason</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Doctor emergency, patient requested reschedule..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={releaseSlot}
              onChange={(e) => setReleaseSlot(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            Release this time slot back to available for other patients
          </label>

          {modalError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {modalError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCancelTarget(null)}>
              Keep Appointment
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={busyId === cancelTarget?.id}
              onClick={confirmCancelAppointment}
            >
              {busyId === cancelTarget?.id ? "Cancelling..." : "Confirm Cancel"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Refund Modal */}
      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title="Issue Refund"
        description={
          refundTarget
            ? `${refundTarget.invoiceNumber} · Paid ${formatCurrency(refundTarget.paidAmount)}`
            : undefined
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Refund amount (max {refundTarget ? formatCurrency(refundTarget.paidAmount) : ""})
            </label>
            <Input
              type="number"
              min={1}
              max={refundTarget?.paidAmount}
              step="0.01"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Note (optional)</label>
            <Input
              value={refundNote}
              onChange={(e) => setRefundNote(e.target.value)}
              placeholder="e.g., Discount adjustment or cancelled visit"
            />
          </div>

          {modalError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {modalError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" disabled={busyId === refundTarget?.id} onClick={confirmRefund}>
              {busyId === refundTarget?.id ? "Processing..." : "Confirm Refund"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-2xl border border-border/80 bg-white p-5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
    </div>
  );
}

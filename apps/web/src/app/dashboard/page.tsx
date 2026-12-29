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
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
          apiFetch<AuditLogItem[]>("/api/admin/audit-logs?limit=20"),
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
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-2xl bg-muted/70 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-9">
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/70" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-muted/70" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Card className="mx-auto max-w-md border-border/80 shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
            <LayoutDashboard className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Sign in to Workspace</CardTitle>
          <CardDescription>
            Select a role (Admin, Doctor, Receptionist, Lab Tech, or Patient) to view live hospital
            records.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Link href="/login">
            <Button size="lg" className="px-8">
              Continue to Sign in
            </Button>
          </Link>
        </CardContent>
      </Card>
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
      ? [{ id: "admin" as Tab, label: "Overview & Audit", icon: ShieldAlert }]
      : []),
    { id: "appointments", label: "Appointments", icon: CalendarCheck, count: appointments.length },
    { id: "lab", label: "Diagnostics & Lab", icon: FlaskConical, count: labOrders.length },
    { id: "billing", label: "Billing & Invoices", icon: CreditCard, count: invoices.length },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      count: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const handleCancelAppointment = async (appt: AppointmentItem) => {
    setFeedback(null);
    try {
      await apiFetch(`/api/appointments/${appt.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({
          reason: "Cancelled via CareFlow workspace",
          version: appt.version,
          releaseSlot: true,
        }),
      });
      setFeedback({ type: "ok", text: `Cancelled ${appt.appointmentCode} and released slot.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Cancel failed" });
    }
  };

  const handleOrderLab = async (diagnosticTestId: string) => {
    if (!branches[0]) return;
    setFeedback(null);
    try {
      await apiFetch("/api/lab/orders", {
        method: "POST",
        body: JSON.stringify({ diagnosticTestId, branchId: user.branchId ?? branches[0].id }),
      });
      setFeedback({ type: "ok", text: "Diagnostic order created and invoice generated." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Order failed" });
    }
  };

  const handleAdvanceLab = async (order: LabOrderItem, nextStatus: string) => {
    setFeedback(null);
    try {
      await apiFetch(`/api/lab/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          version: order.version,
          resultSummary:
            nextStatus === "PENDING_APPROVAL" ? "Values within normal reference range" : undefined,
        }),
      });
      setFeedback({ type: "ok", text: `${order.orderCode} transitioned to ${nextStatus}.` });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Transition failed",
      });
    }
  };

  const handlePayInvoice = async (inv: InvoiceItem, amount: number) => {
    setFeedback(null);
    try {
      await apiFetch(`/api/billing/invoices/${inv.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount,
          method: "CARD",
          type: "PAYMENT",
          version: inv.version,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Payment of ${formatCurrency(amount)} recorded for ${inv.invoiceNumber}.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Payment failed" });
    }
  };

  const handleMarkRead = async (id: string) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    await loadData();
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* Left Workspace Sidebar */}
      <aside className="rounded-2xl border border-border bg-white p-3 shadow-xs lg:sticky lg:top-24 lg:col-span-3">
        <div className="mb-3 rounded-xl bg-gradient-to-br from-teal-700 to-teal-900 p-4 text-white">
          <p className="text-[11px] font-medium tracking-wider text-teal-100 uppercase">
            {user.role} Workspace
          </p>
          <p className="mt-1 truncate text-base font-semibold">{user.fullName}</p>
          <p className="mt-0.5 truncate text-xs text-teal-100/90">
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
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className={cn("h-4 w-4", active && "text-primary")} />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-border/70 pt-3">
          <div className="flex items-center justify-between px-2 text-xs text-muted-foreground">
            <span>Pending Labs</span>
            <span className="font-semibold text-foreground tabular-nums">{pendingLabs}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-2 text-xs text-muted-foreground">
            <span>Balance Due</span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatCurrency(totalDue)}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <section className="space-y-5 lg:col-span-9">
        {feedback && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-xs",
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700",
            )}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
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
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="Unified Patients"
                value={adminData.summary.totalPatients.toString()}
                icon={Users}
                hint="Across all branches"
              />
              <KpiCard
                label="Active Queue"
                value={adminData.summary.activeQueueCount.toString()}
                icon={ClipboardList}
                hint="Waiting or called"
              />
              <KpiCard
                label="Collected Revenue"
                value={formatCurrency(adminData.summary.totalCollected)}
                icon={TrendingUp}
                hint={`of ${formatCurrency(adminData.summary.totalBilled)} billed`}
                accent
              />
              <KpiCard
                label="Outstanding Balance"
                value={formatCurrency(adminData.summary.totalOutstanding)}
                icon={Wallet}
                hint="Pending collection"
              />
            </div>

            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
                <CardTitle className="text-base">Branch-Wise Performance</CardTitle>
                <CardDescription>
                  Live operational &amp; financial aggregation directly from PostgreSQL.
                </CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/30 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <tr>
                      <th className="px-6 py-3">Branch</th>
                      <th className="px-4 py-3 text-right">Appointments</th>
                      <th className="px-4 py-3 text-right">Pending Labs</th>
                      <th className="px-4 py-3 text-right">Published</th>
                      <th className="px-4 py-3 text-right">Collected</th>
                      <th className="px-6 py-3 text-right">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 bg-white">
                    {adminData.branchPerformance.map((row) => (
                      <tr key={row.branch.id} className="transition-colors hover:bg-muted/30">
                        <td className="px-6 py-3.5">
                          <p className="font-medium">{row.branch.name}</p>
                          <p className="text-xs text-muted-foreground">{row.branch.code}</p>
                        </td>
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
                        <td className="px-6 py-3.5 text-right font-medium tabular-nums">
                          {formatCurrency(row.outstandingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
                <CardTitle className="text-base">Immutable Audit Trail</CardTitle>
                <CardDescription>
                  Complete accountability log of sensitive mutations across every branch.
                </CardDescription>
              </CardHeader>
              <div className="divide-y divide-border/60 bg-white">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-xs hover:bg-muted/20"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                      <span className="font-medium text-foreground">{log.entityType}</span>
                      <span className="text-muted-foreground">
                        by {log.actor ? `${log.actor.fullName} (${log.actor.role})` : "System"}
                      </span>
                    </div>
                    <span className="text-muted-foreground tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* APPOINTMENTS */}
        {tab === "appointments" && (
          <Card className="overflow-hidden shadow-xs">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-slate-50/60 pb-4">
              <div>
                <CardTitle className="text-base">Appointments</CardTitle>
                <CardDescription>
                  Role-scoped schedule with optimistic locking on cancellations.
                </CardDescription>
              </div>
              <Link href="/doctors">
                <Button size="sm">Book Appointment</Button>
              </Link>
            </CardHeader>
            <div className="overflow-x-auto bg-white">
              {appointments.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  No appointments scheduled yet.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/30 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <tr>
                      <th className="px-6 py-3">Code / Serial</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Doctor &amp; Branch</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-muted/25">
                        <td className="px-6 py-3.5">
                          <p className="font-mono text-xs font-medium">{appt.appointmentCode}</p>
                          {appt.queueEntry && (
                            <p className="text-xs font-semibold text-primary">
                              Serial #{appt.queueEntry.serialNumber}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium">{appt.patient.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            {appt.patient.patientCode}
                          </p>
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
                        <td className="px-6 py-3.5 text-right">
                          {appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCancelAppointment(appt)}
                            >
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
          </Card>
        )}

        {/* LAB ORDERS */}
        {tab === "lab" && (
          <div className="space-y-5">
            {user.role === "PATIENT" && (
              <Card className="shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Order Diagnostic Test</CardTitle>
                  <CardDescription>
                    Creates a tracked sample barcode and linked invoice atomically.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {tests.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleOrderLab(t.id)}
                      className="flex items-center justify-between rounded-xl border border-border bg-white px-3.5 py-2.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-accent/40"
                    >
                      <span className="truncate font-medium">{t.name}</span>
                      <span className="ml-2 shrink-0 text-xs font-semibold text-primary tabular-nums">
                        {formatCurrency(t.price)}
                      </span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
                <CardTitle className="text-base">Diagnostic Sample Pipeline</CardTitle>
                <CardDescription>
                  Segregation of duties: lab staff process samples; only doctors or admins can
                  approve and publish.
                </CardDescription>
              </CardHeader>
              <div className="divide-y divide-border/60 bg-white">
                {labOrders.length === 0 ? (
                  <p className="p-10 text-center text-sm text-muted-foreground">
                    No lab orders yet.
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
                      <div key={order.id} className="space-y-3 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{order.diagnosticTest.name}</span>
                              <Badge variant={order.status === "PUBLISHED" ? "success" : "warning"}>
                                {order.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {order.orderCode} · Barcode: {order.sampleBarcode ?? "—"} ·{" "}
                              {order.patient.fullName} · {order.branch.name}
                            </p>
                          </div>
                          {canAdvance && next && (
                            <Button size="sm" onClick={() => handleAdvanceLab(order, next)}>
                              {next === "PUBLISHED" ? "Approve & Publish" : `Advance → ${next}`}
                            </Button>
                          )}
                        </div>

                        {/* 5-Stage Progress Bar */}
                        <div className="grid grid-cols-5 gap-1.5">
                          {LAB_STEPS.map((step, idx) => (
                            <div key={step} className="space-y-1">
                              <div
                                className={cn(
                                  "h-1.5 rounded-full transition-colors",
                                  idx <= stepIndex ? "bg-primary" : "bg-muted",
                                )}
                              />
                              <p className="hidden truncate text-[9px] font-medium text-muted-foreground uppercase sm:block">
                                {step.replace("_", " ")}
                              </p>
                            </div>
                          ))}
                        </div>

                        {order.resultSummary && (
                          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-800">
                            <span className="font-semibold">Result:</span> {order.resultSummary}
                            {order.approvedBy && (
                              <span className="ml-2 text-emerald-700">
                                · Approved by {order.approvedBy.fullName}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>
        )}

        {/* BILLING */}
        {tab === "billing" && (
          <Card className="overflow-hidden shadow-xs">
            <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
              <CardTitle className="text-base">Invoices &amp; Payments</CardTitle>
              <CardDescription>
                Atomic server-side balances with overpayment protection and refund tracking.
              </CardDescription>
            </CardHeader>
            <div className="divide-y divide-border/60 bg-white">
              {invoices.length === 0 ? (
                <p className="p-10 text-center text-sm text-muted-foreground">No invoices yet.</p>
              ) : (
                invoices.map((inv) => {
                  const pct = inv.total > 0 ? Math.min(100, (inv.paidAmount / inv.total) * 100) : 0;
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {inv.invoiceNumber}
                          </span>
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
                          <div className="h-2 max-w-xs flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                pct >= 100 ? "bg-emerald-500" : "bg-primary",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatCurrency(inv.paidAmount)} / {formatCurrency(inv.total)} paid
                            {inv.balanceDue > 0 ? ` · Due ${formatCurrency(inv.balanceDue)}` : ""}
                          </span>
                        </div>
                      </div>

                      {["ADMIN", "RECEPTIONIST"].includes(user.role) && inv.balanceDue > 0 && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePayInvoice(inv, Math.ceil(inv.balanceDue / 2))}
                          >
                            Pay 50%
                          </Button>
                          <Button size="sm" onClick={() => handlePayInvoice(inv, inv.balanceDue)}>
                            Settle Due
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        )}

        {/* NOTIFICATIONS */}
        {tab === "notifications" && (
          <Card className="overflow-hidden shadow-xs">
            <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
              <CardTitle className="text-base">Notifications</CardTitle>
              <CardDescription>
                Real-time alerts for bookings, queue calls, cancellations, and approved reports.
              </CardDescription>
            </CardHeader>
            <div className="divide-y divide-border/60 bg-white">
              {notifications.length === 0 ? (
                <p className="p-10 text-center text-sm text-muted-foreground">
                  You&apos;re all caught up.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 px-6 py-4",
                      !n.readAt && "bg-sky-50/40",
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{n.title}</span>
                        {!n.readAt && <Badge variant="info">NEW</Badge>}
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
          </Card>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Users;
  accent?: boolean;
}) {
  return (
    <Card className={cn("shadow-xs", accent && "border-primary/30 bg-teal-50/40")}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              accent ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

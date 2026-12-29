"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";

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

const NEXT_LAB_STATUS: Record<string, string | null> = {
  ORDERED: "SAMPLE_COLLECTED",
  SAMPLE_COLLECTED: "PROCESSING",
  PROCESSING: "PENDING_APPROVAL",
  PENDING_APPROVAL: "PUBLISHED",
  PUBLISHED: null,
  CANCELLED: null,
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("appointments");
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
    if (!user) return;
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
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (authLoading) {
    return <p className="text-sm text-muted-foreground">Checking session...</p>;
  }

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <CardTitle>Sign in required</CardTitle>
          <CardDescription>
            Use one of the demo accounts to explore the Patient, Doctor, Receptionist, Lab Tech, or
            Admin workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/login">
            <Button>Go to Sign in</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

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
      setFeedback({ type: "ok", text: "Lab order created and invoice generated." });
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
          resultSummary: nextStatus === "PENDING_APPROVAL" ? "Within reference range" : undefined,
        }),
      });
      setFeedback({ type: "ok", text: `${order.orderCode} moved to ${nextStatus}.` });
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
          method: "SIMULATED",
          type: "PAYMENT",
          version: inv.version,
        }),
      });
      setFeedback({ type: "ok", text: `Recorded payment of ৳${amount} for ${inv.invoiceNumber}.` });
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">CareFlow Workspace</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user.fullName}</span> (
            {user.role}){user.patientCode ? ` · Unified ID: ${user.patientCode}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={tab === "appointments" ? "default" : "outline"}
            onClick={() => setTab("appointments")}
          >
            Appointments ({appointments.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "lab" ? "default" : "outline"}
            onClick={() => setTab("lab")}
          >
            Lab Orders ({labOrders.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "billing" ? "default" : "outline"}
            onClick={() => setTab("billing")}
          >
            Billing ({invoices.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "notifications" ? "default" : "outline"}
            onClick={() => setTab("notifications")}
          >
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
          </Button>
          {user.role === "ADMIN" && (
            <Button
              size="sm"
              variant={tab === "admin" ? "default" : "outline"}
              onClick={() => setTab("admin")}
            >
              Admin Analytics
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === "ok"
              ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {feedback.text}
        </div>
      )}

      {tab === "appointments" && (
        <Card>
          <CardHeader>
            <CardTitle>Appointments</CardTitle>
            <CardDescription>
              Scoped to your role with optimistic locking on cancellations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No appointments yet.{" "}
                <Link href="/doctors" className="underline">
                  Book one now
                </Link>
                .
              </p>
            ) : (
              appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{appt.appointmentCode}</span>
                      <Badge variant={appt.status === "CANCELLED" ? "danger" : "info"}>
                        {appt.status}
                      </Badge>
                      {appt.queueEntry && (
                        <Badge variant="outline">Serial #{appt.queueEntry.serialNumber}</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {appt.patient.fullName} · {appt.doctor.user.fullName} ({appt.doctor.specialty}
                      ) · {appt.branch.name} · {new Date(appt.slot.startTime).toLocaleString()}
                    </p>
                  </div>
                  {appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancelAppointment(appt)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === "lab" && (
        <div className="space-y-6">
          {user.role === "PATIENT" && (
            <Card>
              <CardHeader>
                <CardTitle>Order Diagnostic Test</CardTitle>
                <CardDescription>
                  Auto-generates a sample barcode and invoice in a single transaction.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {tests.map((t) => (
                  <Button
                    key={t.id}
                    variant="outline"
                    size="sm"
                    onClick={() => handleOrderLab(t.id)}
                  >
                    {t.code} — {t.name} (৳{t.price})
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Diagnostic Orders</CardTitle>
              <CardDescription>
                Strict state machine: ORDERED → SAMPLE_COLLECTED → PROCESSING → PENDING_APPROVAL →
                PUBLISHED (requires Doctor/Admin approval).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {labOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">No diagnostic orders yet.</p>
              ) : (
                labOrders.map((order) => {
                  const next = NEXT_LAB_STATUS[order.status];
                  const canAdvance =
                    next &&
                    ((next === "PUBLISHED" && ["DOCTOR", "ADMIN"].includes(user.role)) ||
                      (next !== "PUBLISHED" &&
                        ["LAB_TECH", "DOCTOR", "ADMIN"].includes(user.role)));

                  return (
                    <div
                      key={order.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{order.orderCode}</span>
                          <Badge variant={order.status === "PUBLISHED" ? "success" : "warning"}>
                            {order.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {order.diagnosticTest.name} · {order.patient.fullName} · Barcode:{" "}
                          {order.sampleBarcode ?? "—"} · {order.branch.name}
                        </p>
                        {order.resultSummary && (
                          <p className="mt-1 text-xs font-medium text-emerald-700">
                            Result: {order.resultSummary}
                            {order.approvedBy ? ` (Approved by ${order.approvedBy.fullName})` : ""}
                          </p>
                        )}
                      </div>

                      {canAdvance && next && (
                        <Button size="sm" onClick={() => handleAdvanceLab(order, next)}>
                          {next === "PUBLISHED" ? "Approve & Publish" : `Move to ${next}`}
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "billing" && (
        <Card>
          <CardHeader>
            <CardTitle>Invoices &amp; Payments</CardTitle>
            <CardDescription>
              Server-calculated balances with atomic partial/full payments and overpayment guards.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices yet.</p>
            ) : (
              invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{inv.invoiceNumber}</span>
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
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {inv.patient.fullName} · Total: ৳{inv.total} · Paid: ৳{inv.paidAmount} · Due:
                      ৳{inv.balanceDue} · {inv.branch.code}
                    </p>
                  </div>

                  {["ADMIN", "RECEPTIONIST"].includes(user.role) && inv.balanceDue > 0 && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePayInvoice(inv, Math.ceil(inv.balanceDue / 2))}
                      >
                        Pay 50%
                      </Button>
                      <Button size="sm" onClick={() => handlePayInvoice(inv, inv.balanceDue)}>
                        Mark Paid
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === "notifications" && (
        <Card>
          <CardHeader>
            <CardTitle>Simulated Notifications Inbox</CardTitle>
            <CardDescription>
              Booking confirmations, queue call alerts, cancellations, and lab report notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{n.title}</span>
                      {!n.readAt && <Badge variant="info">NEW</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
                  </div>
                  {!n.readAt && (
                    <Button size="sm" variant="outline" onClick={() => handleMarkRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === "admin" && user.role === "ADMIN" && adminData && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Patients (Unified)</CardDescription>
                <CardTitle className="text-2xl">{adminData.summary.totalPatients}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Active Queue</CardDescription>
                <CardTitle className="text-2xl">{adminData.summary.activeQueueCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Collected Revenue</CardDescription>
                <CardTitle className="text-2xl">৳{adminData.summary.totalCollected}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Outstanding Due</CardDescription>
                <CardTitle className="text-2xl">৳{adminData.summary.totalOutstanding}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Branch Performance</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs text-muted-foreground uppercase">
                  <tr>
                    <th className="py-2 pr-4">Branch</th>
                    <th className="py-2 pr-4">Appointments</th>
                    <th className="py-2 pr-4">Pending Labs</th>
                    <th className="py-2 pr-4">Published Labs</th>
                    <th className="py-2 pr-4">Collected</th>
                    <th className="py-2">Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {adminData.branchPerformance.map((row) => (
                    <tr key={row.branch.id} className="border-b border-border/50">
                      <td className="py-3 pr-4 font-medium">{row.branch.name}</td>
                      <td className="py-3 pr-4">{row.appointments}</td>
                      <td className="py-3 pr-4">{row.pendingLabOrders}</td>
                      <td className="py-3 pr-4">{row.publishedLabOrders}</td>
                      <td className="py-3 pr-4">৳{row.collectedAmount}</td>
                      <td className="py-3">৳{row.outstandingBalance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Audit Trail</CardTitle>
              <CardDescription>Immutable log of sensitive actions across branches.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold">{log.action}</span>{" "}
                    <span className="text-muted-foreground">
                      on {log.entityType} ({log.entityId.slice(0, 8)}…) by{" "}
                      {log.actor ? `${log.actor.fullName} (${log.actor.role})` : "System"}
                    </span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

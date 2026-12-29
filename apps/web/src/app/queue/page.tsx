"use client";

import { useEffect, useState } from "react";
import { Radio, Users, Clock, CalendarDays } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, getApiUrl } from "@/lib/api";

interface QueueEntry {
  id: string;
  serialNumber: number;
  status: string;
  version: number;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  currentServingSerial: number | null;
  doctor: { id: string; fullName: string; specialty: string };
  branch: { id: string; code: string; name: string };
  appointment: { appointmentCode: string; patient: { patientCode: string; fullName: string } };
}

interface QueueBoard {
  date: string;
  total: number;
  waitingCount: number;
  entries: QueueEntry[];
}

const STATUS_BADGE: Record<string, "info" | "warning" | "success" | "secondary" | "danger"> = {
  WAITING: "secondary",
  CALLED: "warning",
  IN_CONSULTATION: "info",
  COMPLETED: "success",
  SKIPPED: "danger",
};

export default function QueuePage() {
  const { user } = useAuth();
  const [board, setBoard] = useState<QueueBoard | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManage = user && ["DOCTOR", "RECEPTIONIST", "ADMIN"].includes(user.role);

  useEffect(() => {
    const source = new EventSource(`${getApiUrl()}/api/queue/stream`);

    source.addEventListener("open", () => setConnected(true));
    source.addEventListener("queue", (event) => {
      try {
        setBoard(JSON.parse((event as MessageEvent).data) as QueueBoard);
        setConnected(true);
      } catch {
        // Ignore malformed frame
      }
    });
    source.addEventListener("error", () => setConnected(false));

    return () => {
      source.close();
    };
  }, []);

  const updateStatus = async (entry: QueueEntry, status: string) => {
    setError(null);
    try {
      await apiFetch(`/api/queue/${entry.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, version: entry.version }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update queue status");
    }
  };

  const nowServing = board?.entries.find(
    (e) => e.status === "CALLED" || e.status === "IN_CONSULTATION",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Live Queue Board</h1>
          <p className="text-muted-foreground">
            Server-Sent Events (SSE) — updates instantaneously with zero manual refresh.
          </p>
        </div>

        <Badge variant={connected ? "success" : "warning"} className="gap-2 px-3 py-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "animate-pulse bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {connected ? "LIVE STREAM" : "RECONNECTING"}
        </Badge>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {nowServing && (
        <Card className="border-primary/30 bg-gradient-to-r from-teal-50 via-white to-sky-50">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground shadow-sm">
                #{nowServing.serialNumber}
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Now Serving
                </p>
                <p className="text-xl font-semibold">{nowServing.appointment.patient.fullName}</p>
                <p className="text-sm text-muted-foreground">
                  {nowServing.doctor.fullName} · {nowServing.branch.name}
                </p>
              </div>
            </div>
            <Badge variant={STATUS_BADGE[nowServing.status] ?? "info"} className="px-3 py-1">
              {nowServing.status}
            </Badge>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Queue Date</CardDescription>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{board?.date ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Today</CardDescription>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{board?.total ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Waiting Now</CardDescription>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-primary">{board?.waitingCount ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Queue Entries</CardTitle>
          <CardDescription>
            {canManage
              ? "Advance patients through CALLED → IN_CONSULTATION → COMPLETED."
              : "Patients automatically see their turn and estimated wait time here."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!board || board.entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
              <Radio className="mb-3 h-8 w-8 text-muted-foreground/60" />
              <p className="font-medium">Queue is currently empty</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Book an appointment from Doctors to watch serial updates appear live here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {board.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-white p-4 transition-colors hover:border-primary/30 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold ${
                        entry.status === "CALLED" || entry.status === "IN_CONSULTATION"
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      #{entry.serialNumber}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{entry.appointment.patient.fullName}</p>
                        <Badge variant={STATUS_BADGE[entry.status] ?? "secondary"}>
                          {entry.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {entry.doctor.fullName} ({entry.doctor.specialty}) · {entry.branch.name}
                      </p>
                      {entry.status === "WAITING" && (
                        <p className="mt-1 text-xs font-medium text-primary">
                          {entry.patientsAhead} ahead · Est. wait ~{entry.estimatedWaitMinutes} min
                        </p>
                      )}
                    </div>
                  </div>

                  {canManage && entry.status !== "COMPLETED" && entry.status !== "SKIPPED" && (
                    <div className="flex flex-wrap gap-2">
                      {entry.status === "WAITING" && (
                        <Button size="sm" onClick={() => updateStatus(entry, "CALLED")}>
                          Call Next
                        </Button>
                      )}
                      {entry.status === "CALLED" && (
                        <Button size="sm" onClick={() => updateStatus(entry, "IN_CONSULTATION")}>
                          Start Visit
                        </Button>
                      )}
                      {entry.status === "IN_CONSULTATION" && (
                        <Button size="sm" onClick={() => updateStatus(entry, "COMPLETED")}>
                          Complete
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(entry, "SKIPPED")}
                      >
                        Skip
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

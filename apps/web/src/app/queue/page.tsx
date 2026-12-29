"use client";

import { useEffect, useState } from "react";
import { Clock, Radio, Users } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, getApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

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

  const nowServing = board?.entries.find((e) => e.status === "IN_CONSULTATION");
  const calledNext = board?.entries.find((e) => e.status === "CALLED");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Live Queue Monitor</h1>
          <p className="text-sm text-muted-foreground">
            Real-time clinic display synchronized via Server-Sent Events (SSE).
          </p>
        </div>

        <Badge variant={connected ? "success" : "warning"} className="gap-2 px-3 py-1.5">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              connected ? "animate-pulse bg-emerald-500" : "bg-amber-500",
            )}
          />
          {connected ? "LIVE CONNECTED" : "RECONNECTING"}
        </Badge>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Waiting-room Monitor Panel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-6 text-white shadow-lg">
            <div className="flex items-center justify-between text-xs font-medium tracking-wider text-teal-200 uppercase">
              <span>Now In Consultation</span>
              <span>{board?.date ?? "Today"}</span>
            </div>

            {nowServing ? (
              <div className="mt-6 space-y-2">
                <div className="text-6xl font-bold tracking-tight tabular-nums">
                  #{nowServing.serialNumber}
                </div>
                <p className="text-xl font-semibold">{nowServing.appointment.patient.fullName}</p>
                <p className="text-sm text-teal-100/80">
                  {nowServing.doctor.fullName} · {nowServing.branch.name}
                </p>
              </div>
            ) : (
              <div className="py-10 text-center text-teal-100/70">
                <p className="text-lg font-medium">No active consultation</p>
              </div>
            )}

            {calledNext && (
              <div className="mt-6 flex items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                    Called Next
                  </p>
                  <p className="text-sm font-medium">{calledNext.appointment.patient.fullName}</p>
                </div>
                <span className="text-2xl font-bold tabular-nums">#{calledNext.serialNumber}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card className="shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Total Today</span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums">{board?.total ?? 0}</p>
              </CardContent>
            </Card>
            <Card className="border-primary/30 bg-teal-50/40 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Waiting</span>
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-primary tabular-nums">
                  {board?.waitingCount ?? 0}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Upcoming Queue Table */}
        <Card className="overflow-hidden shadow-xs lg:col-span-7">
          <CardHeader className="border-b border-border/60 bg-slate-50/60 pb-4">
            <CardTitle className="text-base">Queue Lineup</CardTitle>
            <CardDescription>
              {canManage
                ? "Click actions below to call, start, complete, or skip patients live."
                : "Automatic estimated wait time calculated from each doctor's average consult time."}
            </CardDescription>
          </CardHeader>
          <div className="divide-y divide-border/60 bg-white">
            {!board || board.entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <Radio className="mb-3 h-8 w-8 text-muted-foreground/50" />
                <p className="font-medium">No patients in today&apos;s queue</p>
              </div>
            ) : (
              board.entries.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center",
                    entry.status === "IN_CONSULTATION" && "bg-teal-50/40",
                    entry.status === "CALLED" && "bg-amber-50/40",
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                        entry.status === "IN_CONSULTATION"
                          ? "bg-primary text-primary-foreground"
                          : entry.status === "CALLED"
                            ? "bg-amber-500 text-white"
                            : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      #{entry.serialNumber}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {entry.appointment.patient.fullName}
                        </span>
                        <Badge variant={STATUS_BADGE[entry.status] ?? "secondary"}>
                          {entry.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {entry.doctor.fullName} · {entry.branch.code}
                        {entry.status === "WAITING"
                          ? ` · ${entry.patientsAhead} ahead (~${entry.estimatedWaitMinutes}m wait)`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {canManage && entry.status !== "COMPLETED" && entry.status !== "SKIPPED" && (
                    <div className="flex flex-wrap gap-2">
                      {entry.status === "WAITING" && (
                        <Button size="sm" onClick={() => updateStatus(entry, "CALLED")}>
                          Call
                        </Button>
                      )}
                      {entry.status === "CALLED" && (
                        <Button size="sm" onClick={() => updateStatus(entry, "IN_CONSULTATION")}>
                          Start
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
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

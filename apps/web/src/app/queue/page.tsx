"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Live Queue Board</h1>
          <p className="text-muted-foreground">
            Powered by Server-Sent Events (SSE) — updates instantaneously with zero refresh.
          </p>
        </div>

        <Badge variant={connected ? "success" : "warning"} className="gap-1.5 px-3 py-1">
          <Radio className="h-3.5 w-3.5" />
          {connected ? "LIVE" : "RECONNECTING..."}
        </Badge>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Queue Date</CardDescription>
            <CardTitle className="text-2xl">{board?.date ?? "—"}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Today</CardDescription>
            <CardTitle className="text-2xl">{board?.total ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Waiting Now</CardDescription>
            <CardTitle className="text-2xl">{board?.waitingCount ?? 0}</CardTitle>
          </CardHeader>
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
            <p className="py-8 text-center text-sm text-muted-foreground">
              No patients in today&apos;s queue yet. Book a slot from Doctors &amp; Booking to see
              it appear live!
            </p>
          ) : (
            <div className="space-y-3">
              {board.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">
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
                        <p className="mt-1 text-xs font-medium text-sky-700">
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

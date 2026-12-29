"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";

interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
}

interface Doctor {
  id: string;
  fullName: string;
  specialty: string;
  qualification: string;
  consultationFee: number;
  avgConsultMins: number;
  bio: string | null;
  schedules: Array<{ branch: { id: string; code: string; name: string } }>;
}

interface Slot {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  branch: { id: string; code: string; name: string };
}

interface BookingResult {
  appointmentCode: string;
  queue: { serialNumber: number };
  invoice: { invoiceNumber: string; total: number };
  doctor: { fullName: string };
  branch: { name: string };
}

export default function DoctorsPage() {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slotsByDoctor, setSlotsByDoctor] = useState<Record<string, Slot[]>>({});
  const [loading, setLoading] = useState(true);
  const [bookingSlotId, setBookingSlotId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const loadDirectory = useCallback(async (branchId: string) => {
    setLoading(true);
    try {
      const [branchList, doctorList] = await Promise.all([
        apiFetch<Branch[]>("/api/branches", { token: null }),
        apiFetch<Doctor[]>(`/api/doctors${branchId ? `?branchId=${branchId}` : ""}`, {
          token: null,
        }),
      ]);
      setBranches(branchList);
      setDoctors(doctorList);

      const slotEntries = await Promise.all(
        doctorList.map(async (d) => {
          const slots = await apiFetch<Slot[]>(
            `/api/doctors/${d.id}/slots${branchId ? `?branchId=${branchId}` : ""}`,
            { token: null },
          );
          return [d.id, slots] as const;
        }),
      );
      setSlotsByDoctor(Object.fromEntries(slotEntries));
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load doctors",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory(selectedBranch);
  }, [loadDirectory, selectedBranch]);

  const handleBook = async (slotId: string) => {
    if (!user) {
      setMessage({ type: "error", text: "Please sign in as a Patient to book an appointment." });
      return;
    }

    setBookingSlotId(slotId);
    setMessage(null);
    try {
      const result = await apiFetch<BookingResult>("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ slotId, reason: "General consultation" }),
      });
      setMessage({
        type: "ok",
        text: `Confirmed ${result.appointmentCode} with ${result.doctor.fullName} at ${result.branch.name}. Queue serial #${result.queue.serialNumber}. Invoice ${result.invoice.invoiceNumber} (৳${result.invoice.total}).`,
      });
      await loadDirectory(selectedBranch);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not book slot",
      });
    } finally {
      setBookingSlotId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Doctors &amp; Booking</h1>
          <p className="text-muted-foreground">
            Filter across branches and book available slots atomically — zero double-booking.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={selectedBranch === "" ? "default" : "outline"}
            onClick={() => setSelectedBranch("")}
          >
            All Branches
          </Button>
          {branches.map((b) => (
            <Button
              key={b.id}
              size="sm"
              variant={selectedBranch === b.id ? "default" : "outline"}
              onClick={() => setSelectedBranch(b.id)}
            >
              {b.code} — {b.name.replace("CareFlow ", "")}
            </Button>
          ))}
        </div>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <span>
            Sign in with the demo Patient account to book a slot and get a live queue serial.
          </span>
          <Link href="/login">
            <Button size="sm">Sign in</Button>
          </Link>
        </div>
      )}

      {message && (
        <div
          className={
            message.type === "ok"
              ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading doctors and available slots...</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {doctors.map((doctor) => {
            const slots = slotsByDoctor[doctor.id] ?? [];
            return (
              <Card key={doctor.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{doctor.fullName}</CardTitle>
                      <CardDescription className="mt-1">{doctor.qualification}</CardDescription>
                    </div>
                    <Badge variant="info">{doctor.specialty}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> ~{doctor.avgConsultMins} min / visit
                    </span>
                    <span className="font-medium text-foreground">
                      Fee: ৳{doctor.consultationFee}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase">
                    <Calendar className="h-3.5 w-3.5" />
                    Available Slots ({slots.length})
                  </div>

                  {slots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No available slots right now.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {slots.slice(0, 6).map((slot) => {
                        const dt = new Date(slot.startTime);
                        return (
                          <Button
                            key={slot.id}
                            variant="outline"
                            size="sm"
                            disabled={bookingSlotId === slot.id}
                            onClick={() => handleBook(slot.id)}
                            className="h-auto flex-col items-start gap-0.5 py-2 text-left"
                          >
                            <span className="text-xs font-semibold">
                              {dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}{" "}
                              ·{" "}
                              {dt.toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-normal text-muted-foreground">
                              <MapPin className="h-3 w-3" /> {slot.branch.code}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

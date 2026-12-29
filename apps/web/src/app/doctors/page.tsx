"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin, Search, Stethoscope } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  email: string;
  specialty: string;
  qualification: string;
  consultationFee: number;
  avgConsultMins: number;
  bio: string | null;
  schedules: Array<{ branch: { id: string; code: string; name: string } }>;
}

const DOCTOR_PHOTOS: Record<string, string> = {
  "dr.karim@careflow.demo": "/images/doctors/dr-karim.jpg",
  "dr.sadia@careflow.demo": "/images/doctors/dr-sadia.jpg",
  "dr.mehedi@careflow.demo": "/images/doctors/dr-mehedi.jpg",
  "dr.tania@careflow.demo": "/images/doctors/dr-tania.jpg",
};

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
  const [search, setSearch] = useState("");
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
        body: JSON.stringify({ slotId, reason: "Specialist consultation" }),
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

  const filteredDoctors = doctors.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.fullName.toLowerCase().includes(q) ||
      d.specialty.toLowerCase().includes(q) ||
      d.qualification.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Find a Specialist</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time slot availability across CareFlow branches with atomic double-booking
            protection.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor or specialty..."
            className="pl-9"
          />
        </div>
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
            {b.code} · {b.name.replace("CareFlow ", "")}
          </Button>
        ))}
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <span>Sign in as a Patient to claim a slot and receive a live queue serial.</span>
          <Link href="/login">
            <Button size="sm">Sign in</Button>
          </Link>
        </div>
      )}

      {message && (
        <div
          className={
            message.type === "ok"
              ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-muted/70" />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <Card className="p-10 text-center">
          <Stethoscope className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          <p className="font-medium">No doctors match your search</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing the filter or selecting another branch.
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredDoctors.map((doctor) => {
            const slots = slotsByDoctor[doctor.id] ?? [];
            const initials = doctor.fullName
              .replace(/^Dr\.\s*/i, "")
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <Card key={doctor.id} className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-4">
                    {DOCTOR_PHOTOS[doctor.email] ? (
                      <img
                        src={DOCTOR_PHOTOS[doctor.email]}
                        alt={doctor.fullName}
                        className="h-16 w-16 shrink-0 rounded-2xl border border-border/80 object-cover object-top shadow-xs"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-sm font-semibold text-white shadow-xs">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-base">{doctor.fullName}</CardTitle>
                        <Badge variant="info">{doctor.specialty}</Badge>
                      </div>
                      <CardDescription className="mt-0.5 text-xs">
                        {doctor.qualification}
                      </CardDescription>
                      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" /> ~{doctor.avgConsultMins} min
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">
                          Fee: ৳{doctor.consultationFee.toLocaleString("en-US")}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 border-t border-border/60 pt-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Available Slots
                    </span>
                    <span className="tabular-nums">{slots.length} open</span>
                  </div>

                  {slots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No available slots right now.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {slots.slice(0, 6).map((slot) => {
                        const dt = new Date(slot.startTime);
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={bookingSlotId === slot.id}
                            onClick={() => handleBook(slot.id)}
                            className="flex flex-col items-start rounded-lg border border-border bg-white px-2.5 py-2 text-left transition-all hover:border-primary hover:bg-accent/50 disabled:opacity-50"
                          >
                            <span className="text-xs font-semibold tabular-nums">
                              {dt.toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                              <MapPin className="h-2.5 w-2.5" />
                              {dt.toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                              })}{" "}
                              · {slot.branch.code}
                            </span>
                          </button>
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

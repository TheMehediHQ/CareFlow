"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, MapPin, Search, Stethoscope, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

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

const DOCTOR_PHOTOS: Record<string, string> = {
  "dr.karim@careflow.demo": "/images/doctors/dr-karim.jpg",
  "dr.sadia@careflow.demo": "/images/doctors/dr-sadia.jpg",
  "dr.mehedi@careflow.demo": "/images/doctors/dr-mehedi.jpg",
  "dr.tania@careflow.demo": "/images/doctors/dr-tania.jpg",
};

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
        text: `Appointment ${result.appointmentCode} confirmed with ${result.doctor.fullName} · Queue Serial #${result.queue.serialNumber} · Invoice ${result.invoice.invoiceNumber} (৳${result.invoice.total}).`,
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
    <div className="space-y-8 pb-8">
      {/* Clean Header & Search */}
      <div className="flex flex-col gap-6 border-b border-border/70 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Medical Directory
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Find &amp; book a specialist
          </h1>
          <p className="text-sm text-muted-foreground">
            Live slot availability across CareFlow branches with guaranteed no double-booking.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or specialty..."
            className="bg-white pl-9"
          />
        </div>
      </div>

      {/* Subtle Branch Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedBranch("")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
            selectedBranch === ""
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:text-foreground",
          )}
        >
          All Centers
        </button>
        {branches.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBranch(b.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              selectedBranch === b.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {b.name.replace("CareFlow ", "")}
          </button>
        ))}
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent/60 px-4 py-3 text-sm text-accent-foreground">
          <span>Sign in with the demo Patient account to reserve a time slot.</span>
          <Link href="/login">
            <Button size="sm">Sign in</Button>
          </Link>
        </div>
      )}

      {message && (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            message.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700",
          )}
        >
          <span className="inline-flex items-center gap-2">
            {message.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            {message.text}
          </span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Doctor List */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted/70" />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="py-16 text-center">
          <Stethoscope className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
          <p className="font-medium">No specialists match your search</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your filter or switching centers.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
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
              <article
                key={doctor.id}
                className="flex flex-col justify-between rounded-2xl border border-border/80 bg-white p-6 transition-colors hover:border-primary/40"
              >
                {/* Top Profile Row */}
                <div className="flex gap-5">
                  <div className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {DOCTOR_PHOTOS[doctor.email] ? (
                      <img
                        src={DOCTOR_PHOTOS[doctor.email]}
                        alt={doctor.fullName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-teal-900 text-lg font-semibold text-white">
                        {initials}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                      {doctor.specialty}
                    </p>
                    <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
                      {doctor.fullName}
                    </h2>
                    <p className="text-xs text-muted-foreground">{doctor.qualification}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {doctor.avgConsultMins} min visit
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        ৳{doctor.consultationFee.toLocaleString("en-US")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Slots Section */}
                <div className="mt-5 border-t border-border/60 pt-4">
                  <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      Next available slots
                    </span>
                    <span className="tabular-nums">{slots.length} open</span>
                  </div>

                  {slots.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No available slots right now.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {slots.slice(0, 6).map((slot) => {
                        const dt = new Date(slot.startTime);
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={bookingSlotId === slot.id}
                            onClick={() => handleBook(slot.id)}
                            className="rounded-lg border border-border/80 bg-slate-50/60 px-2 py-2 text-center transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                          >
                            <span className="block text-xs font-semibold tabular-nums">
                              {dt.toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] opacity-75">
                              <MapPin className="h-2.5 w-2.5" />
                              {slot.branch.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

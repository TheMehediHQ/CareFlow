"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Radio } from "lucide-react";
import { FaqSection } from "@/components/faq-section";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";

interface Doctor {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  consultationFee: number;
}

interface HomeSnapshot {
  branchCount: number;
  doctors: Doctor[];
  waitingCount: number;
}

const DOCTOR_PHOTOS: Record<string, string> = {
  "dr.karim@careflow.demo": "/images/doctors/dr-karim.jpg",
  "dr.sadia@careflow.demo": "/images/doctors/dr-sadia.jpg",
  "dr.mehedi@careflow.demo": "/images/doctors/dr-mehedi.jpg",
  "dr.tania@careflow.demo": "/images/doctors/dr-tania.jpg",
};

const VALUE_PILLARS = [
  {
    number: "01",
    title: "Unified Patient ID",
    description: "One record across every branch — never register twice.",
  },
  {
    number: "02",
    title: "Zero Double-Booking",
    description: "Atomic PostgreSQL slot locks guarantee every appointment.",
  },
  {
    number: "03",
    title: "Live Queue & Reports",
    description: "Real-time serial tracking and doctor-approved lab results.",
  },
];

export default function HomePage() {
  const [snapshot, setSnapshot] = useState<HomeSnapshot | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<Array<{ id: string }>>("/api/branches", { token: null }),
      apiFetch<Doctor[]>("/api/doctors", { token: null }),
      apiFetch<{ waitingCount: number }>("/api/queue", { token: null }),
    ])
      .then(([branches, doctors, queue]) => {
        setSnapshot({
          branchCount: branches.length,
          doctors: doctors.slice(0, 4),
          waitingCount: queue.waitingCount,
        });
      })
      .catch(() => setSnapshot(null));
  }, []);

  return (
    <div className="space-y-20 pb-8">
      {/* Calm, Spacious Hero */}
      <section className="mx-auto max-w-3xl pt-8 pb-4 text-center sm:pt-14">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-accent px-3.5 py-1 text-xs font-medium text-accent-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {snapshot
            ? `${snapshot.branchCount} Centers · ${snapshot.doctors.length} Specialists · ${snapshot.waitingCount} Waiting Now`
            : "Multi-Branch Healthcare & Diagnostics"}
        </p>

        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl sm:leading-[1.08]">
          Healthcare that respects your <span className="text-primary">time.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Book confirmed appointments, track your queue serial live, and access doctor-approved lab
          reports across every CareFlow branch.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/doctors">
            <Button size="lg" className="gap-2 px-7 shadow-sm">
              Book Appointment
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/queue">
            <Button size="lg" variant="outline" className="gap-2 px-7">
              <Radio className="h-4 w-4 text-emerald-600" />
              Live Queue
            </Button>
          </Link>
        </div>
      </section>

      {/* Borderless 3-Pillar Value Strip */}
      <section className="grid gap-8 border-y border-border/70 py-10 sm:grid-cols-3">
        {VALUE_PILLARS.map((pillar) => (
          <div key={pillar.number} className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-primary tabular-nums">
              {pillar.number}
            </p>
            <h2 className="text-base font-semibold tracking-tight">{pillar.title}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{pillar.description}</p>
          </div>
        ))}
      </section>

      {/* Meet Our Specialists */}
      {snapshot && snapshot.doctors.length > 0 && (
        <section className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                Medical Team
              </p>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Meet our specialists
              </h2>
            </div>
            <Link
              href="/doctors"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              View all schedules
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {snapshot.doctors.map((doctor) => (
              <Link key={doctor.id} href="/doctors" className="group block space-y-3">
                <div className="aspect-square overflow-hidden rounded-2xl bg-muted">
                  {DOCTOR_PHOTOS[doctor.email] ? (
                    <img
                      src={DOCTOR_PHOTOS[doctor.email]}
                      alt={doctor.fullName}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-teal-900 text-2xl font-semibold text-white">
                      {doctor.fullName.slice(0, 2)}
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground transition-colors group-hover:text-primary">
                    {doctor.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {doctor.specialty} · ৳{doctor.consultationFee.toLocaleString("en-US")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Clean Borderless FAQ */}
      <FaqSection />
    </div>
  );
}

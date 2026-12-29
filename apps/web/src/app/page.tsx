"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  LayoutDashboard,
  MapPin,
  Phone,
  Radio,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { env } from "@/lib/env";

interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
}

interface LiveStats {
  branches: Branch[];
  doctorCount: number;
  testCount: number;
  queueTotal: number;
  queueWaiting: number;
  online: boolean;
}

const PORTALS = [
  {
    href: "/doctors",
    icon: Stethoscope,
    title: "Find & Book a Doctor",
    description:
      "Search specialists across branches and reserve a time slot with atomic double-booking protection.",
    cta: "Browse Specialists",
  },
  {
    href: "/queue",
    icon: Radio,
    title: "Live Queue Monitor",
    description:
      "Track the active serial number, patients ahead, and estimated wait time in real time via SSE.",
    cta: "Open Live Board",
  },
  {
    href: "/dashboard",
    icon: LayoutDashboard,
    title: "CareFlow Workspace",
    description:
      "Manage appointments, diagnostic lab approvals, billing invoices, notifications, and audit logs.",
    cta: "Launch Workspace",
  },
];

const SAFEGUARDS = [
  {
    icon: CalendarCheck,
    title: "Zero Double-Booking",
    description: "Atomic PostgreSQL slot locking + unique constraints prevent collisions.",
  },
  {
    icon: Radio,
    title: "Real-Time Queue (SSE)",
    description: "Instant updates to patients and staff with no manual page refreshes.",
  },
  {
    icon: FlaskConical,
    title: "Lab Approval Governance",
    description: "Strict 5-stage workflow requiring Doctor/Admin approval before publishing.",
  },
  {
    icon: ShieldCheck,
    title: "Audit & Optimistic Locking",
    description: "Version checks block overwrites; immutable logs track every mutation.",
  },
];

const FAQS = [
  {
    q: "Does one Patient ID work across all CareFlow branches?",
    a: "Yes. Every patient receives a single unified Patient ID (e.g., CF-P-10001). You never need to re-register when visiting Dhanmondi, Uttara, or Banani — your appointments, lab reports, and invoices stay synced automatically.",
  },
  {
    q: "Can two patients accidentally book the same doctor slot?",
    a: "No. CareFlow uses atomic PostgreSQL transactions combined with a unique database constraint on Appointment.slotId. If two people request the exact same slot simultaneously, only one succeeds (201) and the other immediately receives a clear conflict message (409).",
  },
  {
    q: "How do I monitor my queue serial without staying at the reception desk?",
    a: "Open the Live Queue Monitor (/queue). It streams real-time updates via Server-Sent Events (SSE), showing the currently serving serial number, how many patients are ahead of you, and your estimated wait time with zero manual refreshing.",
  },
  {
    q: "How are diagnostic lab reports approved and delivered?",
    a: "Every lab order moves through a strict 5-stage pipeline: ORDERED → SAMPLE_COLLECTED → PROCESSING → PENDING_APPROVAL → PUBLISHED. Only a Doctor or Administrator can approve and publish a report, which immediately sends you an in-app notification.",
  },
  {
    q: "What happens if a doctor cancels or changes their schedule?",
    a: "When an appointment is cancelled with a reason, the system atomically updates the status, optionally releases the slot, records the change in the immutable Audit Trail, and immediately notifies the affected patient.",
  },
];

export default function HomePage() {
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    Promise.all([
      apiFetch<Branch[]>("/api/branches", { token: null }),
      apiFetch<Array<{ id: string }>>("/api/doctors", { token: null }),
      apiFetch<Array<{ id: string }>>("/api/lab/tests", { token: null }),
      apiFetch<{ total: number; waitingCount: number }>("/api/queue", { token: null }),
    ])
      .then(([branches, doctors, tests, queue]) => {
        setStats({
          branches,
          doctorCount: doctors.length,
          testCount: tests.length,
          queueTotal: queue.total,
          queueWaiting: queue.waitingCount,
          online: true,
        });
      })
      .catch(() => {
        setStats({
          branches: [],
          doctorCount: 0,
          testCount: 0,
          queueTotal: 0,
          queueWaiting: 0,
          online: false,
        });
      });
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center space-y-6 p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info" className="gap-1.5 px-3 py-1">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stats?.online ? "animate-pulse bg-emerald-500" : "bg-sky-500"
                  }`}
                />
                {stats?.online ? "Live System Connected" : "CareFlow Platform"}
              </Badge>
              <Badge variant="outline" className="text-xs">
                PostgreSQL · Express · Next.js
              </Badge>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Modern healthcare operations across{" "}
                <span className="text-primary">every branch.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                A unified platform connecting patients, doctors, reception desks, diagnostics, and
                administration — built for concurrency safety, real-time queue transparency, and
                full accountability.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/doctors">
                <Button size="lg" className="gap-2 shadow-sm">
                  Book Appointment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/queue">
                <Button size="lg" variant="outline" className="gap-2">
                  <Radio className="h-4 w-4 text-emerald-600" />
                  Live Queue
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="secondary">
                  Demo Sign in
                </Button>
              </Link>
            </div>
          </div>

          {/* Live Metrics Panel */}
          <div className="flex flex-col justify-between bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-7 text-white sm:p-10 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between text-xs font-medium tracking-wider text-teal-200 uppercase">
                <span>Live Platform Snapshot</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  PostgreSQL
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs">
                  <p className="text-xs text-teal-100/70">Active Branches</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">
                    {stats ? stats.branches.length : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs">
                  <p className="text-xs text-teal-100/70">Specialists</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">
                    {stats ? stats.doctorCount : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs">
                  <p className="text-xs text-teal-100/70">Lab Catalog</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">
                    {stats ? stats.testCount : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-400/25 bg-teal-500/15 p-4 backdrop-blur-xs">
                  <p className="text-xs text-teal-100">Queue Today</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">
                    {stats ? stats.queueTotal : "—"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-teal-200/80">
                    {stats ? `${stats.queueWaiting} waiting now` : "Loading..."}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <span className="text-teal-100/70">Explore REST &amp; OpenAPI docs</span>
              <a
                href={`${env.NEXT_PUBLIC_API_URL}/api/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-teal-200 hover:text-white"
              >
                Swagger UI <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Portal Quick Links */}
      <section className="grid gap-4 md:grid-cols-3">
        {PORTALS.map((portal) => {
          const Icon = portal.icon;
          return (
            <Link key={portal.href} href={portal.href} className="group">
              <Card className="h-full shadow-xs transition-all group-hover:border-primary/40 group-hover:shadow-md">
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{portal.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {portal.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                    {portal.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* Live Branches Strip */}
      {stats && stats.branches.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Connected Centers</h2>
              <p className="text-sm text-muted-foreground">
                One unified patient record works seamlessly across all locations.
              </p>
            </div>
            <Link href="/doctors" className="text-sm font-medium text-primary hover:underline">
              View schedules →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.branches.map((branch) => (
              <Card key={branch.id} className="shadow-xs">
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <Building2 className="h-4 w-4 text-primary" />
                      {branch.name}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {branch.code}
                    </Badge>
                  </div>
                  <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {branch.address}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {branch.phone}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Architecture Safeguards */}
      <section className="rounded-2xl border border-border bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-base font-semibold tracking-tight">Built for Production Reliability</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SAFEGUARDS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-1.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Patient FAQ Accordion */}
      <section className="rounded-2xl border border-border bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5">
          <h2 className="text-base font-semibold tracking-tight">Frequently Asked Questions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Quick answers on multi-branch identity, live queue tracking, and report approval.
          </p>
        </div>
        <div className="divide-y divide-border/70">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  FlaskConical,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { env } from "@/lib/env";

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: "Double-Booking-Free Scheduling",
    description:
      "Atomic PostgreSQL transactions and unique slot constraints guarantee zero concurrent booking collisions.",
    metric: "1× 201 · 4× 409 verified",
  },
  {
    icon: Radio,
    title: "Real-Time Queue Tracking (SSE)",
    description:
      "Patients see their live serial number, patients ahead, and estimated wait time with zero manual refresh.",
    metric: "Server-Sent Events",
  },
  {
    icon: FlaskConical,
    title: "Diagnostic State Machine",
    description:
      "Strict sample-to-report workflow with segregation of duties — only doctors or admins can approve reports.",
    metric: "5-stage governance",
  },
  {
    icon: ShieldCheck,
    title: "Optimistic Locking & Audit Logs",
    description:
      "Version checks prevent silent overwrites while immutable audit logs track who changed what and why.",
    metric: "Full traceability",
  },
];

const PIPELINE = [
  { label: "Atomic Slot Claim", status: "Protected" },
  { label: "Live Queue Serial Assignment", status: "Real-time SSE" },
  { label: "Auto-Generated Invoice", status: "Transactional" },
  { label: "Doctor Report Approval", status: "RBAC Enforced" },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Badge variant="info" className="gap-1.5 px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            Multi-Branch Healthcare &amp; Diagnostic Platform
          </Badge>
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Reliable clinic operations, built for{" "}
              <span className="text-primary">real-world scale.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              One unified patient profile across branches with race-condition-free booking, live
              queue visibility, diagnostic report governance, atomic billing, and auditability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/doctors">
              <Button size="lg" className="gap-2 shadow-sm">
                Browse Doctors &amp; Book
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/queue">
              <Button size="lg" variant="outline" className="gap-2">
                <Radio className="h-4 w-4 text-emerald-600" />
                Live Queue Board
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="secondary">
                Demo Sign in
              </Button>
            </Link>
            <a href={`${env.NEXT_PUBLIC_API_URL}/api/docs`} target="_blank" rel="noreferrer">
              <Button size="lg" variant="ghost">
                Swagger Docs
              </Button>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-border bg-gradient-to-br from-teal-50/70 via-white to-slate-50 p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Core Safeguards
              </span>
              <Badge variant="success" className="text-[10px]">
                PostgreSQL + Prisma
              </Badge>
            </div>
            <div className="space-y-2.5">
              {PIPELINE.map((step) => (
                <div
                  key={step.label}
                  className="flex items-center justify-between rounded-lg border border-border/80 bg-white px-3.5 py-2.5 text-sm shadow-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    {step.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{step.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                </div>
                <Badge variant="outline" className="hidden shrink-0 text-[10px] sm:inline-flex">
                  {item.metric}
                </Badge>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">{item.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

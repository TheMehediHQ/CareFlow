import Link from "next/link";
import { CalendarCheck, FlaskConical, Radio, ShieldCheck } from "lucide-react";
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
  },
  {
    icon: Radio,
    title: "Real-Time Queue Tracking (SSE)",
    description:
      "Patients see their live serial number, patients ahead, and estimated wait time with zero manual refresh.",
  },
  {
    icon: FlaskConical,
    title: "Diagnostic State Machine",
    description:
      "Strict sample-to-report workflow with segregation of duties — only doctors or admins can approve reports.",
  },
  {
    icon: ShieldCheck,
    title: "Optimistic Locking & Audit Logs",
    description:
      "Version checks prevent silent overwrites while immutable audit logs track who changed what and why.",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-sm sm:px-10">
        <Badge variant="info" className="mb-4">
          Multi-Branch Healthcare &amp; Diagnostic Platform
        </Badge>
        <h1 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          CareFlow
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Reliable scheduling, live queue visibility, diagnostic report governance, atomic billing,
          and branch-wide operational analytics — built on one unified patient profile.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/doctors">
            <Button size="lg">Browse Doctors &amp; Book</Button>
          </Link>
          <Link href="/queue">
            <Button size="lg" variant="outline">
              Open Live Queue Board
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="secondary">
              Sign in (Demo Roles)
            </Button>
          </Link>
          <a href={`${env.NEXT_PUBLIC_API_URL}/api/docs`} target="_blank" rel="noreferrer">
            <Button size="lg" variant="ghost">
              API Docs (Swagger)
            </Button>
          </a>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{item.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

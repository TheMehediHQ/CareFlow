"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    category: "Identity",
    q: "Does one Patient ID work across all CareFlow branches?",
    a: "Yes. Every patient receives a single unified Patient ID (e.g., CF-P-10001). You never need to re-register when visiting Dhanmondi, Uttara, or Banani — your appointments, diagnostic reports, and invoices stay synchronized automatically.",
  },
  {
    category: "Scheduling",
    q: "Can two patients accidentally book the same doctor slot?",
    a: "No. CareFlow uses atomic PostgreSQL transactions with a conditional UPDATE and a unique database constraint on Appointment.slotId. When multiple requests target the same slot simultaneously, only one succeeds (201) and all others receive a clear conflict response (409).",
  },
  {
    category: "Live Queue",
    q: "How do I track my queue serial without waiting at reception?",
    a: "Open the Live Queue Monitor (/queue). It streams updates over Server-Sent Events (SSE), displaying the active consultation serial, patients ahead of you, and your estimated wait time with zero manual refreshing.",
  },
  {
    category: "Diagnostics",
    q: "Who is authorized to approve and publish lab reports?",
    a: "Diagnostic orders progress strictly through ORDERED → SAMPLE_COLLECTED → PROCESSING → PENDING_APPROVAL → PUBLISHED. Lab technicians process samples, while only a Doctor or Administrator can approve and publish the final report — triggering an automatic patient notification.",
  },
  {
    category: "Reliability",
    q: "What happens if a doctor cancels or two staff edit the same record?",
    a: "Doctor cancellations atomically update the appointment, optionally release the slot, log the reason in the immutable Audit Trail, and alert the patient. Concurrent edits are protected by optimistic locking (version checks) returning 409 VERSION_CONFLICT instead of silently overwriting data.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="grid gap-10 py-6 lg:grid-cols-12">
      {/* Left Intro Column */}
      <div className="space-y-4 lg:col-span-4">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Support &amp; Safeguards
        </p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Frequently asked questions
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Clear answers on how CareFlow handles multi-branch identity, concurrency safety, real-time
          queue visibility, and diagnostic report approval.
        </p>
        <div className="pt-1">
          <Link href="/doctors">
            <Button variant="outline" size="sm" className="gap-1.5">
              Browse Doctors
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Right Borderless Accordion */}
      <div className="divide-y divide-border/70 lg:col-span-8">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="py-5 first:pt-0 last:pb-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="group flex w-full items-start justify-between gap-4 text-left"
              >
                <div className="space-y-1">
                  <span className="inline-block text-[10px] font-semibold tracking-wider text-primary uppercase">
                    {item.category}
                  </span>
                  <p className="text-[15px] font-semibold text-foreground transition-colors group-hover:text-primary">
                    {item.q}
                  </p>
                </div>
                <span
                  className={cn(
                    "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                    isOpen
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground group-hover:bg-muted",
                  )}
                >
                  {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>

              {isOpen && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

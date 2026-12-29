import Link from "next/link";
import { Activity, MapPin, Phone } from "lucide-react";

const CENTERS = [
  { code: "DHN", name: "Dhanmondi Center", phone: "+880-2-5550101" },
  { code: "UTR", name: "Uttara Diagnostics", phone: "+880-2-5550102" },
  { code: "BNI", name: "Banani Specialist Hub", phone: "+880-2-5550103" },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Activity className="h-4.5 w-4.5" />
              </span>
              <div className="leading-tight">
                <span className="block text-base font-semibold tracking-tight">CareFlow</span>
                <span className="block text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Health Platform
                </span>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Accessible, coordinated healthcare and diagnostic services across every CareFlow
              center — with live queue visibility and timely medical reporting.
            </p>
          </div>

          {/* Platform Links */}
          <div className="space-y-3 lg:col-span-3">
            <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Services
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/doctors" className="transition-colors hover:text-primary">
                  Find &amp; Book a Doctor
                </Link>
              </li>
              <li>
                <Link href="/queue" className="transition-colors hover:text-primary">
                  Live Queue Monitor
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-primary">
                  Patient &amp; Staff Portal
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-primary">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>

          {/* Diagnostic Centers */}
          <div className="space-y-3 lg:col-span-4">
            <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Our Centers
            </p>
            <ul className="space-y-3 text-xs text-muted-foreground">
              {CENTERS.map((c) => (
                <li key={c.code} className="space-y-0.5">
                  <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {c.name}
                  </p>
                  <p className="flex items-center gap-1.5 pl-5 tabular-nums">
                    <Phone className="h-3 w-3" />
                    {c.phone}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} CareFlow Health Platform. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Patient Care Support</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

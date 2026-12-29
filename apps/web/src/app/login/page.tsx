"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    desc: "Analytics, audit log & full access",
    email: "admin@careflow.demo",
    role: "ADMIN",
  },
  {
    label: "Receptionist",
    desc: "Queue desk, bookings & billing",
    email: "reception@careflow.demo",
    role: "RECEPTIONIST",
  },
  {
    label: "Dr. Tariq Karim",
    desc: "Cardiology queue & lab approvals",
    email: "dr.karim@careflow.demo",
    role: "DOCTOR",
  },
  {
    label: "Lab Technician",
    desc: "Sample collection & processing",
    email: "lab@careflow.demo",
    role: "LAB_TECH",
  },
  {
    label: "Amina Rahman",
    desc: "Unified patient portal & reports",
    email: "patient@careflow.demo",
    role: "PATIENT",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("patient@careflow.demo");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ fullName, email, phone, password });
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-12">
      <Card className="shadow-sm md:col-span-7">
        <CardHeader className="space-y-4">
          <div className="inline-flex w-fit rounded-lg border border-border bg-muted p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                mode === "login"
                  ? "bg-white text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                mode === "register"
                  ? "bg-white text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Register Patient
            </button>
          </div>
          <div>
            <CardTitle className="text-2xl">
              {mode === "login" ? "Welcome back" : "Create Unified Patient ID"}
            </CardTitle>
            <CardDescription className="mt-1">
              {mode === "login"
                ? "Sign in to access appointments, live queue, diagnostic reports, billing, or analytics."
                : "One patient profile works seamlessly across every CareFlow branch."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Full Name</label>
                  <Input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Tanvir Hossain"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Phone Number</label>
                  <Input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+8801711000000"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@careflow.demo"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Password</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full shadow-sm" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create Account"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="shadow-sm md:col-span-5">
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Quick Demo Accounts</CardTitle>
          </div>
          <CardDescription>
            Click any role to autofill. Shared password:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">
              Password123!
            </code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              onClick={() => {
                setMode("login");
                setEmail(acct.email);
                setPassword("Password123!");
                setError(null);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-left transition-all hover:border-primary/40 hover:bg-accent/50"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{acct.label}</p>
                <p className="truncate text-xs text-muted-foreground">{acct.desc}</p>
              </div>
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {acct.role}
              </Badge>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

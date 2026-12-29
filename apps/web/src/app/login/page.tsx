"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@careflow.demo", role: "ADMIN" },
  { label: "Receptionist", email: "reception@careflow.demo", role: "RECEPTIONIST" },
  { label: "Dr. Karim", email: "dr.karim@careflow.demo", role: "DOCTOR" },
  { label: "Lab Tech", email: "lab@careflow.demo", role: "LAB_TECH" },
  { label: "Patient", email: "patient@careflow.demo", role: "PATIENT" },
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
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-5">
      <Card className="md:col-span-3">
        <CardHeader>
          <div className="flex gap-2 pb-2">
            <Button
              type="button"
              variant={mode === "login" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
            >
              Sign in
            </Button>
            <Button
              type="button"
              variant={mode === "register" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
            >
              Register Patient
            </Button>
          </div>
          <CardTitle>
            {mode === "login" ? "Sign in to CareFlow" : "Create Unified Patient ID"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Access appointments, live queue, diagnostic reports, billing, or admin analytics."
              : "One patient profile works seamlessly across every CareFlow branch."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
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
              </>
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
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create Account"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Demo Accounts</CardTitle>
          <CardDescription>
            Click any role to autofill credentials (password: <code>Password123!</code>).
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
              className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2.5 text-left transition-colors hover:bg-accent"
            >
              <div>
                <p className="text-sm font-medium">{acct.label}</p>
                <p className="text-xs text-muted-foreground">{acct.email}</p>
              </div>
              <Badge variant="outline">{acct.role}</Badge>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

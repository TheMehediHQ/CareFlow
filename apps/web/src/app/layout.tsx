import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth-provider";
import { Navbar } from "@/components/navbar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CareFlow — Healthcare & Diagnostic Platform",
  description:
    "Multi-branch healthcare management platform with race-condition-free booking, live SSE queue tracking, lab report workflow, billing, and audit logging.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-gradient-to-b from-slate-50/80 via-background to-background font-sans text-foreground">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">{children}</main>
          <footer className="mt-16 border-t border-border/70 py-6 text-center text-xs text-muted-foreground">
            CareFlow Platform · Multi-Branch Healthcare &amp; Diagnostic Center Demo (Fictional Data
            Only)
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}

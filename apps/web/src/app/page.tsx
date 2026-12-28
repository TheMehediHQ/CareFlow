import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
          Monorepo Ready
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">CareFlow</h1>
        <p className="text-muted-foreground">
          Production-ready foundation for the CareFlow healthcare management platform.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <a href={`${env.NEXT_PUBLIC_API_URL}/api/health`} target="_blank" rel="noreferrer">
          <Button>Check API Health</Button>
        </a>
        <Button variant="outline" disabled>
          API: {env.NEXT_PUBLIC_API_URL}
        </Button>
      </div>
    </main>
  );
}

# CareFlow

Production-ready TypeScript monorepo for the **CareFlow** multi-branch healthcare & diagnostic center platform.

## Live Demo

- **Web App:** https://careflow.mehedi.cyou
- **API Base URL:** https://api-production-6f59291e.up.railway.app
- **Swagger UI (API Docs):** https://api-production-6f59291e.up.railway.app/api/docs
- **Health Check:** https://api-production-6f59291e.up.railway.app/api/health
- **Demo Accounts:** See [DEMO_CREDENTIALS.md](./DEMO_CREDENTIALS.md) (all seeded accounts use `Password123!`)

## Highlights

- **Double-Booking-Free Scheduling:** Atomic PostgreSQL conditional slot claim + `@unique` `slotId` constraint inside a single transaction (verified by 5-way concurrent test).
- **Real-Time Queue Monitor (SSE):** Server-Sent Events (`/api/queue/stream`) push live serial numbers, patients ahead, and ETA with zero polling.
- **Diagnostic Lab State Machine:** Strict `ORDERED → SAMPLE_COLLECTED → PROCESSING → PENDING_APPROVAL → PUBLISHED` workflow with segregation of duties (`DOCTOR`/`ADMIN` approval required).
- **Atomic Billing & Payments:** Server-side balances supporting partial payments, full settlement, refunds, and overpayment guards.
- **Unified Multi-Branch Identity:** Single `Patient` profile shared across branches (`DHN`, `UTR`, `BNI`).
- **Optimistic Locking & Auditability:** `version` checks prevent silent overwrites (`409 VERSION_CONFLICT`), and immutable `AuditLog` entries record sensitive actions.
- **OpenAPI / Swagger UI:** Interactive API docs served at `GET /api/docs` (spec at `GET /api/docs.json`).

## Tech Stack

- **Monorepo:** Turborepo + Bun workspaces
- **Frontend:** Next.js 15 (App Router) + Tailwind CSS v4 + shadcn/ui + Inter font
- **Backend:** Node.js + Express.js + TypeScript
- **Database:** PostgreSQL + Prisma ORM v6
- **Validation:** Zod (shared schemas in `packages/shared`)
- **Testing & Tooling:** Vitest, Supertest, ESLint (flat config), Prettier, strict TypeScript

## Documentation

| Document                                     | Description                                                  |
| -------------------------------------------- | ------------------------------------------------------------ |
| [PRODUCT.md](./PRODUCT.md)                   | Business scenario, challenges, and submission checklist      |
| [DEMO_CREDENTIALS.md](./DEMO_CREDENTIALS.md) | Fictional demo login accounts for every role                 |
| [docs/ERD.md](./docs/ERD.md)                 | Mermaid Entity Relationship Diagram of the PostgreSQL schema |
| [SUBMISSION.md](./SUBMISSION.md)             | Full writeup ready to copy into Google Docs                  |
| `/api/docs`                                  | Live Swagger UI API documentation                            |

## Project Structure

```text
CareFlow/
├── apps/
│   ├── web/              # Next.js frontend (/, /login, /doctors, /queue, /dashboard)
│   └── api/              # Express.js backend (modular routes/controllers/services/middlewares/lib)
│       └── prisma/       # PostgreSQL schema & idempotent rich seed script
├── packages/
│   ├── shared/           # Shared Zod schemas and TypeScript types
│   └── config/           # Shared TypeScript and ESLint flat configs
├── docs/ERD.md           # Database Entity Relationship Diagram
├── DEMO_CREDENTIALS.md   # Demo accounts for evaluation
├── PRODUCT.md            # Product brief & requirements
└── SUBMISSION.md         # Submission explanation document
```

## Getting Started

1. **Install dependencies:**

   ```bash
   bun install
   ```

2. **Configure environment variables:**

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

   Update `DATABASE_URL` in `apps/api/.env` with your PostgreSQL connection string.

3. **Push schema & seed realistic fictional data:**

   ```bash
   bun --filter @careflow/api db:generate
   bun --filter @careflow/api db:push
   bun --filter @careflow/api db:seed
   ```

4. **Run the development servers:**

   ```bash
   bun run dev
   ```

   - Web app: `http://localhost:3000`
   - API server: `http://localhost:4000`
   - Swagger UI: `http://localhost:4000/api/docs`
   - Health check: `GET http://localhost:4000/api/health`

## Verification & Scripts

| Command                | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| `bun run dev`          | Start web, API, and shared package in watch mode      |
| `bun run build`        | Production build across all workspaces via Turborepo  |
| `bun run typecheck`    | Strict TypeScript check (`tsc --noEmit`)              |
| `bun run lint`         | ESLint across all workspaces                          |
| `bun run test`         | Run unit & live PostgreSQL integration tests (Vitest) |
| `bun run format`       | Format codebase with Prettier                         |
| `bun run format:check` | Verify Prettier formatting                            |
| `bun run clean`        | Remove build outputs and `node_modules`               |

> **Note:** All patient records, medical data, and diagnostic reports in this repository are **100% fictional**.

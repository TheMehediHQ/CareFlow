# CareFlow

Production-ready TypeScript monorepo foundation for the **CareFlow** healthcare management platform.

## Tech Stack

- **Monorepo:** Turborepo + Bun workspaces
- **Frontend:** Next.js (App Router) + Tailwind CSS v4 + shadcn/ui
- **Backend:** Node.js + Express.js + TypeScript
- **Database:** PostgreSQL + Prisma ORM
- **Validation:** Zod (shared schemas and types)
- **Tooling:** Strict TypeScript, ESLint (flat config), Prettier, Vitest

## Project Structure

```text
CareFlow/
├── apps/
│   ├── web/              # Next.js frontend (App Router, Tailwind CSS, shadcn/ui)
│   └── api/              # Express.js backend (modular architecture + Prisma)
│       ├── prisma/       # Prisma schema (PostgreSQL)
│       └── src/
│           ├── routes/
│           ├── controllers/
│           ├── services/
│           ├── middlewares/
│           └── lib/
├── packages/
│   ├── shared/           # Shared Zod schemas and TypeScript types
│   └── config/           # Shared TypeScript and ESLint configurations
├── package.json          # Root workspaces and Turborepo scripts
├── turbo.json            # Turborepo task pipeline
├── bun.lock              # Bun lockfile
├── .prettierrc.json      # Shared Prettier configuration
├── .gitignore
└── README.md
```

## Prerequisites

- [Bun](https://bun.sh) `>= 1.2`
- Node.js `>= 20` (for running Next.js and Express production builds)
- PostgreSQL `>= 14` (required when running database migrations or queries)

## Getting Started

1. **Install dependencies:**

   ```bash
   bun install
   ```

2. **Configure environment variables:**

   Copy the example files and update them with your local values:

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

   - `apps/api/.env`: `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `DATABASE_URL`
   - `apps/web/.env.local`: `NEXT_PUBLIC_API_URL`

   Never commit `.env` or `.env.local` files containing secrets.

3. **Generate the Prisma client:**

   ```bash
   bun --filter @careflow/api db:generate
   ```

   When you add models to `apps/api/prisma/schema.prisma` and have PostgreSQL running:

   ```bash
   bun --filter @careflow/api db:migrate
   ```

4. **Run the development servers:**

   ```bash
   bun run dev
   ```

   - Web app: `http://localhost:3000`
   - API server: `http://localhost:4000`
   - Health check: `GET http://localhost:4000/api/health`

## Available Scripts

Run these from the repository root:

| Command                | Description                                               |
| ---------------------- | --------------------------------------------------------- |
| `bun run dev`          | Start all apps and packages in development/watch mode     |
| `bun run build`        | Build packages and apps in dependency order via Turborepo |
| `bun run lint`         | Run ESLint across all workspaces                          |
| `bun run typecheck`    | Run strict TypeScript typechecking (`tsc --noEmit`)       |
| `bun run test`         | Run unit and integration tests with Vitest                |
| `bun run format`       | Format files with Prettier                                |
| `bun run format:check` | Check formatting with Prettier                            |
| `bun run clean`        | Remove build artifacts and `node_modules`                 |

## Adding shadcn/ui Components

From `apps/web`:

```bash
cd apps/web
bunx shadcn@latest add card dialog input
```

## API Architecture

The Express API uses a layered modular structure:

- `routes/` — HTTP route definitions and middleware composition
- `controllers/` — Request/response handling (no business logic)
- `services/` — Application and domain logic
- `middlewares/` — Centralized error handling, 404 handler, and Zod request validation
- `lib/` — Environment validation, Prisma client singleton, and `AppError`

## Demo Credentials

After running `bun --filter @careflow/api db:seed`, see [DEMO_CREDENTIALS.md](./DEMO_CREDENTIALS.md) for fictional demo login accounts across all roles.

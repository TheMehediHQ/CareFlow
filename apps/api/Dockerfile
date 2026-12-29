FROM node:22-bookworm-slim

# Required by Prisma Query Engine on Debian slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Install Bun for workspace installation
RUN npm install -g bun@1.3.14

WORKDIR /app

# Copy workspace manifests first for efficient Docker layer caching
COPY package.json bun.lock turbo.json ./
COPY packages/config/package.json ./packages/config/
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

# Install workspace dependencies
RUN bun install --frozen-lockfile

# Copy shared configs, shared schemas, and API source + Prisma schema
COPY packages/config ./packages/config
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Build @careflow/shared, generate Prisma client, and build @careflow/api
RUN bun --filter @careflow/shared build \
  && bun --filter @careflow/api db:generate \
  && bun --filter @careflow/api build

ENV NODE_ENV=production
EXPOSE 4000

# Sync schema, seed idempotently (safe on every boot), and launch API server
CMD ["sh", "-c", "bun --filter @careflow/api db:push -- --skip-generate --accept-data-loss && bun --filter @careflow/api db:seed && exec node apps/api/dist/index.js"]

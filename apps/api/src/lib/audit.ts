import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
  ipAddress?: string;
}

/**
 * Records an immutable audit trail entry for sensitive mutations.
 * Accepts an optional Prisma transaction client so audit entries commit atomically with the change.
 */
export const logAudit = async (input: AuditLogInput, db: DbClient = prisma): Promise<void> => {
  await db.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before !== undefined ? (input.before as Prisma.InputJsonValue) : undefined,
      after: input.after !== undefined ? (input.after as Prisma.InputJsonValue) : undefined,
      reason: input.reason,
      ipAddress: input.ipAddress,
    },
  });
};

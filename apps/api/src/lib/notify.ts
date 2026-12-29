import type { NotificationChannel, Prisma } from "@prisma/client";
import type { DbClient } from "./audit";
import { prisma } from "./prisma";

export interface SendNotificationInput {
  userId: string;
  title: string;
  message: string;
  channel?: NotificationChannel;
  metadata?: Record<string, unknown>;
}

/**
 * Simulated notification dispatcher (IN_APP, EMAIL_SIMULATED, SMS_SIMULATED).
 * Persists notifications in PostgreSQL so patients and staff receive immediate, auditable updates
 * without requiring paid third-party SMS/email providers.
 */
export const sendNotification = async (
  input: SendNotificationInput,
  db: DbClient = prisma,
): Promise<void> => {
  await db.notification.create({
    data: {
      userId: input.userId,
      channel: input.channel ?? "IN_APP",
      title: input.title,
      message: input.message,
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : undefined,
    },
  });
};

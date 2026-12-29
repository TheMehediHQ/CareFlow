import crypto from "node:crypto";

export const generateCode = (prefix: string): string => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
};

export const toDateOnly = (date: Date): Date => {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
};

export const formatDateOnly = (date: Date): string => {
  return date.toISOString().slice(0, 10);
};

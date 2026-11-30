import { z } from "zod";
import { db } from "./db";

export const eventSchema = z.object({
  type: z.enum(["ERROR", "DELIVERY_FAILURE", "WEBHOOK", "INFO"]),
  source: z.string().trim().min(1).max(100), // e.g. "n8n:admin-bot", "app:admin-alert"
  detail: z.string().max(5000),
});

const MAX_DETAIL = 2000;

// Never put secrets or patient details in `detail`: this feeds the owner dashboard (F11).
export async function logSystemEvent(raw: unknown) {
  const parsed = eventSchema.parse(raw);
  return db.systemEvent.create({ data: { ...parsed, detail: parsed.detail.slice(0, MAX_DETAIL) } });
}

// For code paths that must never fail because logging failed
export async function safeLogSystemEvent(raw: unknown): Promise<void> {
  try {
    await logSystemEvent(raw);
  } catch (e) {
    console.error("could not log system event", e);
  }
}

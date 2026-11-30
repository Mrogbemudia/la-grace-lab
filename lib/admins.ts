import { z } from "zod";
import { db } from "./db";
import { normalizeNigerianPhone } from "./phone";

const idField = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .pipe(z.string().regex(/^\d{1,20}$/, "invalid id"));

export const registerAdminSchema = z.object({
  fromId: idField, // the Telegram user who pressed Start (message.from.id)
  contactUserId: idField, // the owner of the shared contact (message.contact.user_id)
  phone: z.string().min(5).max(30), // message.contact.phone_number
  name: z.string().trim().max(100).optional(),
});

export type RegisterAdminResult =
  | { ok: true; alreadyAdmin: boolean }
  | {
      ok: false;
      reason:
        | "invalid"
        | "not-configured"
        | "contact-not-own"
        | "phone-mismatch";
    };

// The expected phone comes ONLY from the FIRST_ADMIN_PHONE environment variable (never hardcoded).
export async function registerFirstAdmin(
  input: unknown,
  expectedPhone?: string,
) {
  const configuredPhone =
    arguments.length >= 2 ? expectedPhone : process.env.FIRST_ADMIN_PHONE;

  if (!configuredPhone || !configuredPhone.trim()) {
    return { ok: false, reason: "not-configured" } as const;
  }
  const parsed = registerAdminSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const expected = configuredPhone
    ? normalizeNigerianPhone(configuredPhone)
    : null;
  if (!expected) return { ok: false, reason: "not-configured" };

  const { fromId, contactUserId, phone, name } = parsed.data;
  if (fromId !== contactUserId) return { ok: false, reason: "contact-not-own" };
  if (normalizeNigerianPhone(phone) !== expected)
    return { ok: false, reason: "phone-mismatch" };

  const existing = await db.admin.findUnique({ where: { telegramId: fromId } });
  if (existing) {
    if (name && name !== existing.name)
      await db.admin.update({ where: { id: existing.id }, data: { name } });
    return { ok: true, alreadyAdmin: true };
  }
  await db.admin.create({
    data: {
      telegramId: fromId,
      name: name ?? null,
      phone: expected,
      addedBy: "first-admin",
    },
  });
  return { ok: true, alreadyAdmin: false };
}

export async function isApprovedAdmin(
  telegramId: string | number,
): Promise<boolean> {
  const id = String(telegramId).trim();
  if (!/^\d{1,20}$/.test(id)) return false;
  return (
    (await db.admin.findUnique({
      where: { telegramId: id },
      select: { id: true },
    })) !== null
  );
}

export async function listAdmins() {
  return db.admin.findMany({
    select: { telegramId: true, name: true },
    orderBy: { createdAt: "asc" },
  });
}

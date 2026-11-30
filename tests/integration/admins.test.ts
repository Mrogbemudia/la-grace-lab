import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { registerFirstAdmin, isApprovedAdmin, listAdmins } from "@/lib/admins";

// Needs .env.test (TEST database). Test admins use Telegram ids starting 99000.
const OWNER_PHONE = "07000003333"; // a fake number, only for these tests
const body = { fromId: "990001", contactUserId: "990001", phone: "2347000003333", name: "Test Admin" };

beforeEach(async () => {
  await db.admin.deleteMany({ where: { telegramId: { startsWith: "99000" } } });
});
afterAll(async () => {
  await db.admin.deleteMany({ where: { telegramId: { startsWith: "99000" } } });
  await db.$disconnect();
});

describe("F06 criterion 1: first admin registration", () => {
  it("stores the Telegram account when the shared contact is their own and the number matches", async () => {
    const r = await registerFirstAdmin(body, OWNER_PHONE);
    expect(r).toEqual({ ok: true, alreadyAdmin: false });
    expect(await isApprovedAdmin("990001")).toBe(true);
    expect((await db.admin.findUnique({ where: { telegramId: "990001" } }))?.addedBy).toBe("first-admin");
  });

  it("accepts numbers written 0..., +234... or 234... and ids sent as numbers", async () => {
    const r = await registerFirstAdmin({ ...body, fromId: 990001, contactUserId: 990001, phone: "+2347000003333" }, "07000003333");
    expect(r.ok).toBe(true);
  });

  it("is safe to repeat (no duplicate admin)", async () => {
    await registerFirstAdmin(body, OWNER_PHONE);
    expect(await registerFirstAdmin(body, OWNER_PHONE)).toEqual({ ok: true, alreadyAdmin: true });
    expect(await db.admin.count({ where: { telegramId: "990001" } })).toBe(1);
  });

  it("refuses a different phone number and stores nothing", async () => {
    const r = await registerFirstAdmin({ ...body, phone: "2347000004444" }, OWNER_PHONE);
    expect(r).toEqual({ ok: false, reason: "phone-mismatch" });
    expect(await isApprovedAdmin("990001")).toBe(false);
  });

  it("refuses a contact that belongs to someone else", async () => {
    const r = await registerFirstAdmin({ ...body, contactUserId: "990002" }, OWNER_PHONE);
    expect(r).toEqual({ ok: false, reason: "contact-not-own" });
    expect(await isApprovedAdmin("990001")).toBe(false);
  });

  it("refuses everything when FIRST_ADMIN_PHONE is not set (never hardcoded)", async () => {
    expect(await registerFirstAdmin(body, undefined)).toEqual({ ok: false, reason: "not-configured" });
    expect(await registerFirstAdmin(body, "")).toEqual({ ok: false, reason: "not-configured" });
    expect(await isApprovedAdmin("990001")).toBe(false);
  });

  it("refuses malformed input", async () => {
    expect(await registerFirstAdmin({ fromId: "abc" }, OWNER_PHONE)).toEqual({ ok: false, reason: "invalid" });
    expect(await registerFirstAdmin(null, OWNER_PHONE)).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("F06 criterion 2: strangers are not admins", () => {
  it("returns false for unknown or malformed ids", async () => {
    expect(await isApprovedAdmin("990999")).toBe(false);
    expect(await isApprovedAdmin("not-a-number")).toBe(false);
    expect(await isApprovedAdmin("")).toBe(false);
  });
  it("lists approved admins", async () => {
    await registerFirstAdmin(body, OWNER_PHONE);
    const list = await listAdmins();
    expect(list.map((a) => a.telegramId)).toContain("990001");
  });
});

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { logSystemEvent } from "@/lib/events";
import { sendAdminAlert } from "@/lib/admin-alert";

// Needs .env.test (TEST database). This file empties the Admin table of the TEST database.
const SECRET = "a-very-long-test-secret-0123456789";
const URL_ = "https://n8n.example.test/webhook/admin-alert";

const lastAlertEvent = () => db.systemEvent.findFirst({ where: { source: "app:admin-alert" }, orderBy: { createdAt: "desc" } });

beforeEach(async () => {
  await db.admin.deleteMany({});
  await db.systemEvent.deleteMany({ where: { OR: [{ source: "app:admin-alert" }, { source: { startsWith: "test:" } }] } });
});
afterAll(async () => {
  await db.admin.deleteMany({});
  await db.systemEvent.deleteMany({ where: { OR: [{ source: "app:admin-alert" }, { source: { startsWith: "test:" } }] } });
  await db.$disconnect();
});

describe("logSystemEvent", () => {
  it("stores an event and cuts very long details", async () => {
    const e = await logSystemEvent({ type: "ERROR", source: "test:events", detail: "x".repeat(5000) });
    expect(e.detail.length).toBe(2000);
  });
  it("rejects an unknown type", async () => {
    await expect(logSystemEvent({ type: "NOPE", source: "test:events", detail: "x" })).rejects.toThrow();
  });
});

describe("F06 criterion 3: sendAdminAlert", () => {
  it("posts the text and every admin id to n8n with the secret", async () => {
    await db.admin.createMany({ data: [{ telegramId: "990011" }, { telegramId: "990012" }] });
    const fetchImpl = vi.fn(async () => new Response("ok", { status: 200 }));
    const r = await sendAdminAlert("New booking LG-1", { url: URL_, secret: SECRET, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: true });
    const [calledUrl, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe(URL_);
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${SECRET}`);
    const sent = JSON.parse(init.body as string);
    expect(sent.text).toBe("New booking LG-1");
    expect(sent.adminTelegramIds.sort()).toEqual(["990011", "990012"]);
  });

  it("does not throw when n8n is down, and logs a delivery failure", async () => {
    await db.admin.create({ data: { telegramId: "990011" } });
    const fetchImpl = vi.fn(async () => {
      throw new Error("connection refused");
    });
    const r = await sendAdminAlert("hello", { url: URL_, secret: SECRET, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: "delivery-failed" });
    expect((await lastAlertEvent())?.type).toBe("DELIVERY_FAILURE");
  });

  it("logs a delivery failure when n8n answers with an error status", async () => {
    await db.admin.create({ data: { telegramId: "990011" } });
    const fetchImpl = vi.fn(async () => new Response("no", { status: 500 }));
    const r = await sendAdminAlert("hello", { url: URL_, secret: SECRET, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: "delivery-failed" });
    expect((await lastAlertEvent())?.detail).toContain("500");
  });

  it("reports no-admins (and logs an error) when nobody is approved yet", async () => {
    const fetchImpl = vi.fn();
    const r = await sendAdminAlert("hello", { url: URL_, secret: SECRET, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: "no-admins" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect((await lastAlertEvent())?.type).toBe("ERROR");
  });

  it("reports not-configured when the webhook URL or secret is missing", async () => {
    const r = await sendAdminAlert("hello", { url: "", secret: SECRET });
    expect(r).toEqual({ ok: false, reason: "not-configured" });
  });
});

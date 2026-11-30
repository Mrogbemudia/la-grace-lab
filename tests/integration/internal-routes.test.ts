import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { GET as checkGET } from "@/app/api/internal/admins/check/route";
import { GET as listGET } from "@/app/api/internal/admins/route";
import { POST as registerPOST } from "@/app/api/internal/admins/register/route";
import { GET as helpGET } from "@/app/api/internal/admin-help/route";
import { POST as eventsPOST } from "@/app/api/internal/events/route";

// Needs .env.test (TEST database). Calls the route handlers directly with real Request objects.
const SECRET = "a-very-long-test-secret-0123456789";
const auth = { authorization: `Bearer ${SECRET}` };
const req = (path: string, init: RequestInit = {}) => new Request(`http://localhost${path}`, init);
const post = (path: string, body: unknown, headers: Record<string, string> = auth) =>
  req(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

let savedSecret: string | undefined;
let savedPhone: string | undefined;

beforeAll(() => {
  savedSecret = process.env.INTERNAL_API_SECRET;
  savedPhone = process.env.FIRST_ADMIN_PHONE;
  process.env.INTERNAL_API_SECRET = SECRET;
  process.env.FIRST_ADMIN_PHONE = "07000003333";
});
beforeEach(async () => {
  await db.admin.deleteMany({ where: { telegramId: { startsWith: "99002" } } });
});
afterAll(async () => {
  // assigning undefined to process.env would store the text "undefined", so delete instead
  if (savedSecret === undefined) delete process.env.INTERNAL_API_SECRET;
  else process.env.INTERNAL_API_SECRET = savedSecret;
  if (savedPhone === undefined) delete process.env.FIRST_ADMIN_PHONE;
  else process.env.FIRST_ADMIN_PHONE = savedPhone;
  await db.admin.deleteMany({ where: { telegramId: { startsWith: "99002" } } });
  await db.systemEvent.deleteMany({ where: { source: { startsWith: "test:" } } });
  await db.$disconnect();
});

describe("F06 criterion 6: internal endpoints need the secret", () => {
  it("answers 401 without the secret or with a wrong one", async () => {
    expect((await checkGET(req("/api/internal/admins/check?telegramId=1"))).status).toBe(401);
    expect((await listGET(req("/api/internal/admins", { headers: { authorization: "Bearer wrong-wrong-wrong-wrong" } }))).status).toBe(401);
    expect((await registerPOST(post("/api/internal/admins/register", {}, {}))).status).toBe(401);
    expect((await helpGET(req("/api/internal/admin-help"))).status).toBe(401);
    expect((await eventsPOST(post("/api/internal/events", {}, {}))).status).toBe(401);
  });
});

describe("F06 criteria 1 and 2 through the endpoints", () => {
  const registerBody = { fromId: "990021", contactUserId: "990021", phone: "2347000003333", name: "Route Admin" };

  it("registers the first admin, then the check endpoint approves them and refuses strangers", async () => {
    const reg = await registerPOST(post("/api/internal/admins/register", registerBody));
    expect(reg.status).toBe(200);
    expect(await reg.json()).toEqual({ ok: true, alreadyAdmin: false });

    const yes = await checkGET(req("/api/internal/admins/check?telegramId=990021", { headers: auth }));
    expect(await yes.json()).toEqual({ approved: true });
    const no = await checkGET(req("/api/internal/admins/check?telegramId=990022", { headers: auth }));
    expect(await no.json()).toEqual({ approved: false });
  });

  it("answers 403 for a wrong phone or someone else's contact, and stores nothing", async () => {
    const wrongPhone = await registerPOST(post("/api/internal/admins/register", { ...registerBody, phone: "2347000004444" }));
    expect(wrongPhone.status).toBe(403);
    const notOwn = await registerPOST(post("/api/internal/admins/register", { ...registerBody, contactUserId: "990099" }));
    expect(notOwn.status).toBe(403);
    expect(await db.admin.count({ where: { telegramId: "990021" } })).toBe(0);
  });

  it("answers 400 for a missing telegramId or broken JSON", async () => {
    expect((await checkGET(req("/api/internal/admins/check", { headers: auth }))).status).toBe(400);
    const bad = await registerPOST(req("/api/internal/admins/register", { method: "POST", headers: auth, body: "{not json" }));
    expect(bad.status).toBe(400);
  });
});

describe("F06 criteria 4 and 5 through the endpoints", () => {
  it("5. admin-help returns the command list", async () => {
    const res = await helpGET(req("/api/internal/admin-help", { headers: auth }));
    const { text } = await res.json();
    expect(text).toContain("/help");
    expect(text).toContain("/start");
  });

  it("4. the events endpoint logs an error reported by n8n", async () => {
    const res = await eventsPOST(post("/api/internal/events", { type: "ERROR", source: "test:n8n-error", detail: "Workflow X failed" }));
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect((await db.systemEvent.findUnique({ where: { id } }))?.detail).toBe("Workflow X failed");
    const bad = await eventsPOST(post("/api/internal/events", { type: "NOPE", source: "x", detail: "y" }));
    expect(bad.status).toBe(400);
  });
});

import { listAdmins } from "./admins";
import { safeLogSystemEvent } from "./events";

export type AlertResult = { ok: true } | { ok: false; reason: "not-configured" | "no-admins" | "delivery-failed" };

type Options = { fetchImpl?: typeof fetch; url?: string; secret?: string };

const SOURCE = "app:admin-alert";
const MAX_TEXT = 3500; // Telegram messages are limited to 4096 characters

// Asks n8n to send `text` to every approved admin on Telegram. Never throws, so a failed
// alert cannot block a booking; failures are logged as system events for the dashboard.
export async function sendAdminAlert(text: string, options: Options = {}): Promise<AlertResult> {
  const url = options.url ?? process.env.N8N_ALERT_WEBHOOK_URL;
  const secret = options.secret ?? process.env.INTERNAL_API_SECRET;
  const doFetch = options.fetchImpl ?? fetch;

  if (!url || !secret) {
    await safeLogSystemEvent({ type: "ERROR", source: SOURCE, detail: "N8N_ALERT_WEBHOOK_URL or INTERNAL_API_SECRET is not set" });
    return { ok: false, reason: "not-configured" };
  }

  let admins: { telegramId: string }[];
  try {
    admins = await listAdmins();
  } catch (e) {
    await safeLogSystemEvent({ type: "ERROR", source: SOURCE, detail: `could not read admins: ${String(e)}` });
    return { ok: false, reason: "delivery-failed" };
  }
  if (admins.length === 0) {
    await safeLogSystemEvent({ type: "ERROR", source: SOURCE, detail: "no approved admins to alert" });
    return { ok: false, reason: "no-admins" };
  }

  try {
    const res = await doFetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
      body: JSON.stringify({ text: text.slice(0, MAX_TEXT), adminTelegramIds: admins.map((a) => a.telegramId) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      await safeLogSystemEvent({ type: "DELIVERY_FAILURE", source: SOURCE, detail: `n8n answered HTTP ${res.status}` });
      return { ok: false, reason: "delivery-failed" };
    }
    return { ok: true };
  } catch (e) {
    await safeLogSystemEvent({ type: "DELIVERY_FAILURE", source: SOURCE, detail: `could not reach n8n: ${String(e)}` });
    return { ok: false, reason: "delivery-failed" };
  }
}

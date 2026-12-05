/**
 * JxShoes ops Worker — the non-Next companion (100% Cloudflare, ADR-002).
 *
 * OpenNext cannot expose raw WebSocket routes or queue consumers from the
 * Next.js worker, so this standalone Worker carries them:
 *   • /ws?bid=<browser-id>     → LiveVisitors Durable Object (hibernation)
 *   • /visitors                → public distinct-visitor count (JSON, CORS)
 *   • /rate-limit              → RateLimiter DO (service-binding callers
 *                                only; shared-secret header required)
 *   • EMAIL_QUEUE consumer     → order emails via pluggable provider
 *   • SMS_QUEUE consumer       → confirmation SMS via the BD gateway
 *
 * Providers (email): the Cloudflare Email Service send binding (EMAIL —
 * requires a verified domain; absent on workers.dev staging), else a
 * generic HTTP provider (EMAIL_API_URL + EMAIL_API_KEY), else log-only.
 * Nothing is sent to real people unless a provider is configured AND the
 * message passed the route-level guards (order#+phone, 30-min window,
 * admin role for SMS).
 */
import { LiveVisitors } from "./live-visitors.do";
import { RateLimiter } from "./rate-limiter.do";

export { LiveVisitors, RateLimiter };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
};

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...extra } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (url.pathname === "/health") {
      return json({ ok: true, worker: "jxshoes-ops" });
    }

    // Public: current live visitor count (real presence, never fabricated).
    if (url.pathname === "/visitors") {
      const ns = env.LIVE_VISITORS;
      const id = ns.idFromName("global");
      const res = await ns.get(id).fetch("https://do/count");
      const body = await res.json();
      return json(body, 200, CORS);
    }

    // Public WebSocket upgrade: /ws?bid=<browser id>.
    if (url.pathname === "/ws") {
      const id = env.LIVE_VISITORS.idFromName("global");
      return env.LIVE_VISITORS.get(id).fetch(request);
    }

    // Internal: distributed rate limiting (service binding + shared secret).
    if (url.pathname === "/rate-limit") {
      const token = request.headers.get("x-ops-token") ?? "";
      const expected = env.OPS_INTERNAL_TOKEN ?? "";
      if (!expected || token !== expected) {
        return json({ error: "forbidden" }, 403);
      }
      const key = String(url.searchParams.get("key") ?? "");
      if (!key) return json({ error: "key required" }, 400);
      const limit = Number(url.searchParams.get("limit"));
      const windowSec = Number(url.searchParams.get("window"));
      const id = env.RATE_LIMITER.idFromName(key.slice(0, 128));
      return env.RATE_LIMITER.get(id).fetch("https://do/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, limit, windowSec }),
      });
    }

    return json({ error: "not found" }, 404);
  },

  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        const body = typeof message.body === "string" ? JSON.parse(message.body) : message.body;
        if (body?.kind === "email") {
          await deliverEmail(env, body);
        } else if (body?.kind === "sms") {
          await deliverSms(env, body);
        } else {
          console.error("[ops-queue] unknown message kind:", body?.kind);
        }
        message.ack();
      } catch (e) {
        console.error("[ops-queue] delivery failed (retrying):", e);
        message.retry({ delaySeconds: 60 });
      }
    }
  },
};

// ── Email delivery (pluggable provider) ────────────────────────────────────

async function deliverEmail(env, msg) {
  const { to, fromAddress, fromName, subject, html, text, label, idempotencyKey } = msg;
  if (!to || !subject || !html) {
    console.error("[ops-queue:email] malformed message", { label, idempotencyKey });
    return;
  }

  // Provider 1: Cloudflare Email Service send binding. Needs a verified
  // domain (EMAIL_FROM_ADDRESS env names it); on workers.dev-only staging
  // the binding is not configured and we skip cleanly.
  if (env.EMAIL && env.EMAIL_FROM_ADDRESS) {
    try {
      await env.EMAIL.send({
        to,
        from: env.EMAIL_FROM_ADDRESS,
        subject: `[${fromName}] ${subject}`,
        html,
        text: text ?? "",
      });
      console.log(`[ops-queue:email] sent via cf-email to ${to} (${label}, key ${idempotencyKey})`);
      return;
    } catch (e) {
      console.error("[ops-queue:email] cf-email provider failed:", e);
      // fall through to the next provider
    }
  }

  // Provider 2: generic HTTP provider (owner-configured API).
  if (env.EMAIL_API_URL && env.EMAIL_API_KEY) {
    try {
      const res = await fetch(env.EMAIL_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.EMAIL_API_KEY}`,
        },
        body: JSON.stringify({ to, from: fromAddress, fromName, subject, html, text }),
      });
      if (!res.ok) throw new Error(`provider responded ${res.status}`);
      console.log(`[ops-queue:email] sent via http provider to ${to} (${label})`);
      return;
    } catch (e) {
      console.error("[ops-queue:email] http provider failed:", e);
    }
  }

  // No provider configured (staging default): honest log-only outcome.
  console.log(
    `[ops-queue:email] NO PROVIDER — logged only: "${subject}" → ${to} (${label}, key ${idempotencyKey}, ${html.length}b html)`,
  );
}

// ── SMS delivery (Bangladesh gateway, engine contract) ─────────────────────

async function deliverSms(env, msg) {
  const { orderId, number, message } = msg;
  const apiKey = env.SMS_API_KEY;
  if (!apiKey) {
    console.log(`[ops-queue:sms] NO PROVIDER — logged only: order ${orderId} → ${number}: "${message}"`);
    return;
  }
  const url = `${env.SMS_API_URL ?? "http://bulksmsbd.net/api/smsapi"}?${new URLSearchParams({
    api_key: apiKey,
    type: "text",
    number,
    senderid: env.SMS_SENDER_ID ?? "",
    message,
  })}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`SMS provider responded ${res.status}: ${await res.text()}`);
  }
  console.log(`[ops-queue:sms] sent order ${orderId} confirmation to ${number}`);
}

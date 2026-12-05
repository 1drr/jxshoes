/**
 * G2 authorization tests (ENGINE_SPEC §4 RLS matrix → route guards):
 * role matrix, moderator column policy, token extraction, CSRF markers,
 * plus the robots/sitemap exclusion contract (AGENTS.md rule 11).
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  enforceOrderColumnPolicy,
  hasApiHeader,
  tokenFromRequest,
  requireRole,
  type Role,
} from "@/server/auth/guard";
import { asD1, testD1, type MockD1 } from "./d1-mock";
import { setServerD1Override } from "@/server/d1/client";
import { createSession } from "@/server/auth/session";
import { hashPassword } from "@/server/auth/crypto";
import { SESSION_COOKIE, sessionCookieHeader } from "@/server/auth/session";

async function seedUser(db: MockD1, email: string, role: Role): Promise<{ id: string; token: string }> {
  const { hash, salt, iterations } = await hashPassword("pw-1234567890");
  const id = crypto.randomUUID();
  db.exec(
    `INSERT INTO users (id, email, full_name, password_hash, password_salt, password_iterations, role)
     VALUES ('${id}', '${email}', 'T', '${hash}', '${salt}', ${iterations}, '${role}')`,
  );
  const { token } = await createSession(asD1(db), id);
  return { id, token };
}

const req = (path: string, init: RequestInit = {}) => new Request(`https://jxshoes.test${path}`, init);

// Route guards resolve D1 through getServerD1(); tests inject the mock.
afterEach(() => setServerD1Override(undefined));

describe("enforceOrderColumnPolicy (moderator = orders only, column-guarded)", () => {
  it("lets moderators touch exactly the 0013 columns", () => {
    const allowed = {
      status: "confirmed",
      payment_status: "verified",
      payment_sender: "01811112222",
      note: "left at door",
    };
    expect(enforceOrderColumnPolicy("moderator", { ...allowed })).toEqual(allowed);
  });

  it("blocks every other column for moderators with a 403-shaped error", () => {
    for (const key of ["customer_name", "phone", "address", "area", "total", "subtotal", "coupon_code", "customer_email"]) {
      const patch = { [key]: "tampered" };
      expect(() => enforceOrderColumnPolicy("moderator", patch)).toThrow(/may not modify/i);
      try {
        enforceOrderColumnPolicy("moderator", patch);
      } catch (e) {
        expect((e as { status?: number }).status).toBe(403);
      }
    }
  });

  it("admins may patch any order column", () => {
    const patch = { customer_name: "Renamed", total: 1 };
    expect(enforceOrderColumnPolicy("admin", patch)).toBe(patch);
  });
});

describe("tokenFromRequest (cookie first, Bearer second)", () => {
  it("reads the session cookie from Cookie headers", () => {
    const r = req("/", { headers: { cookie: `${SESSION_COOKIE}=cookie-token; x=1` } });
    expect(tokenFromRequest(r)).toBe("cookie-token");
  });

  it("falls back to the Authorization Bearer header", () => {
    const r = req("/", { headers: { authorization: "Bearer bearer-token" } });
    expect(tokenFromRequest(r)).toBe("bearer-token");
  });

  it("prefers the cookie when both are present and returns null without either", () => {
    const r = req("/", {
      headers: { cookie: `${SESSION_COOKIE}=from-cookie`, authorization: "Bearer from-bearer" },
    });
    expect(tokenFromRequest(r)).toBe("from-cookie");
    expect(tokenFromRequest(req("/"))).toBeNull();
  });
});

describe("hasApiHeader (CSRF markers)", () => {
  it("accepts the custom API header", () => {
    expect(hasApiHeader(req("/", { method: "POST", headers: { "x-jxshoes-api": "1" } }))).toBe(true);
  });

  it("accepts same-origin/none fetch-metadata; rejects cross-site and none at all", () => {
    expect(hasApiHeader(req("/", { headers: { "sec-fetch-site": "same-origin" } }))).toBe(true);
    expect(hasApiHeader(req("/", { headers: { "sec-fetch-site": "none" } }))).toBe(true);
    expect(hasApiHeader(req("/", { headers: { "sec-fetch-site": "cross-site" } }))).toBe(false);
    expect(hasApiHeader(req("/", { method: "POST" }))).toBe(false);
  });
});

describe("requireRole (session → role matrix)", () => {
  it("401s without a session; 403s for the wrong role; passes for the right one", async () => {
    const db = testD1();
    setServerD1Override(asD1(db));
    const admin = await seedUser(db, "admin@jxshoes.test", "admin");
    const mod = await seedUser(db, "mod@jxshoes.test", "moderator");

    expect((await requireRole(req("/x"))).status).toBe(401);

    const modReq = req("/x", { headers: { cookie: `${SESSION_COOKIE}=${mod.token}` } });
    const asAdmin = await requireRole(modReq, "admin");
    expect(asAdmin.ok).toBe(false);
    expect(asAdmin.status).toBe(403);
    const ordersOk = await requireRole(modReq, "admin", "moderator");
    expect(ordersOk.ok).toBe(true);
    expect(ordersOk.session?.email).toBe("mod@jxshoes.test");

    const adminReq = req("/x", { headers: { cookie: `${SESSION_COOKIE}=${admin.token}` } });
    expect((await requireRole(adminReq, "admin")).ok).toBe(true);
  });

  it("rejects invalid session tokens and Bearer-compatible calls", async () => {
    const db = testD1();
    setServerD1Override(asD1(db));
    const admin = await seedUser(db, "a@jxshoes.test", "admin");
    const bearer = req("/x", { headers: { authorization: `Bearer ${admin.token}` } });
    expect((await requireRole(bearer, "admin")).ok).toBe(true);
    const bogus = req("/x", { headers: { authorization: "Bearer not-a-real-token-0000000000000000" } });
    expect((await requireRole(bogus, "admin")).status).toBe(401);
  });
});

describe("robots/sitemap exclusion contract (AGENTS.md rule 11)", () => {
  it("the auth/admin subtree and private routes are disallowed", async () => {
    const robots = (await import("@/app/robots")).default;
    const body = robots() as { rules: Array<{ userAgent: string; disallow: string | string[] }> };
    const disallow = body.rules.flatMap((r) => r.disallow);
    for (const path of ["/admin", "/auth", "/cart", "/checkout", "/pay", "/order-success"]) {
      expect(disallow.some((d) => d.startsWith(path))).toBe(true);
    }
    // Storefront discovery stays allowed.
    expect(disallow.some((d) => d === "/" || d === "")).toBe(false);
  });

  it("the sitemap only lists public routes (no auth/admin/cart/checkout)", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.length).toBeGreaterThan(5);
    for (const url of urls) {
      for (const banned of ["/admin", "/auth", "/cart", "/checkout", "/pay", "/order-success", "/api/"]) {
        expect(url).not.toContain(banned);
      }
    }
    // Products flow through the (mock-able) repository path; the static
    // entries are always present.
    expect(urls.some((u) => u.includes("/shop"))).toBe(true);
    expect(urls.some((u) => u.includes("/track-order"))).toBe(true);
  });
});

describe("session cookie hardening", () => {
  it("carries HttpOnly, Secure, SameSite=Lax and Max-Age", () => {
    const header = sessionCookieHeader("token-value");
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Max-Age=2592000"); // 30 days
    expect(header.startsWith(`${SESSION_COOKIE}=token-value`)).toBe(true);
  });
});

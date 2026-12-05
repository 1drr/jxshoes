type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: unknown;
  loaded?: boolean;
  version?: string;
};
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

// Countries where advertising tracking needs consent; we skip the pixel there (no banner).
const CONSENT_REGIONS = new Set(["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO","GB","CH"]);

let started = false;

async function regionAllowed(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2000);
    const res = await fetch("/cdn-cgi/trace", { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return process.env.NODE_ENV !== "production";
    const loc = /loc=([A-Z0-9]+)/.exec(await res.text())?.[1] ?? "XX";
    if (loc === "XX" || loc === "T1") return false;
    return !CONSENT_REGIONS.has(loc);
  } catch {
    return process.env.NODE_ENV !== "production"; // trace only exists on the published site
  }
}

export async function initMetaPixel(pixelId: string) {
  if (started || typeof window === "undefined" || !/^\d{5,20}$/.test(pixelId)) return;
  started = true;
  if (!(await regionAllowed())) return;
  if (!window.fbq) {
    const n: Fbq = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod.apply(n, args); else n.queue!.push(args);
    } as Fbq;
    n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    window.fbq = n; window._fbq = n;
    const s = document.createElement("script");
    s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  window.fbq("init", pixelId);
  window.fbq("track", "PageView");
}

export function trackPixel(event: string, params?: Record<string, unknown>, eventID?: string) {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", event, params ?? {}, eventID ? { eventID } : undefined);
}

export function pageView() { trackPixel("PageView"); }

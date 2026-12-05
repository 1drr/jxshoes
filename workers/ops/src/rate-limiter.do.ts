/**
 * RateLimiter Durable Object — exact fixed-window counters.
 *
 * One DO instance per key (idFromName), each handling its key's requests
 * single-threaded → the check+increment is atomic without locks. Replaces
 * the per-isolate in-memory limiter (ENGINE_SPEC §17.4: distributed).
 */
export class RateLimiter {
  constructor(state, _env?: unknown) {
    void _env;
    this.state = state;
  }

  async fetch(req) {
    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "invalid json" }, { status: 400 });
    }
    const limit = Math.floor(Number(body.limit));
    const windowSec = Math.floor(Number(body.windowSec));
    if (!(limit > 0) || !(windowSec > 0) || windowSec > 3600) {
      return Response.json({ error: "invalid limit/window" }, { status: 400 });
    }
    const key = String(body.key ?? "").slice(0, 128);
    const storageKey = `b:${key}`;
    const now = Date.now();
    let bucket = (await this.state.storage.get(storageKey)) || { count: 0, resetAt: now + windowSec * 1000 };
    if (bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowSec * 1000 };
    }
    bucket.count += 1;
    // TTL keeps storage self-cleaning (2x window is plenty).
    await this.state.storage.put(storageKey, bucket, { expirationTtl: Math.min(2 * windowSec, 7200) });
    return Response.json({
      ok: bucket.count <= limit,
      count: bucket.count,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    });
  }
}

"use client";

/**
 * Live visitors (G2-6) — real presence over the ops Worker's Durable
 * Object (WebSocket hibernation). Counts are always REAL connections;
 * the badge hides when disconnected (never fabricated — AGENTS.md rule 8).
 *
 * Browser identity: a persisted random id dedupes reconnects across tabs
 * (localStorage jxshoes-visitor-id, shared per browser).
 * Cleanup mirrors the engine: close on tab hide, reconnect on visible.
 */
import { useEffect, useRef, useState } from "react";

const BID_KEY = "jxshoes-visitor-id";
const RECONNECT_MS = [1000, 2000, 5000, 15000, 30000];

function browserId(): string {
  try {
    let id = localStorage.getItem(BID_KEY);
    if (!id || !/^[a-zA-Z0-9-]{8,64}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(BID_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Opens the presence socket and reports the live distinct count. */
export function useLiveVisitors(): number | null {
  const [count, setCount] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const attemptRef = useRef(0);
  const openRef = useRef(false);

  useEffect(() => {
    const ops = process.env.NEXT_PUBLIC_OPS_URL;
    if (!ops) return; // ops Worker not configured: badge stays hidden

    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (closed) return;
      const url = `${ops.replace(/^http/, "ws")}/ws?bid=${encodeURIComponent(browserId())}`;
      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }
      wsRef.current = ws;
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { type?: string; count?: number };
          if (data.type === "count" && typeof data.count === "number") setCount(data.count);
        } catch {
          /* malformed frame — ignore */
        }
      };
      ws.onopen = () => {
        openRef.current = true;
        attemptRef.current = 0;
      };
      ws.onclose = () => {
        openRef.current = false;
        setCount(null);
        scheduleReconnect();
      };
      ws.onerror = () => {
        try {
          ws.close();
        } catch {
          /* already closing */
        }
      };
    };

    const scheduleReconnect = () => {
      if (closed) return;
      const delay = RECONNECT_MS[Math.min(attemptRef.current, RECONNECT_MS.length - 1)];
      attemptRef.current += 1;
      timer = setTimeout(connect, delay);
    };

    // Engine behavior: disconnect when hidden, reconnect when visible.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        try {
          wsRef.current?.close();
        } catch {
          /* not open */
        }
      } else {
        connect();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    connect();
    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      try {
        wsRef.current?.close();
      } catch {
        /* not open */
      }
    };
  }, []);

  return count;
}

/** Badge copy: only rendered by callers when count is a real number ≥ 1. */
export function visitorsLabel(count: number): string {
  return count === 1 ? "1 person shopping now" : `${count} people shopping now`;
}

// Kept for compatibility with the previous pure helper (tests).
export function visitorCount(state: Record<string, unknown[]>): number {
  return Object.values(state).filter((entries) => entries.length > 0).length;
}

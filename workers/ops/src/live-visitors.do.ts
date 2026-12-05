/**
 * LiveVisitors Durable Object — real presence counting (AGENTS.md rule 8).
 *
 * WebSocket hibernation: sockets stay registered while the DO sleeps;
 * the count is always the number of LIVE distinct browser connections.
 * Dedupe by browser id: a duplicate connection closes the older socket,
 * so socket count == distinct browsers. Never fabricated: with zero
 * connections the count is zero.
 *
 * Lifecycle: an alarm sweeps hourly-aged sockets (crashed clients whose
 * TCP close never arrived); clients close on tab hide/unload (mirrors
 * the engine's visibility cleanup).
 */
export class LiveVisitors {
  constructor(state, _env?: unknown) {
    void _env;
    this.state = state;
  }

  count() {
    return this.state.getWebSockets().length;
  }

  broadcast(exclude?: unknown) {
    // A socket inside its own webSocketClose is still returned by
    // getWebSockets() — exclude it so disconnects recount correctly.
    const sockets = this.state.getWebSockets().filter((ws) => ws !== exclude);
    const payload = JSON.stringify({ type: "count", count: sockets.length });
    for (const ws of sockets) {
      try {
        ws.send(payload);
      } catch {
        // socket died; the close event will fire the recount
      }
    }
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/count") {
      return Response.json({ count: this.count() });
    }
    if (req.headers.get("upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 400 });
    }
    const bid = url.searchParams.get("bid") ?? "";
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(bid)) {
      return new Response("invalid bid", { status: 400 });
    }
    // Dedupe: same browser reconnecting closes its previous socket.
    for (const old of this.state.getWebSockets(bid)) {
      try {
        old.close(4000, "superseded");
      } catch {}
    }
    const pair = new WebSocketPair();
    this.state.acceptWebSocket(pair[1], [bid]);
    this.state.storage.setAlarm(Date.now() + 60 * 60 * 1000); // sweep hourly
    // Everyone (including the new socket) immediately gets the new count.
    this.broadcast();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage() {
    // Hibernated sockets wake on message; counts only change on
    // open/close, so messages need no handling.
  }

  async webSocketClose(ws) {
    this.broadcast(ws);
  }

  async webSocketError(ws) {
    this.broadcast(ws);
  }

  async alarm() {
    // Sweep: close every socket after at most 2 hours (bounded staleness
    // for crashed clients whose TCP close never arrived); healthy clients
    // reconnect transparently and the broadcast recounts.
    if (this.count() > 0) {
      for (const ws of this.state.getWebSockets()) {
        try {
          ws.close(4001, "sweep");
        } catch {}
      }
      this.broadcast();
    }
  }
}

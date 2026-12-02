// Minimal Nostr relay client (NIP-01) over plain WebSockets. No server of ours:
// it talks to free public relays, which only ever see encrypted, signed events.
export class RelayPool {
  constructor(urls, onStatus) {
    this.urls = [...new Set(urls)];
    this.onStatus = onStatus || (() => {});
    this.socks = {};
    this.attempts = {};
    this.subs = new Map(); // id -> { filters, onEvent }
    this.outbox = []; // recent events, re-sent after reconnects (relays de-duplicate)
    this.seen = new Set();
    this.closed = false;
    this.urls.forEach((u) => this.open(u));
  }

  connectedCount() {
    return Object.values(this.socks).filter((s) => s && s.ready).length;
  }

  open(url) {
    if (this.closed) return;
    const cur = this.socks[url];
    if (cur && (cur.ws.readyState === 0 || cur.ws.readyState === 1)) return; // already connecting/open
    let ws;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      return this.retry(url);
    }
    const s = { ws, ready: false };
    this.socks[url] = s;
    ws.onopen = () => {
      s.ready = true;
      this.attempts[url] = 0;
      for (const [id, sub] of this.subs) this.send(s, ['REQ', id, ...sub.filters]);
      for (const ev of this.outbox) this.send(s, ['EVENT', ev]);
      this.onStatus(this.connectedCount());
    };
    ws.onmessage = (m) => {
      let msg;
      try {
        msg = JSON.parse(m.data);
      } catch (e) {
        return;
      }
      if (!Array.isArray(msg)) return;
      if (msg[0] === 'EVENT') {
        const sub = this.subs.get(msg[1]);
        const ev = msg[2];
        if (!sub || !ev || typeof ev.id !== 'string' || this.seen.has(ev.id)) return;
        this.seen.add(ev.id);
        if (this.seen.size > 5000) this.seen = new Set([...this.seen].slice(-2500));
        sub.onEvent(ev);
      }
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      s.ready = false;
      this.onStatus(this.connectedCount());
      if (!this.closed && this.socks[url] === s) this.retry(url);
    };
  }

  retry(url) {
    const n = (this.attempts[url] = (this.attempts[url] || 0) + 1);
    const delay = Math.min(120000, 2000 * 2 ** Math.min(n, 6)) * (0.75 + Math.random() * 0.5);
    setTimeout(() => this.open(url), delay);
  }

  send(s, msg) {
    try {
      if (s.ready) s.ws.send(JSON.stringify(msg));
    } catch (e) {}
  }

  publish(ev) {
    this.outbox = [...this.outbox.filter((e) => e.id !== ev.id), ev].slice(-30);
    for (const s of Object.values(this.socks)) this.send(s, ['EVENT', ev]);
  }

  subscribe(filters, onEvent) {
    const id = 'nm' + Math.random().toString(36).slice(2, 10);
    this.subs.set(id, { filters, onEvent });
    for (const s of Object.values(this.socks)) this.send(s, ['REQ', id, ...filters]);
    return () => {
      this.subs.delete(id);
      for (const s of Object.values(this.socks)) this.send(s, ['CLOSE', id]);
    };
  }

  // reconnect any dropped sockets right away (e.g. when the app returns to the foreground)
  wake() {
    for (const url of this.urls) {
      const s = this.socks[url];
      if (!s || (!s.ready && s.ws.readyState !== 0)) {
        this.attempts[url] = 0;
        this.open(url);
      }
    }
  }

  close() {
    this.closed = true;
    for (const s of Object.values(this.socks)) {
      try {
        s.ws.close();
      } catch (e) {}
    }
  }
}

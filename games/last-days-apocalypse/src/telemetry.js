/**
 * Client-side beta telemetry for balance patches (GDD §10.2 Phase 4).
 * Stores locally; optional beacon POST when Games.GiveGigs.com endpoint exists.
 */

const KEY = 'lda-telemetry-v1';
const MAX_EVENTS = 400;

export function createTelemetry() {
  let buffer = [];
  try {
    buffer = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(buffer)) buffer = [];
  } catch {
    buffer = [];
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(buffer.slice(-MAX_EVENTS)));
    } catch { /* quota */ }
  }

  function track(type, payload = {}) {
    const ev = {
      t: Date.now(),
      type,
      ...payload,
    };
    buffer.push(ev);
    if (buffer.length > MAX_EVENTS) buffer = buffer.slice(-MAX_EVENTS);
    persist();
    return ev;
  }

  function summary() {
    const counts = {};
    for (const e of buffer) counts[e.type] = (counts[e.type] || 0) + 1;
    return {
      events: buffer.length,
      counts,
      last: buffer[buffer.length - 1] || null,
    };
  }

  async function flush(endpoint = '/api/lda-telemetry') {
    if (!buffer.length) return { ok: true, sent: 0 };
    const batch = buffer.slice();
    try {
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify({ v: 1, batch })], { type: 'application/json' });
        const ok = navigator.sendBeacon(endpoint, blob);
        if (ok) {
          buffer = [];
          persist();
          return { ok: true, sent: batch.length };
        }
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ v: 1, batch }),
        keepalive: true,
      });
      if (res.ok) {
        buffer = [];
        persist();
        return { ok: true, sent: batch.length };
      }
      return { ok: false, sent: 0, status: res.status };
    } catch (err) {
      return { ok: false, sent: 0, error: String(err) };
    }
  }

  return {
    track,
    summary,
    flush,
    get buffer() { return buffer.slice(); },
  };
}

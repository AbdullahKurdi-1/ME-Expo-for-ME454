"use strict";
// Core Dive leaderboard. Online: a Firebase Realtime Database through its REST API (no SDK, no login).
// Offline or not set up: scores are kept on this device.
const BOARD = (() => {
  const DB = String(window.CORE_DIVE_DB || "").trim().replace(/\/+$/, "");
  const online = /^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(DB);
  const PATH = DB + "/coredive/scores.json";
  const LKEY = "coredive.board", MINE = "coredive.mine";
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

  // Names: letters (any script), digits, spaces and a few marks; 2 to 16 characters.
  const clean = (s) => String(s || "").normalize("NFC").replace(/[^\p{L}\p{N} ._'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16);

  async function req(url, opt = {}) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 7000);
    try { const r = await fetch(url, { ...opt, signal: ac.signal, headers: { "Content-Type": "application/json" } }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
    finally { clearTimeout(tm); }
  }
  function keepLocal(e) {
    const id = "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const all = load(LKEY, []); all.push({ ...e, id, t: Date.now() }); all.sort((a, b) => b.score - a.score); save(LKEY, all.slice(0, 500));
    return id;
  }
  const mine = () => load(MINE, []);
  const remember = (id) => save(MINE, mine().concat(id).slice(-50));

  // entry: {name, score, layer, mode, day, tiers}
  async function submit(entry) {
    const e = { name: clean(entry.name), score: entry.score | 0, layer: entry.layer | 0, mode: entry.mode === "daily" ? "daily" : "free", day: entry.day | 0, tiers: Array.from(String(entry.tiers || "")).slice(0, 7).join("") };
    if (online) {
      try {
        const r = await req(PATH, { method: "POST", body: JSON.stringify({ ...e, t: { ".sv": "timestamp" } }) });
        remember(r.name); return { ok: true, where: "online", id: r.name };
      } catch (err) { const id = keepLocal(e); remember(id); return { ok: true, where: "device", id, error: String(err) }; }
    }
    const id = keepLocal(e); remember(id); return { ok: true, where: "device", id };
  }

  // kind: "today" (today's core only) or "all". Returns {rows, where}.
  async function list(kind, day) {
    let rows = [], where = "device";
    if (online) {
      try {
        const q = kind === "today" ? `?orderBy=%22day%22&equalTo=${day | 0}` : `?orderBy=%22score%22&limitToLast=100`;
        const data = (await req(PATH + q)) || {};
        rows = Object.entries(data).map(([id, v]) => ({ id, ...v })); where = "online";
      } catch { rows = load(LKEY, []); where = "device-fallback"; }
    } else rows = load(LKEY, []);
    if (kind === "today") rows = rows.filter((r) => r.mode === "daily" && r.day === day);
    rows = rows.filter((r) => r && typeof r.score === "number" && r.name).sort((a, b) => b.score - a.score || (a.t || 0) - (b.t || 0));
    return { rows: rows.slice(0, 50), total: rows.length, where };
  }

  return { online, clean, submit, list, mine };
})();

"use strict";
// Core Dive engine: tiers, reactor layers, answer matching and prompt picking. No DOM here.
const CD = (() => {
  const BANK = typeof module !== "undefined" ? require("./data.js") : window.BANK;

  // Rarity tiers. share = estimated fraction of people who give that answer.
  const TIERS = [
    { id: "fission", name: "FISSION", min: 0, pts: 100, frac: 0.95, color: "#ff8f3c", emoji: "🟧", line: "Hardly anyone says this. You split the atom!" },
    { id: "critical", name: "CRITICAL", min: 0.002, pts: 80, frac: 0.78, color: "#ffc93c", emoji: "🟨", line: "Rare enough to keep a chain reaction going." },
    { id: "fissile", name: "FISSILE", min: 0.007, pts: 60, frac: 0.62, color: "#b18cff", emoji: "🟪", line: "Rarer than U-235 in natural uranium (0.7%)." },
    { id: "enriched", name: "ENRICHED", min: 0.02, pts: 40, frac: 0.46, color: "#3cc8ff", emoji: "🟦", line: "A cut above, like fuel enriched to 3 to 5%." },
    { id: "stable", name: "STABLE", min: 0.06, pts: 25, frac: 0.3, color: "#7fe08a", emoji: "🟩", line: "Solid and common, like uranium-238." },
    { id: "background", name: "BACKGROUND", min: 0.15, pts: 10, frac: 0.14, color: "#c9cfee", emoji: "⬜", line: "Everyone picks this one up, like background radiation." },
  ];
  const MISS = { id: "miss", name: "SCRAM", pts: 0, frac: 0.04, color: "#ff5b6e", emoji: "⬛", line: "Time ran out and the reactor shut itself down." };
  const tierFor = (share) => { let t = TIERS[TIERS.length - 1]; for (const x of TIERS) if (share >= x.min) t = x; return t; };

  // Reactor layers, from the outside in. at = score needed to reach the layer.
  const LAYERS = [
    { at: 0, name: "Plant site", short: "Site", scale: "1 km", rank: "Site visitor",
      mat: "Two APR1400 units on the Gulf coast, each making 1.4 GW for about 60 years." },
    { at: 10, name: "Containment building", short: "Containment", scale: "60 m", rank: "Containment inspector",
      mat: "About 1.2 m of prestressed concrete over a 6 mm steel liner. Built to hold even if the inside fails." },
    { at: 60, name: "Steam generator", short: "Steam gen.", scale: "20 m", rank: "Steam engineer",
      mat: "Over 13,000 thin tubes of Alloy 690, a nickel-chromium alloy that resists cracking in hot water." },
    { at: 130, name: "Reactor pressure vessel", short: "Vessel", scale: "5 m", rank: "Vessel specialist",
      mat: "SA-508 low-alloy steel about a quarter of a metre thick, lined with stainless steel. Water inside: 15.5 MPa, about 320 °C." },
    { at: 210, name: "Reactor core", short: "Core", scale: "4 m", rank: "Core physicist",
      mat: "241 fuel assemblies. Control rods with boron carbide soak up neutrons to slow the chain reaction." },
    { at: 300, name: "Fuel rod", short: "Fuel rod", scale: "1 cm", rank: "Fuel designer",
      mat: "A zirconium-alloy tube about 0.6 mm thick. Zirconium lets neutrons pass and holds up in hot water." },
    { at: 390, name: "Fuel pellet", short: "Pellet", scale: "10 µm", rank: "Materials scientist",
      mat: "Uranium dioxide ceramic. It melts near 2,865 °C, so it stays solid while the centre runs above 1,000 °C." },
    { at: 480, name: "U-235 nucleus", short: "Nucleus", scale: "15 fm", rank: "Nucleus diver",
      mat: "92 protons and 143 neutrons. One fission releases about 200 MeV, millions of times more than burning one molecule of gas." },
  ];
  // Each prompt takes you one layer deeper (prompt 7 reaches the nucleus). How far into that layer you sink
  // depends on the tier: frac 0.04 (SCRAM) to 0.95 (FISSION). Your rank title depends on your total score.
  const RANK_AT = [0, 100, 180, 260, 340, 420, 500, 580];
  const rankOf = (score) => { let i = 0; RANK_AT.forEach((a, k) => { if (score >= a) i = k; }); return i; };

  // ---------- text matching ----------
  const ELEMENTS = { hydrogen: "h", helium: "he", lithium: "li", beryllium: "be", boron: "b", carbon: "c", nitrogen: "n", oxygen: "o", fluorine: "f",
    sodium: "na", potassium: "k", iron: "fe", cobalt: "co", krypton: "kr", strontium: "sr", technetium: "tc", iodine: "i", xenon: "xe",
    caesium: "cs", cesium: "cs", samarium: "sm", gadolinium: "gd", lead: "pb", polonium: "po", radon: "rn", radium: "ra", thorium: "th",
    uranium: "u", neptunium: "np", plutonium: "pu", americium: "am", curium: "cm", californium: "cf", bismuth: "bi", argon: "ar", calcium: "ca", nickel: "ni" };
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/['’`.]/g, "").replace(/[₀-₉]/g, (d) => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)])
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|a|an) /, "");
  const isoKey = (n) => {
    let m = n.match(/^([a-z]+) ?(\d{1,3})(m?)$/) || null, el, num, meta;
    if (m) [, el, num, meta] = m;
    else if ((m = n.match(/^(\d{1,3})(m?) ?([a-z]+)$/))) [, num, meta, el] = m;
    else return null;
    const sym = ELEMENTS[el] || (Object.values(ELEMENTS).includes(el) ? el : null);
    return sym ? sym + num + meta : null;
  };
  const key = (s, iso) => { const n = norm(s); return (iso && isoKey(n)) || n.replace(/ /g, ""); };
  const plural = (k) => [k, k.replace(/(es|s)$/, ""), k.replace(/s$/, "")];

  function lev(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    let pp = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
        best = Math.min(best, cur[j]);
      }
      if (best > cap) return cap + 1;
      pp = prev; prev = cur;
    }
    return prev[b.length];
  }
  const tolerance = (len) => (len <= 4 ? 0 : len <= 7 ? 1 : len <= 11 ? 2 : 3);

  // Prepare one prompt: answers with share and tier, plus lookup keys.
  function prep(p) {
    const list = p.a.split("|").map((s) => {
      const [names, w] = s.split(":"); const aliases = names.split("/");
      return { name: aliases[0], aliases, w: +w };
    });
    const total = list.reduce((s, x) => s + x.w, 0);
    list.forEach((x) => { x.share = x.w / total; x.tier = tierFor(x.share); x.note = (p.note || {})[x.name] || ""; });
    list.sort((a, b) => b.w - a.w);
    const keys = [];
    for (const x of list) for (const al of x.aliases) keys.push({ k: key(al, p.iso), x });
    const near = [];
    for (const [names, why] of Object.entries(p.near || {})) for (const al of names.split("/")) near.push({ k: key(al, p.iso), name: names.split("/")[0], why });
    return { ...p, list, keys, nearKeys: near };
  }

  // Judge an answer. Returns {kind:"hit", x} | {kind:"suggest", x|near, text} | {kind:"near", name, why} | {kind:"empty"} | {kind:"unknown"}
  function judge(P, input) {
    const raw = norm(input);
    if (!raw) return { kind: "empty" };
    const k = key(input, P.iso), forms = plural(k);
    for (const f of forms) { const h = P.keys.find((e) => e.k === f); if (h) return { kind: "hit", x: h.x }; }
    for (const f of forms) { const n = P.nearKeys.find((e) => e.k === f); if (n) return { kind: "near", name: n.name, why: n.why }; }
    if (P.iso && /^[a-z]+$/.test(k) && (ELEMENTS[k] || Object.values(ELEMENTS).includes(k)))
      return { kind: "near", name: input.trim(), why: "Add the mass number, like uranium-235 or carbon-14." };
    // Typos: closest key within tolerance, or a clear prefix (6+ letters).
    let best = null, bd = 99;
    const tol = tolerance(k.length);
    for (const e of P.keys.concat(P.nearKeys)) {
      const d = lev(k, e.k, tol);
      if (d <= tol && d < bd) { best = e; bd = d; }
    }
    if (!best && k.length >= 6) best = P.keys.find((e) => e.k.startsWith(k) && e.k.length - k.length <= 8) || null;
    if (best) return best.x ? { kind: "suggest", x: best.x, text: best.x.name } : { kind: "suggest", near: best, text: best.name };
    return { kind: "unknown" };
  }

  // ---------- prompt picking ----------
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const EPOCH = Date.UTC(2026, 11, 1);
  const dayNumber = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
  // 7 prompts: at least 2 on materials and 2 on Saudi Arabia, at most 3 of those and 1 of any other topic.
  function pick(n, seed, avoid = []) {
    const r = rng(seed), idx = BANK.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const order = idx.filter((i) => !avoid.includes(i)).concat(idx.filter((i) => avoid.includes(i)));
    const out = [], count = {}, cap = (tag) => (tag === "Materials" || tag === "KSA" ? 3 : 1);
    const take = (i) => { out.push(i); count[BANK[i].tag] = (count[BANK[i].tag] || 0) + 1; };
    for (const tag of ["Materials", "KSA"]) order.filter((i) => BANK[i].tag === tag).slice(0, 2).forEach(take);
    for (const i of order) if (out.length < n && !out.includes(i) && (count[BANK[i].tag] || 0) < cap(BANK[i].tag)) take(i);
    for (const i of order) if (out.length < n && !out.includes(i)) take(i);
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out.slice(0, n);
  }

  const shareText = (results, score, mode, day) => {
    return `CORE DIVE ☢ ${mode === "daily" ? "Core #" + day : "Free dive"} · ${score} pts\nRank: ${LAYERS[rankOf(score)].rank}\n` +
      results.map((r) => r.tier.emoji).join("") + "\nhttps://abdullahkurdi-1.github.io/ME-Expo-for-ME454/core-dive/";
  };

  return { BANK, TIERS, MISS, LAYERS, tierFor, rankOf, RANK_AT, norm, key, judge, prep, pick, dayNumber, shareText, ROUNDS: 7, TIME: 25 };
})();
if (typeof module !== "undefined") module.exports = CD;

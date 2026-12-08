"use strict";
// Core Dive pixel renderer. One low-resolution canvas, scaled up with crisp pixels.
// The world is a continuous vertical cut through the plant: site → containment → steam generator →
// pressure vessel → core → fuel rod → pellet → U-235 nucleus. Everything is drawn here in code.
const SCENE = (() => {
  const TOP = [0, 300, 640, 1000, 1360, 1720, 2080, 2440], WORLD = 2900, G = 230; // G = ground line of the site
  const S = { depth: 150, from: 150, to: 150, t0: 0, dur: 0, mode: "title", tier: null, tierT: 0, anchor: null,
    landing: null, cut: null, shake: 0, trail: [] };
  let cv, ctx, W = 320, H = 240, PX = 3, cx = 160, bg = null, ready = false, last = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- small helpers ----------
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ramp = (stops, t) => { // stops: [[t, "#hex"], ...]
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      return mix(hex(c0), hex(c1), (t - t0) / (t1 - t0 || 1));
    }
    return hex(stops[stops.length - 1][1]);
  };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (g, x, y, c) => R(g, x, y, 1, 1, c);
  function disc(g, x, y, r, c) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - hw), Math.round(y + dy), hw * 2 + 1, 1); } }
  function ring(g, x, y, r, c, gap = 1) { const n = Math.max(12, Math.round(r * 6.3)); for (let k = 0; k < n; k += gap) { const a = (k / n) * Math.PI * 2; P(g, x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r), c); } }
  function text(g, s, x, y, c, align = "left", size = 8) {
    g.font = `${size}px Silkscreen, monospace`; g.textBaseline = "top"; g.textAlign = align;
    g.fillStyle = "rgba(0,0,0,.65)"; g.fillText(s, Math.round(x) + 1, Math.round(y) + 1);
    g.fillStyle = c; g.fillText(s, Math.round(x), Math.round(y));
  }
  // Pixel spheres are cached as tiny sprites.
  const sprites = {};
  function ball(r, pal) {
    const k = r + pal.join();
    if (sprites[k]) return sprites[k];
    const c = document.createElement("canvas"); c.width = c.height = r * 2 + 1; const g = c.getContext("2d");
    disc(g, r, r, r, pal[0]); disc(g, r - Math.round(r * 0.2), r - Math.round(r * 0.2), Math.max(0, Math.round(r * 0.72)), pal[1]);
    disc(g, r - Math.round(r * 0.45), r - Math.round(r * 0.45), Math.max(0, Math.round(r * 0.28)), pal[2]);
    return (sprites[k] = c);
  }
  const PROTON = ["#8a1730", "#ff5b6e", "#ffd0c8"], NEUT = ["#3a4778", "#9fb2e0", "#ffffff"], ME = ["#1677b8", "#3cc8ff", "#ffffff"];
  const put = (g, spr, x, y) => g.drawImage(spr, Math.round(x - (spr.width - 1) / 2), Math.round(y - (spr.height - 1) / 2));

  // ---------- the static world (drawn once per screen size) ----------
  function bgColor(L, x, y) {
    const ly = y - TOP[L];
    switch (L) {
      case 0: {
        if (y >= G) return hex("#2a1a2a");
        let c = ramp([[0, "#0b0d2a"], [0.38, "#221c58"], [0.6, "#563070"], [0.8, "#b8565e"], [0.93, "#ff9058"], [1, "#ffc477"]], y / G);
        const d = Math.hypot(x - (cx + W * 0.3), (y - G) * 1.6) / 110;
        if (d < 1) c = mix(c, hex("#ffd27a"), (1 - d) * (1 - d) * 0.55);
        return c;
      }
      case 1: return ramp([[0, "#181e4c"], [1, "#0b0f2c"]], ly / 340);
      case 2: return ramp([[0, "#101a4a"], [1, "#0a1640"]], ly / 360);
      case 3: return hex("#0a0f2e");
      case 4: { const d = Math.hypot((x - cx) / (W * 0.55), (ly - 175) / 210); return mix(mix(hex("#061039"), hex("#2f7dff"), Math.max(0, 1 - d) ** 1.4 * 0.8), hex("#a6f0ff"), Math.max(0, 1 - d * 1.7) ** 2 * 0.7); }
      case 5: return ramp([[0, "#0a2a6a"], [1, "#0b3380"]], ly / 360);
      case 6: return grain(x, ly);
      default: { const d = Math.hypot((x - cx) / 150, (ly - 230) / 150); return mix(hex("#04051a"), hex("#2a1d5c"), Math.max(0, 1 - d) ** 2 * 0.9); }
    }
  }
  // UO2 grains: Voronoi cells, hot in the middle, bright grain boundaries.
  function grain(x, ly) {
    const s = 22, ci = Math.floor(x / s), cj = Math.floor(ly / s);
    let d1 = 1e9, d2 = 1e9, id = 0;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const px = i * s + hash(i, j) * s, py = j * s + hash(j + 99, i) * s, d = Math.hypot(x - px, ly - py);
      if (d < d1) { d2 = d1; d1 = d; id = hash(i * 7, j * 3); } else if (d < d2) d2 = d;
    }
    const heat = Math.max(0, 1 - Math.hypot((x - cx) / (W * 0.6), (ly - 180) / 200));
    let c = ramp([[0, "#3a0f14"], [0.5, "#a8381c"], [0.8, "#f07a2a"], [1, "#ffc060"]], heat * 0.9 + id * 0.18);
    if (d2 - d1 < 1.5) c = mix(c, hex("#ffe0a0"), 0.35 + heat * 0.4);
    return c;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function buildWorld() {
    bg = document.createElement("canvas"); bg.width = W; bg.height = WORLD;
    const g = bg.getContext("2d"), img = g.createImageData(W, WORLD), d = img.data, Q = 14;
    let L = 0;
    for (let y = 0; y < WORLD; y++) {
      while (L < 7 && y >= TOP[L + 1]) L++;
      for (let x = 0; x < W; x++) {
        const c = bgColor(L, x, y), th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * Q, i = (y * W + x) * 4;
        d[i] = Math.round((c[0] + th) / Q) * Q; d[i + 1] = Math.round((c[1] + th) / Q) * Q; d[i + 2] = Math.round((c[2] + th) / Q) * Q; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    site(g); containment(g); steamGen(g); vessel(g); core(g); rod(g); pellet(g); nucleus(g);
    bands(g); facts(g);
  }

  function site(g) {
    for (let i = 0; i < 70; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * 150; P(g, x, y, hash(i, 3) > 0.7 ? "#ffffff" : "#9aa0d8"); }
    // setting sun with retro stripes
    const sx = cx + W * 0.3;
    disc(g, sx, G - 4, 20, "#ffb05a"); disc(g, sx, G - 6, 15, "#ffd27a"); disc(g, sx - 3, G - 9, 7, "#fff0c0");
    for (const [y, h] of [[G - 14, 1], [G - 9, 2], [G - 4, 3]]) R(g, sx - 22, y, 44, h, "#e8735e");
    // sea
    for (let y = G; y < 300; y++) R(g, cx + 40, y, W, 1, `rgb(${ramp([[0, "#5662a8"], [0.3, "#2f3d82"], [1, "#121a40"]], (y - G) / 70).map(Math.round)})`);
    for (let y = G + 2; y < G + 30; y += 3) R(g, sx - 10 + ((y * 7) % 9), y, 14 - (y - G) / 3, 1, "#ffc477");
    // sand, dunes and shore
    for (let x = 0; x < W; x++) {
      const top = G + Math.round(Math.sin(x * 0.07) * 1.2), edge = cx + 66;
      for (let y = top; y < 300; y++) {
        if (x > edge - (y - G) * 0.45) break;
        const k = y - top + Math.sin(x * 0.09) * 3;
        R(g, x, y, 1, 1, k < 2 ? "#ffd08a" : k < 16 ? "#d98d54" : k < 34 ? "#a75f44" : k < 52 ? "#71393f" : "#4a2433");
      }
    }
    // power lines and pylons
    const pylon = (px) => {
      for (let i = 0; i < 40; i++) { P(g, px - 6 + i * 0.15, G - i, "#2a2050"); P(g, px + 6 - i * 0.15, G - i, "#2a2050"); if (i % 8 === 0) R(g, px - 6 + i * 0.15, G - i, 12 - i * 0.3, 1, "#2a2050"); }
      R(g, px - 9, G - 34, 18, 1, "#2a2050"); R(g, px - 7, G - 27, 14, 1, "#2a2050");
    };
    pylon(cx - 104); pylon(cx - 160);
    for (let x = cx - 260; x < cx - 60; x++) { const u = ((x - (cx - 260)) % 56) / 56; P(g, x, G - 34 + Math.round(Math.sin(u * Math.PI) * 5), "#3a2f60"); }
    // the plant
    R(g, cx - 64, G - 18, 114, 18, "#a7acd0"); R(g, cx - 64, G - 18, 114, 1, "#dfe2f5");
    for (let i = 0; i < 13; i++) R(g, cx - 59 + i * 8, G - 12, 3, 2, "#5f6590");
    R(g, cx + 50, G - 26, 42, 26, "#7b80aa"); R(g, cx + 50, G - 26, 42, 2, "#ffc93c");
    for (let i = 0; i < 4; i++) R(g, cx + 54 + i * 10, G - 18, 5, 3, "#4d527d");
    R(g, cx + 42, G - 62, 3, 44, "#c9cde6"); R(g, cx + 44, G - 62, 1, 44, "#8c91b4");
    const shade = (k) => (k < 3 ? "#6f7499" : k < 9 ? "#a3a8cb" : k < 17 ? "#eceef8" : k < 24 ? "#b9bdd9" : "#7d82a8");
    for (const x0 of [cx - 54, cx - 16]) {
      for (let k = 0; k < 30; k++) {
        R(g, x0 + k, G - 36, 1, 36, shade(k));
        const h = Math.round(Math.sqrt(Math.max(0, 15.2 * 15.2 - (k - 14.5) ** 2)));
        R(g, x0 + k, G - 36 - h, 1, h, shade(k));
      }
      R(g, x0, G - 30, 30, 1, "#8c91b4"); R(g, x0 + 11, G - 49, 4, 1, "#ffffff");
    }
    for (let x = cx - 96; x < cx + 100; x += 3) P(g, x, G - 2, "#3a2a48");
    // palms
    const palm = (px, s) => {
      for (let i = 0; i < 24 * s; i++) R(g, px + Math.round(Math.sin(i * 0.12) * 2), G - i, 2, 1, i % 4 ? "#4a3040" : "#5e3e50");
      const tx = px + Math.round(Math.sin(24 * s * 0.12) * 2), ty = G - Math.round(24 * s);
      for (const a of [-2.9, -2.4, -1.9, -1.2, -0.7, -0.25]) for (let k = 0; k < 13 * s; k++)
        R(g, tx + Math.cos(a) * k, ty + Math.sin(a) * k + k * k * 0.035, 2, 1, k % 3 ? "#2f6b4f" : "#1f4a3a");
    };
    palm(cx - 132, 1); palm(cx - 120, 0.8); palm(cx + 54, 0.9);
    text(g, "KHOR DUWAIHEEN - 2 X APR1400", cx - 4, G + 20, "#ffe6c0", "center");
  }

  function containment(g) {
    const T = TOP[1];
    for (const [x, flip] of [[cx - 150, false], [cx + 132, true]]) {
      R(g, x, T, 18, 340, "#5d628a"); R(g, x + (flip ? 13 : 2), T, 3, 340, "#7a7fa8"); R(g, x + (flip ? 4 : 11), T, 2, 340, "#474c74");
      for (let y = 6; y < 330; y += 12) { R(g, x + 6, T + y, 3, 3, "#2e3257"); R(g, x + 11, T + y + 6, 2, 2, "#363a62"); }
      R(g, flip ? x : x + 18, T, 1, 340, "#c9d3ff");
    }
    R(g, cx - 131, T + 26, 262, 5, "#e0b030"); for (let x = cx - 128; x < cx + 128; x += 8) R(g, x, T + 28, 4, 1, "#8a6a10");
    for (const lx of [cx - 80, cx, cx + 80]) {
      R(g, lx - 2, T + 31, 5, 2, "#fff6d0");
      for (let r = 0; r < 150; r += 2) R(g, lx - 2 - r * 0.35, T + 33 + r, 5 + r * 0.7, 2, "rgba(255,246,208,0.035)");
    }
    // the primary circuit in miniature
    const sg = (x) => { R(g, x - 8, T + 140, 16, 96, "#8a8fb8"); disc(g, x, T + 236, 8, "#8a8fb8"); R(g, x - 11, T + 110, 22, 36, "#a6abd2"); disc(g, x, T + 110, 11, "#a6abd2"); R(g, x - 6, T + 104, 3, 128, "#c4c8e6"); };
    sg(cx - 58); sg(cx + 58);
    for (const [y, c] of [[T + 205, "#ff7a59"], [T + 222, "#4fa3ff"]]) { R(g, cx - 50, y, 38, 4, c); R(g, cx + 12, y, 38, 4, c); R(g, cx - 50, y, 38, 1, "#ffffff55"); R(g, cx + 12, y, 38, 1, "#ffffff55"); }
    R(g, cx - 44, T + 216, 7, 12, "#646a96"); R(g, cx + 37, T + 216, 7, 12, "#646a96");
    R(g, cx - 12, T + 180, 24, 72, "#5c628f"); disc(g, cx, T + 252, 12, "#5c628f"); disc(g, cx, T + 180, 12, "#7c82b0"); R(g, cx - 8, T + 182, 3, 68, "#7c82b0");
    for (let i = 0; i < 5; i++) R(g, cx - 8 + i * 4, T + 158, 1, 14, "#9aa0c4");
    R(g, cx - 131, T + 284, 262, 4, "#2c3263"); for (let x = cx - 131; x < cx + 131; x += 4) R(g, x, T + 288, 1, 40, "#252a55");
  }

  function steamGen(g) {
    const T = TOP[2], lvl = T + 118;
    for (let y = T; y < T + 348; y++) {
      const ly = y - T, hw = ly < 90 ? 56 : ly < 110 ? Math.round(56 - (ly - 90) * 0.6) : 44;
      R(g, cx - hw + 4, y, 2 * hw - 8, 1, y > lvl ? "#1a2f6e" : "#16245a");
      R(g, cx - hw, y, 4, 1, "#8a90bb"); P(g, cx - hw + 1, y, "#c9cdee"); R(g, cx + hw - 4, y, 4, 1, "#5b6191");
    }
    for (const y of [T + 18, T + 34, T + 50]) { R(g, cx - 50, y, 100, 3, "#7c82b0"); for (let x = cx - 46; x < cx + 46; x += 8) R(g, x, y + 3, 2, 6, "#5f6590"); }
    R(g, cx - 43, lvl, 86, 1, "#6fb8ff");
    for (let i = 0; i < 9; i++) {
      const w = 6 + i * 4, top = T + 150 - i * 4, ccy = top + w;
      for (let a = 0; a <= 180; a += 2) {
        const r = (a * Math.PI) / 180, x = cx - Math.cos(r) * w, y = ccy - Math.sin(r) * w;
        P(g, x, y, `rgb(${mix(hex("#ff6a4d"), hex("#4fa3ff"), a / 180).map(Math.round)})`);
      }
      R(g, cx - w, ccy, 1, T + 300 - ccy, "#ff6a4d"); R(g, cx + w, ccy, 1, T + 300 - ccy, "#4fa3ff");
    }
    R(g, cx - 44, T + 300, 88, 6, "#8a8fb8"); R(g, cx - 40, T + 306, 40, 34, "#5a2238"); R(g, cx, T + 306, 40, 34, "#1d3a7a"); R(g, cx, T + 306, 1, 34, "#646a96");
    R(g, 0, T + 316, cx - 44, 8, "#ff7a59"); R(g, 0, T + 316, cx - 44, 1, "#ffc0a8"); R(g, cx + 44, T + 316, W, 8, "#4fa3ff"); R(g, cx + 44, T + 316, W, 1, "#c0e0ff");
    R(g, cx + 56, T + 6, W, 8, "#d6dcff"); R(g, cx + 56, T + 6, W, 1, "#ffffff");
  }

  function vessel(g) {
    const T = TOP[3], steel = ["#323659", "#3c4168", "#555a85", "#7c82ad", "#9ca2c8", "#b4b9dc", "#9ca2c8", "#7c82ad", "#666b96", "#555a85", "#4a4f78", "#3c4168"];
    R(g, cx - 50, T, 100, 250, "#0d2a66");
    for (let k = 0; k < 12; k++) { R(g, cx - 62 + k, T, 1, 250, steel[k]); R(g, cx + 61 - k, T, 1, 250, steel[k]); }
    for (let dy = 0; dy <= 62; dy++) {
      const ho = Math.round(Math.sqrt(62 * 62 - dy * dy)), hi = dy < 50 ? Math.round(Math.sqrt(50 * 50 - dy * dy)) : 0;
      R(g, cx - ho, T + 250 + dy, ho - hi, 1, steel[Math.min(11, Math.round((dy / 62) * 6) + 3)]);
      R(g, cx + hi, T + 250 + dy, ho - hi, 1, steel[Math.min(11, Math.round((dy / 62) * 6) + 3)]);
      if (hi) R(g, cx - hi, T + 250 + dy, hi * 2, 1, "#0d2a66");
    }
    R(g, cx - 50, T, 1, 250, "#e6ebff"); R(g, cx + 49, T, 1, 250, "#e6ebff");
    R(g, cx - 40, T, 2, 262, "#6f76a6"); R(g, cx + 38, T, 2, 262, "#6f76a6");
    for (let x = cx - 36; x <= cx + 34; x += 4) { R(g, x, T + 150, 2, 100, "#2b4a8f"); R(g, x, T + 150, 2, 2, "#8fc5ff"); }
    R(g, 0, T + 34, cx - 62, 14, "#7c82ad"); R(g, 0, T + 37, cx - 62, 8, "#4fa3ff"); R(g, cx + 62, T + 34, W, 14, "#7c82ad"); R(g, cx + 62, T + 37, W, 8, "#ff7a59");
  }

  function core(g) {
    const T = TOP[4], n = Math.ceil(W / 18) + 2, x0 = cx - Math.floor(n / 2) * 18 - 7;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 18;
      R(g, x, T, 14, 348, "#173a7a"); R(g, x, T, 1, 348, "#3c66b0"); R(g, x + 13, T, 1, 348, "#10285a");
      for (let k = 0; k < 4; k++) R(g, x + 2 + k * 3, T, 1, 348, "#5d8fd6");
      for (let j = 0; j < 7; j++) R(g, x - 1, T + 16 + j * 50, 16, 3, "#9aa6d6");
    }
  }

  function rod(g) {
    const T = TOP[5], clad = ["#6b7090", "#a9aed0", "#e3e6f5", "#c0c4dc", "#8a8fb0", "#6b7090"];
    for (let k = 0; k < 6; k++) { R(g, cx - 38 + k, T, 1, 348, clad[k]); R(g, cx + 32 + k, T, 1, 348, clad[k]); }
    R(g, cx - 32, T, 64, 348, "#120a16");
    const hot = ["#4a1418", "#7a2420", "#b0401f", "#e0682a", "#ff9a3c", "#ffc060"];
    for (let y = T + 3; y < T + 344; y += 27) for (let dx = -30; dx <= 30; dx++) {
      const c = hot[Math.min(5, Math.floor((1 - Math.abs(dx) / 31) * 6))], cut = Math.abs(dx) > 28 ? 1 : 0;
      R(g, cx + dx, y + cut, 1, 25 - cut * 2, c); P(g, cx + dx, y + cut, "#00000044"); P(g, cx + dx, y + 24 - cut, "#00000055");
    }
  }

  function pellet(g) {
    const T = TOP[6];
    for (let i = 0; i < 40; i++) { const x = hash(i, 61) * W, y = T + 10 + hash(i, 62) * 330, r = 1 + Math.round(hash(i, 63) * 2); disc(g, x, y, r + 1, "#ffd9a0"); disc(g, x, y, r, "#1a0608"); }
  }

  function nucleus(g) {
    const T = TOP[7];
    for (let i = 0; i < 90; i++) P(g, hash(i, 71) * W, T + hash(i, 72) * 460, hash(i, 73) > 0.8 ? "#c9c2ff" : "#4a3f8f");
    for (const r of [70, 100, 140]) ring(g, cx, T + 230, r, "#3a2f7a", 4);
  }

  const BANDS = [
    ["concrete", "PRESTRESSED CONCRETE 1.2 M + STEEL LINER", "CONCRETE 1.2 M + LINER"],
    ["shell", "STEAM GENERATOR SHELL - LOW-ALLOY STEEL", "STEAM GENERATOR SHELL"],
    ["thick", "SA-508 VESSEL WALL ~25 CM", "SA-508 STEEL ~25 CM"],
    ["barrel", "CORE BARREL - STAINLESS STEEL", "CORE BARREL"],
    ["zirc", "ZIRCONIUM-ALLOY CLADDING ~0.6 MM", "ZIRCONIUM CLADDING"],
    ["uo2", "INTO THE UO2 PELLET", "INTO THE PELLET"],
    ["cloud", "THROUGH THE ELECTRON CLOUD", "ELECTRON CLOUD"],
  ];
  function bands(g) {
    BANDS.forEach(([kind, long, short], i) => {
      const y = TOP[i + 1] - 12;
      for (let r = 0; r < 12; r++) for (let x = 0; x < W; x += 1) {
        let c;
        if (kind === "concrete") c = r === 11 ? "#c9d3ff" : hash(x, r + y) > 0.85 ? "#40446a" : "#6c7199";
        else if (kind === "shell") c = x % 6 < 3 ? "#5b6191" : "#8a90bb";
        else if (kind === "thick") c = ["#3c4168", "#555a85", "#7c82ad", "#9ca2c8", "#b4b9dc", "#c9cdee", "#b4b9dc", "#9ca2c8", "#7c82ad", "#555a85", "#3c4168", "#2c3058"][r];
        else if (kind === "barrel") c = (x + r) % 8 < 4 ? "#7c82b0" : "#5d6390";
        else if (kind === "zirc") c = ["#6b7090", "#8a8fb0", "#c0c4dc", "#e3e6f5", "#ffffff", "#e3e6f5", "#c0c4dc", "#a9aed0", "#8a8fb0", "#6b7090", "#555a78", "#454a68"][r];
        else if (kind === "uo2") c = ["#4a1418", "#7a2420", "#b0401f", "#e0682a", "#ff9a3c", "#ffc060", "#ffc060", "#ff9a3c", "#e0682a", "#b0401f", "#7a2420", "#4a1418"][r];
        else c = hash(x, r) > 0.9 ? "#8f86ff" : "#0b0b26";
        P(g, x, y + r, c);
      }
      g.font = "8px Silkscreen, monospace"; const label = g.measureText(long).width < W - 24 ? long : short, tw = g.measureText(label).width;
      R(g, cx - tw / 2 - 4, y + 1, tw + 8, 10, "rgba(5,7,26,.8)");
      text(g, label, cx, y + 2, "#ffffff", "center");
    });
  }

  const FACTS = [
    [TOP[1] + 70, "WALL: 1.2 M OF CONCRETE"], [TOP[1] + 250, "BUILT TO HOLD IF A PIPE BREAKS"],
    [TOP[2] + 70, "STEAM ~285 C, 6.9 MPA"], [TOP[2] + 230, "HEAT CROSSES ~1 MM ALLOY 690"],
    [TOP[3] + 70, "WATER 15.5 MPA, ~320 C"], [TOP[3] + 230, "STEEL WALL ~25 CM THICK"],
    [TOP[4] + 70, "241 FUEL ASSEMBLIES"], [TOP[4] + 230, "BLUE GLOW = CHERENKOV LIGHT"],
    [TOP[5] + 70, "CLADDING ~0.6 MM ZIRCONIUM"], [TOP[5] + 230, "PELLET CENTRE > 1,000 C"],
    [TOP[6] + 70, "UO2 MELTS AT ~2,865 C"], [TOP[6] + 230, "GRAINS ~10 MICROMETRES"],
    [TOP[7] + 70, "NUCLEUS ~15 FEMTOMETRES"], [TOP[7] + 330, "1 FISSION ~200 MEV"],
  ];
  function facts(g) { for (const [y, s] of FACTS) { for (let x = W - 12; x > W - 30; x -= 3) P(g, x, y + 4, "#ffffff66"); text(g, s, W - 34, y, "rgba(255,255,255,.55)", "right"); } }

  // ---------- moving things ----------
  const parts = [];
  function seedParts() {
    parts.length = 0;
    const add = (n, f) => { for (let i = 0; i < n; i++) parts.push(f(i)); };
    add(18, (i) => ({ k: "bub", L: 2, x: cx - 40 + hash(i, 5) * 80, y: TOP[2] + 120 + hash(i, 6) * 180, v: 10 + hash(i, 7) * 20 }));
    add(24, (i) => ({ k: "bub", L: 5, x: hash(i, 8) < 0.5 ? cx - 40 - hash(i, 9) * 80 : cx + 40 + hash(i, 9) * 80, y: TOP[5] + hash(i, 10) * 340, v: 14 + hash(i, 11) * 18 }));
    add(30, (i) => ({ k: "ember", L: 6, x: hash(i, 12) * W, y: TOP[6] + hash(i, 13) * 340, v: 4 + hash(i, 14) * 8 }));
    for (const L of [3, 4, 5]) add(6, (i) => ({ k: "n", L, x: hash(i + L * 9, 15) * W, y: TOP[L] + 20 + hash(i + L, 16) * 300, vx: (hash(i, 17) - 0.5) * 50, vy: (hash(i, 18) - 0.5) * 40 }));
    add(16, (i) => ({ k: "dust", L: 1, x: cx - 120 + hash(i, 19) * 240, y: TOP[1] + 40 + hash(i, 20) * 240, v: 2 + hash(i, 21) * 3 }));
  }

  function drawMoving(t, cam) {
    const vis = (L) => TOP[L] < cam + H && (L === 7 ? WORLD : TOP[L + 1]) > cam;
    const y0 = (L) => TOP[L] - cam;
    if (vis(0)) {
      for (let i = 0; i < 26; i++) if (Math.sin(t * 2 + i * 1.7) > 0.6) { const x = hash(i, 31) * W, y = hash(i, 32) * 140 - cam; P(ctx, x, y, "#ffffff"); P(ctx, x - 1, y, "#9aa0d8"); P(ctx, x + 1, y, "#9aa0d8"); P(ctx, x, y - 1, "#9aa0d8"); P(ctx, x, y + 1, "#9aa0d8"); }
      for (let i = 0; i < 4; i++) { // clouds
        const span = W + 80, x = ((hash(i, 33) * span + t * (3 + i)) % span) - 40, y = 40 + i * 32 - cam;
        R(ctx, x, y, 26, 3, "#4a3878"); R(ctx, x + 5, y - 3, 13, 3, "#5d4688"); R(ctx, x + 13, y - 5, 7, 2, "#7a5a98"); R(ctx, x + 2, y + 3, 30, 2, "#3b2d68");
      }
      for (let i = 0; i < 3; i++) { // gulls
        const span = W + 40, x = ((hash(i, 34) * span + t * (14 + i * 3)) % span) - 20, y = 120 + i * 14 + Math.sin(t * 2 + i) * 3 - cam, up = Math.floor(t * 4 + i) % 2;
        P(ctx, x, y + up, "#1a1430"); P(ctx, x + 1, y + 1 - up, "#1a1430"); P(ctx, x + 2, y + 2, "#1a1430"); P(ctx, x + 3, y + 1 - up, "#1a1430"); P(ctx, x + 4, y + up, "#1a1430");
      }
      if (Math.floor(t * 1.2) % 2) { P(ctx, cx + 43, G - 63 - cam, "#ff3b3b"); P(ctx, cx - 40, G - 52 - cam, "#ff3b3b"); P(ctx, cx - 2, G - 52 - cam, "#ff3b3b"); }
      for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { // waves
        const span = W - cx - 40, x = cx + 46 + ((k * 31 + r * 13 + t * (r % 2 ? 7 : -6)) % span + span) % span, y = G + 4 + r * 12 - cam;
        R(ctx, x, y, 5 - (r >> 1), 1, r < 2 ? "#a8c4ff" : "#6f86d8");
      }
    }
    if (vis(1)) {
      const T = y0(1), x = cx + Math.sin(t * 0.35) * 90;
      R(ctx, x - 8, T + 31, 16, 5, "#c99a20"); const len = 40 + Math.sin(t * 0.5) * 16; R(ctx, x, T + 36, 1, len, "#c9cde6"); R(ctx, x - 2, T + 36 + len, 5, 3, "#c9cde6");
      if (Math.floor(t * 3) % 2) { R(ctx, cx - 131, T + 120, 3, 3, "#ffb020"); R(ctx, cx + 128, T + 120, 3, 3, "#ffb020"); }
    }
    if (vis(2)) {
      const T = y0(2);
      for (let k = 0; k < 8; k++) R(ctx, cx + 60 + ((k * 37 + t * 60) % (W - cx)), T + 9, 6, 2, "#ffffff");
      for (let k = 0; k < 6; k++) { R(ctx, ((k * 41 + t * 30) % (cx - 44)), T + 319, 4, 2, "#ffd0c0"); R(ctx, cx + 44 + ((k * 41 + t * 30) % (W - cx - 44)), T + 319, 4, 2, "#d0e8ff"); }
    }
    if (vis(3)) {
      const T = y0(3);
      for (let k = 0; k < 9; k++) for (const x of [cx - 45, cx + 44]) { const y = T + ((k * 29 + t * 34) % 250); P(ctx, x - 2, y, "#9fd4ff"); P(ctx, x - 1, y + 1, "#9fd4ff"); P(ctx, x, y + 2, "#9fd4ff"); P(ctx, x + 1, y + 1, "#9fd4ff"); P(ctx, x + 2, y, "#9fd4ff"); }
      for (let k = 0; k < 4; k++) for (let x = cx - 24; x <= cx + 24; x += 12) { const y = T + 150 - ((k * 23 + t * 30) % 92); P(ctx, x - 2, y + 2, "#ffb0a0"); P(ctx, x - 1, y + 1, "#ffb0a0"); P(ctx, x, y, "#ffb0a0"); P(ctx, x + 1, y + 1, "#ffb0a0"); P(ctx, x + 2, y + 2, "#ffb0a0"); }
      ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 3); R(ctx, cx - 36, T + 150, 72, 100, "#3cc8ff"); ctx.globalAlpha = 1;
    }
    if (vis(4)) {
      const T = y0(4), n = Math.ceil(W / 18) + 2, x0 = cx - Math.floor(n / 2) * 18 - 7;
      for (let i = 1; i < n; i += 3) { const len = 90 + Math.round(40 * Math.sin(t * 0.4 + i)); R(ctx, x0 + i * 18 + 4, T, 6, len, "#262a45"); R(ctx, x0 + i * 18 + 4, T + len - 2, 6, 2, "#ffc93c"); }
      ctx.globalAlpha = 0.1 + 0.07 * Math.sin(t * 2.4); R(ctx, 0, Math.max(0, T), W, Math.min(H, 348), "#7fe6ff"); ctx.globalAlpha = 1;
      for (let k = 0; k < 14; k++) { const x = hash(k, Math.floor(t * 8)) * W, y = T + hash(Math.floor(t * 8), k) * 340; P(ctx, x, y, k % 2 ? "#ffffff" : "#a6f0ff"); }
      for (let s = 0; s < 2; s++) { // a school of neutrons swimming across
        const span = W + 60, bx = ((s * 97 + t * (18 + s * 6)) % span) - 30, by = T + 110 + s * 120 + Math.sin(t + s) * 10;
        for (let m = 0; m < 6; m++) { const x = bx - (m % 3) * 7 - (m > 2 ? 4 : 0), y = by + (m > 2 ? 6 : 0) + Math.sin(t * 4 + m) * 1.5; put(ctx, ball(1, NEUT), x, y); P(ctx, x - 3, y, "#ffffff44"); }
      }
    }
    if (vis(5)) { ctx.globalAlpha = 0.08 + 0.06 * Math.sin(t * 2); R(ctx, cx - 31, y0(5), 62, 348, "#ffd080"); ctx.globalAlpha = 1; }
    if (vis(6)) {
      const T = y0(6);
      const k = Math.floor(t / 0.7), ph = (t % 0.7) / 0.7, fx = hash(k, 41) * W, fy = T + 30 + hash(k, 42) * 290; // a fission spark
      if (ph < 0.15) { R(ctx, fx - 2, fy, 5, 1, "#ffffff"); R(ctx, fx, fy - 2, 1, 5, "#ffffff"); }
      else { const d = ph * 14; P(ctx, fx - d, fy - d * 0.3, "#ffe0a0"); P(ctx, fx + d, fy + d * 0.3, "#ffe0a0"); }
    }
    if (vis(7)) drawNucleus(ctx, cx, y0(7) + 230, 1, (t % 5) / 5);
    for (const p of parts) {
      if (!vis(p.L)) continue;
      const top = TOP[p.L], bot = TOP[p.L + 1] - 14;
      if (p.k === "bub") { p.y -= p.v * dt; if (p.y < top + (p.L === 2 ? 120 : 0)) p.y = bot - 30; const y = p.y - cam, x = p.x + Math.sin(t * 2 + p.v) * 1.5; P(ctx, x, y - 1, "#cfe9ff"); P(ctx, x - 1, y, "#cfe9ff"); P(ctx, x + 1, y, "#cfe9ff"); P(ctx, x, y + 1, "#8fb8e8"); }
      else if (p.k === "ember") { p.y -= p.v * dt; if (p.y < top) p.y = bot; P(ctx, p.x + Math.sin(t + p.v) * 2, p.y - cam, Math.sin(t * 5 + p.v) > 0 ? "#ffe0a0" : "#ff9a3c"); }
      else if (p.k === "dust") { p.y += p.v * dt; if (p.y > top + 280) p.y = top + 40; P(ctx, p.x + Math.sin(t * 0.7 + p.v) * 4, p.y - cam, "#fff6d0"); }
      else if (p.k === "n") {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < top + 10 || p.y > bot - 10) p.vy *= -1;
        const y = p.y - cam; put(ctx, ball(1, NEUT), p.x, y); P(ctx, p.x - Math.sign(p.vx) * 3, y - Math.sign(p.vy) * 2, "#ffffff55");
      }
    }
  }

  // A U-235 nucleus. p in 0..1: a neutron arrives (0-0.3), the nucleus wobbles (0.3-0.42), then splits (0.42-1).
  const NUC = (() => {
    const out = []; let n = 0;
    for (let ring = 0; ring < 5; ring++) {
      const count = ring === 0 ? 1 : ring * 6, rad = ring * 5.2;
      for (let k = 0; k < count; k++) { const a = (k / count) * Math.PI * 2 + ring * 0.5; out.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad, p: (n++ * 7) % 5 < 2 }); }
    }
    return out.sort((a, b) => a.y - b.y);
  })();
  function drawNucleus(g, x, y, s, p, noIncoming) {
    const r = Math.max(2, Math.round(2.6 * s)), pr = ball(r, PROTON), ne = ball(r, NEUT);
    if (!noIncoming && p < 0.3) { const k = p / 0.3, nx = x - 120 * s * (1 - k), ny = y - 30 * s * (1 - k); for (let i = 1; i < 6; i++) P(g, nx - i * 3 * s, ny - i * 0.75 * s, `rgba(160,220,255,${0.5 - i * 0.08})`); put(g, ball(Math.max(2, r - 1), ME), nx, ny); }
    let dx = 0, fade = 1;
    if (p >= 0.3 && p < 0.42) dx = Math.sin(((p - 0.3) / 0.12) * Math.PI) * 2 * s;
    if (p >= 0.42) { const k = (p - 0.42) / 0.58; dx = 3 * s + (1 - (1 - k) ** 3) * 110 * s; fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; }
    const wob = p >= 0.3 && p < 0.42 ? 1 + 0.15 * Math.sin(((p - 0.3) / 0.12) * Math.PI) : 1;
    g.globalAlpha = Math.max(0, fade);
    for (const q of NUC) { const side = q.x < 0 || (q.x === 0 && q.y < 0) ? -1 : 1; put(g, q.p ? pr : ne, x + q.x * s * wob + side * dx, y + q.y * s / wob + side * dx * 0.25); }
    g.globalAlpha = 1;
    if (p >= 0.42) {
      const k = (p - 0.42) / 0.58;
      if (k < 0.25) { g.globalAlpha = 1 - k / 0.25; disc(g, x, y, Math.round((10 + k * 60) * s), "#fff6c0"); g.globalAlpha = 1; }
      ring(g, x, y, Math.round(k * 160 * s), k < 0.6 ? "#ffc93c" : "#8f86ff", 2);
      for (const a of [-1.1, 2.1, 0.5]) { const d = k * 170 * s; put(g, ball(Math.max(2, r - 1), ME), x + Math.cos(a) * d, y + Math.sin(a) * d); }
      if (k > 0.15 && k < 0.85 && s >= 1) { text(g, "BA-141", x - dx, y - 14 * s, "#ffd0c8", "center"); text(g, "KR-92", x + dx, y + 10 * s, "#cfe0ff", "center"); }
    }
  }

  // ---------- the player's neutron ----------
  function drawMe(t, sx, sy, speed) {
    const spr = ball(4, ME);
    for (let i = S.trail.length - 1; i >= 0; i--) { const q = S.trail[i]; ctx.globalAlpha = (1 - i / S.trail.length) * 0.5; put(ctx, ball(Math.max(1, 3 - (i >> 2)), ME), sx, q - S.camI); }
    ctx.globalAlpha = 1;
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4); disc(ctx, sx, sy, 8, "#3cc8ff"); ctx.globalAlpha = 1;
    put(ctx, spr, sx, sy);
    for (let k = 0; k < 2; k++) { const a = t * 3 + k * Math.PI; P(ctx, sx + Math.cos(a) * 8, sy + Math.sin(a) * 3, "#ffffff"); }
    if (speed > 40) for (let k = 0; k < 4; k++) R(ctx, sx - 6 + k * 4, sy - 10 - ((t * 200 + k * 7) % 16), 1, 5, "#a6f0ff");
  }

  // ---------- the depth ruler on the right ----------
  const NAMES = ["SITE", "CONTAINMENT", "STEAM GEN", "VESSEL", "CORE", "FUEL ROD", "PELLET", "NUCLEUS"];
  // A gauge of the whole reactor: SITE at the top, NUCLEUS at the bottom. The YOU marker slides down as you dive.
  function drawRuler(t) {
    const x = W - 6, y0 = Math.round((innerWidth <= 600 ? 124 : 96) / PX), y1 = H - 8;
    const top = 150, bot = WORLD - 140, at = (d) => Math.round(y0 + Math.max(0, Math.min(1, (d - top) / (bot - top))) * (y1 - y0));
    const you = at(S.depth);
    R(ctx, x, y0, 1, y1 - y0, "rgba(255,255,255,.28)");
    R(ctx, x - 1, y0, 3, you - y0, "#3cc8ff");
    for (let k = 0; k <= 20; k++) { const y = Math.round(y0 + (k / 20) * (y1 - y0)); R(ctx, x - 2, y, 2, 1, "rgba(255,255,255,.4)"); }
    TOP.forEach((ty, i) => {
      const y = i ? at(ty) : y0, past = S.depth >= ty;
      R(ctx, x - 6, y, 6, 1, past ? "#3cc8ff" : "#ffffffaa");
      if (Math.abs(y - you) > 7) text(ctx, NAMES[i], x - 9, y - 4, past ? "rgba(166,240,255,.9)" : "rgba(255,255,255,.6)", "right");
    });
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5); disc(ctx, x, you, 4, "#3cc8ff"); ctx.globalAlpha = 1;
    R(ctx, x - 2, you - 2, 5, 5, "#ffffff"); R(ctx, x - 1, you - 1, 3, 3, "#3cc8ff");
    ctx.font = "8px Silkscreen, monospace"; const w = Math.ceil(ctx.measureText("YOU").width) + 5;
    R(ctx, x - 7 - w, you - 5, w, 10, "#3cc8ff"); P(ctx, x - 7, you - 1, "#3cc8ff"); R(ctx, x - 7, you - 1, 2, 3, "#3cc8ff");
    ctx.fillStyle = "#05071a"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("YOU", x - 4 - w, you - 4);
  }

  // ---------- tier creatures shown with the result ----------
  function drawTier(id, x, y, t) {
    if (id === "background") { for (let k = 0; k < 7; k++) { const a = t * 1.2 + k * 0.9, r = 8 + (k % 3) * 5; P(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, k % 2 ? "#c9cfee" : "#ffffff"); } for (let i = 0; i < 18; i++) P(ctx, x - 24 + ((i * 3 + t * 40) % 48), y + Math.round(Math.sin(i * 1.3 + t * 6) * 2) - 12, "#ffe680"); }
    else if (id === "stable") { put(ctx, ball(5, ["#1f6b3a", "#7fe08a", "#e8ffe8"]), x, y); for (let k = 0; k < 2; k++) { const a = t * (2 + k) + k * 2; for (let j = 0; j < 4; j++) { ctx.globalAlpha = 1 - j * 0.25; P(ctx, x + Math.cos(a - j * 0.15) * 18, y + Math.sin(a - j * 0.15) * (6 + k * 3) * (k ? -1 : 1), "#e8ffe8"); } } ctx.globalAlpha = 1; }
    else if (id === "enriched") { ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 4); disc(ctx, x, y, 14, "#3cc8ff"); ctx.globalAlpha = 1; for (let dx = -6; dx <= 6; dx++) R(ctx, x + dx, y - 8, 1, 16, ["#4a1418", "#b0401f", "#e0682a", "#ff9a3c", "#ffc060"][Math.min(4, Math.floor((1 - Math.abs(dx) / 7) * 5))]); for (let k = 0; k < 4; k++) { const a = t * 2 + k * 1.6; P(ctx, x + Math.cos(a) * 16, y + Math.sin(a) * 16, "#ffffff"); } }
    else if (id === "fissile") { const w = 1 + 0.08 * Math.sin(t * 9); for (const q of NUC.slice(0, 19)) put(ctx, ball(2, q.p ? ["#4a2a8f", "#b18cff", "#ffffff"] : NEUT), x + q.x * 0.8 * w, y + q.y * 0.8 / w); const a = t * 3; put(ctx, ball(2, ME), x + Math.cos(a) * 20, y + Math.sin(a) * 9); }
    else if (id === "critical") { const k = (t * 1.3) % 3, i = Math.floor(k), f = k - i; for (let j = 0; j < 3; j++) { const hx = x - 26 + j * 26; if (j === i && f < 0.25) { ctx.globalAlpha = 0.7; disc(ctx, hx, y, 9, "#fff6c0"); ctx.globalAlpha = 1; } put(ctx, ball(4, PROTON), hx, y); } if (i < 2) put(ctx, ball(2, ME), x - 26 + i * 26 + f * 26, y - Math.sin(f * Math.PI) * 10); }
    else if (id === "fission") { const k = (t % 2) / 2; put(ctx, ball(4, PROTON), x - 8 - k * 16, y - 2 - k * 4); put(ctx, ball(3, NEUT), x + 8 + k * 16, y + 2 + k * 4); ring(ctx, x, y, Math.round(k * 26), "#ffc93c", 2); for (let j = 0; j < 8; j++) { const a = j * 0.8 + t; P(ctx, x + Math.cos(a) * (12 + k * 18), y + Math.sin(a) * (12 + k * 18), "#ffffff"); } }
    else if (id === "miss") { const d = Math.min(1, t * 3); ctx.globalAlpha = 0.3; disc(ctx, x, y + 6, 12, "#ff5b6e"); ctx.globalAlpha = 1; for (let j = 0; j < 22; j++) R(ctx, x - 4, y - 30 + d * 18 + j, 8, 1, Math.floor(j / 3) % 2 ? "#262a45" : "#ffc93c"); if (Math.floor(t * 4) % 2) { R(ctx, x + 12, y - 6, 2, 7, "#ff5b6e"); R(ctx, x + 12, y + 3, 2, 2, "#ff5b6e"); } }
  }

  // ---------- the FISSION cutscene: a neutron leaves the plant and splits a nucleus ----------
  function drawCut(t) {
    const c = S.cut, e = t - c.t0, D = 3.1;
    if (e > D) { S.cut = null; c.done && c.done(); return; }
    const a = e < 0.3 ? e / 0.3 : e > D - 0.35 ? (D - e) / 0.35 : 1;
    ctx.globalAlpha = 0.88 * a; R(ctx, 0, 0, W, H, "#03040f"); ctx.globalAlpha = a;
    const s = Math.max(1, Math.floor(Math.min(W, H) / 95)), px = Math.max(42, Math.round(W * 0.2)), py = Math.round(H * 0.22), nx = Math.round(W * 0.6), ny = Math.round(H * 0.52);
    // the plant, small
    R(ctx, px - 22, py, 44, 6, "#a7acd0"); for (const dx of [-14, 2]) { R(ctx, px + dx, py - 8, 12, 8, "#e5e7f4"); disc(ctx, px + dx + 6, py - 8, 6, "#e5e7f4"); R(ctx, px + dx, py - 8, 12, 1, "#e5e7f4"); }
    R(ctx, px - 30, py + 6, 60, 2, "#d98d54"); text(ctx, "KHOR DUWAIHEEN", px, py + 10, "#ffe6c0", "center");
    const p = e < 1.15 ? 0.29 : e < 1.45 ? 0.3 + ((e - 1.15) / 0.3) * 0.12 : Math.min(1, 0.42 + ((e - 1.45) / 1.45) * 0.58);
    drawNucleus(ctx, nx, ny, s, p, true);
    if (e > 0.3 && e < 1.15) { // the neutron's flight
      const k = (e - 0.3) / 0.85, ease = k * k * (3 - 2 * k), bx = (u) => (1 - u) ** 2 * (px - 4) + 2 * (1 - u) * u * (px + W * 0.15) + u * u * nx, by = (u) => (1 - u) ** 2 * (py - 14) + 2 * (1 - u) * u * (py - H * 0.2) + u * u * ny;
      for (let i = 0; i < 14; i++) { const u = Math.max(0, ease - i * 0.02); ctx.globalAlpha = a * (1 - i / 14) * 0.7; P(ctx, bx(u), by(u), i < 4 ? "#ffffff" : "#3cc8ff"); P(ctx, bx(u) + 1, by(u), "#3cc8ff"); }
      ctx.globalAlpha = a; put(ctx, ball(Math.max(2, s + 1), ME), bx(ease), by(ease));
      text(ctx, "NEUTRON", bx(ease), by(ease) - 14, "#a6f0ff", "center");
    }
    if (e > 1.45 && e < 1.62) { ctx.globalAlpha = (1 - (e - 1.45) / 0.17) * 0.85; R(ctx, 0, 0, W, H, "#fff6e0"); }
    ctx.globalAlpha = a;
    if (e > 1.6) text(ctx, "+200 MEV", nx, ny + 34 * s, "#ffc93c", "center", s >= 2 ? 16 : 8);
    ctx.globalAlpha = 1;
  }

  // ---------- main loop ----------
  let dt = 0;
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000; dt = Math.min(0.05, t - last || 0); last = t;
    if (!ready) return;
    let speed = 0;
    if (S.dur) {
      const k = Math.min(1, (now - S.t0) / S.dur), prev = S.depth;
      S.depth = S.from + (S.to - S.from) * ease(k); speed = (S.depth - prev) / Math.max(dt, 0.001);
      if (k >= 1) S.dur = 0;
    }
    const meY = Math.round(H * (S.mode === "title" ? 0.55 : 0.42));
    const cam = Math.max(0, Math.min(WORLD - H, S.depth - meY)); S.camI = Math.round(cam);
    if (speed > 30) { S.trail.unshift(S.depth); if (S.trail.length > 16) S.trail.pop(); } else if (S.trail.length) S.trail.pop();
    ctx.save();
    if (now < S.shake) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
    ctx.drawImage(bg, 0, S.camI, W, H, 0, 0, W, H);
    if (!reduced) drawMoving(t, S.camI);
    if (speed > 30) for (let k = 0; k < 26; k++) { const x = hash(k, 77) * W, y = ((hash(k, 78) * H - t * speed * 0.9) % H + H) % H, l = Math.min(26, speed / 20); R(ctx, x, y, 1, l, "rgba(220,240,255,.35)"); }
    if (S.landing) {
      const L = S.landing, y = L.y - S.camI, e = t - L.t0, a = Math.min(1, e * 2);
      ctx.globalAlpha = a * 0.8; for (let x = Math.round(W * 0.06); x < W - 14; x += 4) R(ctx, x, y, 2, 1, L.color); ctx.globalAlpha = a;
      text(ctx, L.label, Math.max(12, Math.round(W * 0.12)) + 14, y - 12, L.color, "left"); ctx.globalAlpha = 1;
    }
    const sx = Math.max(12, Math.round(W * 0.12)), sy = Math.round(S.depth - S.camI + (speed > 30 ? 0 : Math.sin(t * 2) * 2));
    drawMe(t, sx, sy, speed);
    if (S.mode !== "title") drawRuler(t);
    if (S.tier && S.anchor && !S.cut) {
      const r = S.anchor.getBoundingClientRect();
      if (r.height) drawTier(S.tier, Math.round((r.left + r.width / 2) / PX), Math.round(r.top / PX) - 20, t - S.tierT);
    }
    if (S.cut) drawCut(t);
    ctx.restore();
  }

  function size() {
    PX = Math.max(2, Math.min(5, Math.floor(Math.min(innerWidth / 300, innerHeight / 215))));
    W = Math.ceil(innerWidth / PX); H = Math.ceil(innerHeight / PX); cx = Math.round(W / 2);
    cv.width = W; cv.height = H; cv.style.width = W * PX + "px"; cv.style.height = H * PX + "px";
    ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false;
    buildWorld(); seedParts();
  }

  // ---------- public ----------
  // Layer 0 is the plant site; layers 1-7 are reached one per prompt. frac (0-1) is how far into the layer.
  function depthOf(layer, frac) {
    if (layer <= 0) return 150;
    const top = TOP[layer], bot = layer + 1 < TOP.length ? TOP[layer + 1] : WORLD - 140;
    return top + 46 + Math.max(0, Math.min(1, frac)) * (bot - top - 86);
  }
  return {
    init(canvas) {
      cv = canvas;
      const go = () => { if (ready) return; size(); ready = true; };
      Promise.race([document.fonts.load("8px Silkscreen"), new Promise((r) => setTimeout(r, 1500))]).then(go, go);
      let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => ready && size(), 150); });
      requestAnimationFrame(frame);
    },
    mode(m) { S.mode = m; },
    // Move the neutron into a layer, frac of the way down it. Returns the dive time in ms.
    dive(layer, frac, instant) {
      const to = depthOf(layer, frac);
      if (instant || reduced) { S.depth = S.to = to; S.dur = 0; return 0; }
      S.from = S.depth; S.to = to; S.t0 = performance.now(); S.dur = Math.round(900 + Math.min(2100, Math.abs(to - S.from) * 3.5));
      return S.dur;
    },
    land(label, color) { S.landing = { y: S.to, label, color, t0: performance.now() / 1000 }; },
    clearLanding() { S.landing = null; },
    tier(id, el) { S.tier = id; S.anchor = el; S.tierT = performance.now() / 1000; },
    fission(done) { if (reduced) return done(); S.cut = { t0: performance.now() / 1000, done }; setTimeout(() => { S.shake = performance.now() + 380; }, 1450); },
    TOP,
  };
})();

// ---------- sound, made in code with Web Audio ----------
const SOUND = (() => {
  const s = { ctx: null, on: true };
  function ac() {
    if (!s.on) return null;
    if (!s.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; s.ctx = new A(); }
    if (s.ctx.state === "suspended") s.ctx.resume();
    return s.ctx;
  }
  const noise = (a, dur) => { const b = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = a.createBufferSource(); n.buffer = b; return n; };
  function tone(f, t, dur, type = "square", vol = 0.06, slide) {
    const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), st = a.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, st); if (slide) o.frequency.exponentialRampToValueAtTime(slide, st + dur);
    g.gain.setValueAtTime(vol, st); g.gain.exponentialRampToValueAtTime(0.0001, st + dur); o.connect(g).connect(a.destination); o.start(st); o.stop(st + dur + 0.02);
  }
  return {
    s,
    unlock: ac,
    click(vol = 0.22) { const a = ac(); if (!a) return; const t = a.currentTime, n = noise(a, 0.012), f = a.createBiquadFilter(), g = a.createGain(); f.type = "highpass"; f.frequency.value = 2500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012); n.connect(f).connect(g).connect(a.destination); n.start(t); },
    dive(ms) { tone(520, 0, ms / 1000, "square", 0.04, 70); for (let i = 0; i < 12; i++) setTimeout(() => this.click(0.1 + Math.random() * 0.1), Math.random() * ms); },
    tier(level) { // 8-bit jingle: rarer = longer and higher
      if (level <= 0) { tone(196, 0, 0.18, "square", 0.06); tone(147, 0.18, 0.3, "square", 0.06); return; }
      [262, 330, 392, 523, 659, 784].slice(0, level).forEach((f, i) => tone(f, i * 0.08, 0.14, "square", 0.05));
      tone([262, 330, 392, 523, 659, 1047][level - 1] * 2, level * 0.08, 0.35, "triangle", 0.07);
    },
    boom() { const a = ac(); if (!a) return; const t = a.currentTime, n = noise(a, 1.2), f = a.createBiquadFilter(), g = a.createGain(); f.type = "lowpass"; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(60, t + 1.1); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2); n.connect(f).connect(g).connect(a.destination); n.start(t); tone(90, 0, 0.6, "sine", 0.3, 40); },
    zap() { tone(1400, 0, 0.6, "square", 0.04, 300); },
    buzz() { tone(110, 0, 0.18, "square", 0.06); },
  };
})();

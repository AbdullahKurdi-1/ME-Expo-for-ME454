"use strict";
// The live day: runs the grid in real time, draws the supply stack, handles the storage button.
const DAY = (() => {
  const $ = (id) => document.getElementById(id);
  const { C } = SIM;
  const COL = { N: "#3cc8ff", W: "#3ee08f", Sd: "#ffc93c", dis: "#b9c3ef", gas: "#8f86ff", oil: "#ff8f3c", un: "#ff6b5e" };
  const SEC_PER_HOUR = 1.25;
  let d = null, holding = false, speed = 1, acc = 0, last = 0, raf = 0, onEnd = null, pauseUntil = 0, missed = 0;

  const hhmm = (h) => {
    const m = Math.round(h * 60) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  };

  function start(day, cb) {
    d = day; onEnd = cb; acc = 0; missed = 0; holding = false;
    $("d-event").textContent = d.ev.name;
    $("d-eventtext").textContent = d.ev.text;
    $("d-banner").style.setProperty("--ev", d.evKey === "clear" ? "#ffc93c" : "#ff6b5e");
    $("save").disabled = false;
    $("hold").disabled = d.f.gwh <= 0;
    setHold(false);
    paint(null);
    say(d.f.gwh > 0 ? "Batteries fill from solar by day. Save them for the night." : "Here comes the sun. Watch the evening.", "tip");
    pauseUntil = performance.now() + 1800;
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function stop() { cancelAnimationFrame(raf); d = null; setHold(false); }

  function loop(now) {
    if (!d) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (now >= pauseUntil && !document.hidden) {
      acc += (dt * speed * C.steps) / SEC_PER_HOUR;
      let row = null;
      while (acc >= 1 && !SIM.done(d)) {
        acc -= 1;
        const sf = SIM.shortfall(d);
        row = SIM.step(d, holding);
        if (sf > 0.05 && row.un > 0.05 && !holding && row.stored > 0.5) missed++;
      }
      if (row) paint(row);
    }
    if (SIM.done(d)) {
      const day = d;
      day.missed = missed;
      stop();
      onEnd(day);
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  function setHold(on) {
    holding = !!on && !!d && d.f.gwh > 0;
    $("hold").classList.toggle("on", holding);
  }

  function say(text, kind) {
    const a = $("alert");
    if (a.textContent !== text) a.textContent = text;
    a.className = "alert" + (kind ? " " + kind : "");
  }

  function paint(row) {
    draw();
    const map = $("map"), h = SIM.clock(d.t);
    $("clock").textContent = hhmm(h);
    const s = Math.sin((Math.PI * (h - 6)) / 12);
    const dark = s > 0.12 ? 0 : s > -0.12 ? (0.12 - s) / 0.24 : 1;
    $("night").style.opacity = (0.55 * dark).toFixed(2);
    map.classList.toggle("lit", dark > 0.3);
    map.classList.toggle("dark", !!row && row.un > 0.05);
    const f = d.f;
    $("hold-fill").style.width = f.gwh ? (100 * d.stored) / f.gwh + "%" : "0";
    $("hold-text").textContent = f.gwh ? d.stored.toFixed(0) + " of " + f.gwh + " GWh stored" : "No batteries built";
    if (!row) {
      for (const id of ["r-demand", "r-clean", "r-oil"]) $(id).textContent = "–";
      $("r-un").textContent = "0 GWh";
      return;
    }
    const clean = row.N + row.W + row.S - row.ch - row.curt + row.dis;
    $("r-demand").textContent = row.D.toFixed(0) + " GW";
    $("r-clean").textContent = clean.toFixed(1) + " GW";
    $("r-oil").textContent = row.oil.toFixed(1) + " GW";
    $("r-un").textContent = d.tot.un.toFixed(1) + " GWh";
    $("r-un").style.color = d.tot.un > 0.05 ? "#ff6b5e" : "";
    if (SIM.done(d)) return;
    const sf = SIM.shortfall(d);
    if (row.un > 0.05 && (holding || d.stored < 0.5) && d.drLeft <= 0) say("BLACKOUT! Cities are going dark.", "warn");
    else if (sf > 0.05 && d.stored > 0.5 && !holding) say("Shortfall! HOLD to release storage.", "warn");
    else if (sf > 0.05 && d.drLeft > 0) say("Shortfall! Tap SAVE POWER.", "warn");
    else if (row.un > 0.05) say("BLACKOUT! Not enough power.", "warn");
    else if (holding && d.stored < 0.5) say("Storage is empty.", "tip");
    else if (row.S === 0 && d.t > 11 && d.stored > 0.5 && row.oil > 0.5 && !holding) say("Sun’s down. Release storage to burn less oil.", "tip");
    else if (row.ch > 0.1) say("Charging batteries from solar…", "tip");
    else if (holding) say("Releasing storage.", "ok");
    else say(row.S > 0 ? "Grid stable. Sunset is at 18:00." : "Grid stable.", "ok");
  }

  function draw() {
    const cv = $("chart"), W = cv.clientWidth, H = cv.clientHeight, r = window.devicePixelRatio || 1;
    if (!W || !H || !d) return;
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    const g = cv.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, W, H);
    const L = 30, R = 6, T = 8, B = 18, max = 80;
    const x = (t) => L + ((W - L - R) * t) / 24, y = (v) => T + (H - T - B) * (1 - v / max);
    g.fillStyle = "#0a0d26";
    g.fillRect(x(12), T, x(24) - x(12), H - T - B);                      // 18:00 to 06:00
    g.font = "10px JetBrains, monospace";
    g.fillStyle = "#a3abd0";
    g.strokeStyle = "#2a2f55";
    g.lineWidth = 1;
    for (let v = 0; v <= max; v += 20) {
      g.beginPath(); g.moveTo(L, y(v) + 0.5); g.lineTo(W - R, y(v) + 0.5); g.stroke();
      g.fillText(String(v), 4, y(v) + 3);
    }
    g.fillText("GW", 4, H - 5);
    for (const t of W < 380 ? [0, 12, 24] : [0, 6, 12, 18, 24]) g.fillText(hhmm(SIM.clock(t)), Math.min(W - 34, Math.max(L - 4, x(t) - 15)), H - 5);
    const bw = (W - L - R) / (24 * C.steps) + 0.6;
    for (const q of d.rows) {
      const vals = { N: q.N, W: q.W, Sd: Math.max(0, q.S - q.ch - q.curt), dis: q.dis, gas: q.gas, oil: q.oil, un: q.un };
      let base = 0;
      for (const k of ["N", "W", "Sd", "dis", "gas", "oil", "un"]) {
        const v = vals[k];
        if (v <= 0.01) continue;
        g.fillStyle = COL[k];
        g.fillRect(x(q.t), y(base + v), bw, y(base) - y(base + v));
        base += v;
      }
    }
    // fossil ceiling: above this line only clean power can keep the lights on
    const cap = C.gas + C.oil[d.round];
    g.setLineDash([5, 4]); g.strokeStyle = "#ff8f3c"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L, y(cap)); g.lineTo(W - R, y(cap)); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#ffb27a";
    g.fillText("gas + oil limit " + cap + " GW", L + 4, y(cap) - 4);
    // demand: solid so far, dotted forecast ahead
    g.strokeStyle = "#eef1ff"; g.lineWidth = 2;
    g.beginPath();
    d.rows.forEach((q, i) => (i ? g.lineTo(x(q.t + 0.125), y(q.D)) : g.moveTo(x(q.t), y(q.D))));
    g.stroke();
    g.setLineDash([2, 4]); g.lineWidth = 1.5; g.beginPath();
    for (let t = d.t; t <= 24.001; t += 0.25) {
      const v = SIM.demandAt(SIM.clock(t)) * (d.ev.demand || 1);
      t === d.t ? g.moveTo(x(t), y(v)) : g.lineTo(x(t), y(v));
    }
    g.stroke(); g.setLineDash([]);
    g.fillStyle = "#eef1ff";
    g.fillText("demand", x(Math.min(21, d.t + 0.5)), y(SIM.demandAt(SIM.clock(Math.min(21, d.t + 0.5)))) - 7);
    // now marker with sun or moon
    const h = SIM.clock(d.t), nx = x(d.t);
    g.fillStyle = "#eef1ff55"; g.fillRect(nx, T, 1, H - T - B);
    g.fillStyle = h >= 6 && h < 18 ? "#ffc93c" : "#d8ddff";
    g.fillRect(nx - 4, T, 8, 8);
  }

  // controls
  const hold = $("hold");
  hold.addEventListener("pointerdown", (e) => { e.preventDefault(); hold.setPointerCapture?.(e.pointerId); setHold(true); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) hold.addEventListener(ev, () => setHold(false));
  hold.addEventListener("contextmenu", (e) => e.preventDefault());
  hold.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); setHold(true); } });
  hold.addEventListener("keyup", (e) => { if (e.key === "Enter") setHold(false); });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && d) { e.preventDefault(); if (!e.repeat) setHold(true); }
  });
  document.addEventListener("keyup", (e) => { if (e.code === "Space" && d) { e.preventDefault(); setHold(false); } });
  $("save").addEventListener("click", () => {
    if (d && SIM.saveDemand(d)) { $("save").disabled = true; say("Citizens are saving power for 2 hours.", "ok"); }
  });
  $("speed").addEventListener("click", () => {
    speed = speed === 1 ? 2 : 1;
    $("speed").textContent = "SPEED " + speed + "×";
  });
  new ResizeObserver(() => d && draw()).observe($("chart").parentElement);

  return { start, stop, hhmm };
})();

"use strict";
// Core Dive game flow: title → 7 prompts (answer, dive, reveal) → results.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pct = (x) => (x >= 0.1 ? Math.round(x * 100) : x >= 0.01 ? (x * 100).toFixed(1) : (x * 100).toFixed(2)).toString().replace(/\.0+$/, "") + "%";
  const store = {
    get(k, d) { try { const v = localStorage.getItem("coredive." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("coredive." + k, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  const world = $("world"), stage = $("stage");
  SCENE.build(world);
  SCENE.fxInit($("fx"));
  SCENE.snd.on = store.get("sound", true);

  const G = { mode: "daily", day: CD.dayNumber(), rounds: [], i: 0, score: 0, results: [], left: 0, timer: 0, pending: null, busy: false };

  // ---------- layout: sections are one screen tall; the camera moves the world ----------
  let H = innerHeight, BAND = 84;
  function layout() {
    H = innerHeight; BAND = Math.round(Math.max(64, Math.min(96, H * 0.1)));
    document.documentElement.style.setProperty("--H", H + "px");
    document.documentElement.style.setProperty("--band", BAND + "px");
    camera(CD.depthOf(G.score), true);
  }
  function camera(depth, instant) {
    const i = Math.floor(depth), y = i * (H + BAND) + (depth - i) * H;
    world.style.transition = instant ? "none" : "";
    world.style.transform = `translate3d(0,${-y}px,0)`;
    // depth gauge: "YOU" marker
    $("gauge").style.setProperty("--you", (depth / (CD.LAYERS.length - 1)) * 100 + "%");
  }
  addEventListener("resize", layout);

  // gauge ticks
  $("gauge").querySelector(".track").innerHTML = CD.LAYERS.map((l, i) =>
    `<span style="top:${(i / (CD.LAYERS.length - 1)) * 100}%">${l.short}</span>`).join("");

  // tier table in "how it works"
  $("tierTable").innerHTML = "<tr><th>Tier</th><th>Share of people</th><th>Points</th></tr>" +
    CD.TIERS.slice().reverse().map((t, k, a) => `<tr><td style="color:${t.color}">${t.name}</td><td>${k === 0 ? pct(t.min) + " or more" : k === a.length - 1 ? "under " + pct(a[k - 1].min) : pct(t.min) + " to " + pct(a[k - 1].min)}</td><td>${t.pts}</td></tr>`).join("") +
    `<tr><td style="color:${CD.MISS.color}">SCRAM</td><td>time runs out</td><td>0</td></tr>`;

  // ---------- screens ----------
  const screens = ["title", "play", "reveal", "end"];
  function show(name) {
    for (const s of screens) $(s).hidden = s !== name;
    $("hud").hidden = name === "title";
    document.body.dataset.screen = name;
  }

  function hud() {
    const L = CD.LAYERS[CD.layerOf(G.score)];
    $("hLayer").textContent = L.name;
    $("hScale").textContent = "scale " + L.scale;
    $("hScore").textContent = G.score;
    $("hRound").textContent = `PROMPT ${Math.min(G.i + 1, CD.ROUNDS)} OF ${CD.ROUNDS}`;
    $("pips").innerHTML = Array.from({ length: CD.ROUNDS }, (_, k) => {
      const r = G.results[k];
      return `<i class="${k === G.i && !r ? "now" : ""}" style="${r ? "background:" + r.tier.color : ""}"></i>`;
    }).join("");
  }

  function setMute(on) {
    SCENE.snd.on = on; store.set("sound", on);
    $("mute").textContent = on ? "🔊" : "🔈";
    $("mute").setAttribute("aria-label", on ? "Sound on" : "Sound off");
    $("mute").setAttribute("aria-pressed", String(!on));
  }
  setMute(SCENE.snd.on);
  $("mute").onclick = () => setMute(!SCENE.snd.on);

  // ---------- a game ----------
  function start(mode) {
    SCENE.audio();
    G.mode = mode; G.day = CD.dayNumber(); G.i = 0; G.score = 0; G.results = [];
    const recent = store.get("recent", []);
    const idx = mode === "daily" ? CD.pick(CD.ROUNDS, G.day * 7919) : CD.pick(CD.ROUNDS, (Math.random() * 1e9) | 0, recent);
    if (mode === "free") store.set("recent", idx);
    G.rounds = idx.map((k) => CD.prep(CD.BANK[k]));
    SCENE.fxSet(0); camera(0);
    document.body.dataset.layer = 0;
    ask();
  }

  function ask() {
    const P = G.rounds[G.i];
    G.pending = null; G.busy = false;
    $("pNum").textContent = `PROMPT ${G.i + 1} OF ${CD.ROUNDS}`;
    $("pQ").textContent = P.q;
    $("pTag").textContent = "· " + P.tag;
    $("msg").textContent = ""; $("msg").className = "msg";
    const inp = $("ans"); inp.value = ""; inp.disabled = false; $("go").disabled = false;
    show("play"); hud();
    inp.focus({ preventScroll: true });
    G.left = CD.TIME; G.end = performance.now() + CD.TIME * 1000;
    clearInterval(G.timer);
    G.timer = setInterval(tickTimer, 100);
    tickTimer();
  }

  let lastSec = 99;
  function tickTimer() {
    G.left = Math.max(0, (G.end - performance.now()) / 1000);
    const s = Math.ceil(G.left);
    $("tNum").textContent = s;
    $("tRing").style.strokeDashoffset = String(119.4 * (1 - G.left / CD.TIME));
    $("form").classList.toggle("hurry", G.left <= 5);
    if (s !== lastSec && s <= 8 && s > 0) { lastSec = s; for (let k = 0; k < 9 - s; k++) setTimeout(() => SCENE.click(0.2), Math.random() * 700); }
    lastSec = s;
    if (G.left <= 0) {
      clearInterval(G.timer);
      // A typed answer that matches exactly still counts when the clock runs out.
      const j = CD.judge(G.rounds[G.i], $("ans").value);
      finish(j.kind === "hit" ? j.x : null);
    }
  }

  function say(text, cls) { const m = $("msg"); m.innerHTML = text; m.className = "msg " + (cls || ""); }
  function penalty() {
    G.end -= 2000;
    const f = $("form"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    SCENE.buzz();
  }

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (G.busy) return;
    const P = G.rounds[G.i], inp = $("ans"), text = inp.value;
    let j = CD.judge(P, text);
    if (j.kind === "suggest" && G.pending && G.pending.from === CD.norm(text)) j = G.pending.j; // confirmed
    if (j.kind === "suggest") {
      // Show the correction; submitting again confirms it.
      const fixed = j.text;
      G.pending = { from: CD.norm(fixed), j: j.x ? { kind: "hit", x: j.x } : { kind: "near", name: j.near.name, why: j.near.why } };
      say(`“${esc(text.trim())}” → <b>“${esc(fixed)}”</b><br><small>tap DIVE again to confirm · or edit</small>`, "hint");
      inp.value = fixed;
      inp.focus({ preventScroll: true });
      return;
    }
    G.pending = null;
    if (j.kind === "empty") { inp.focus({ preventScroll: true }); return; }
    if (j.kind === "near") { penalty(); say(`<b>${esc(text.trim())}</b>: ${esc(j.why)} <small>(−2 s, try again)</small>`, "bad"); inp.value = ""; inp.focus({ preventScroll: true }); return; }
    if (j.kind === "unknown") { penalty(); say(`<b>${esc(text.trim())}</b> isn't in our reactor logs for this one. <small>(−2 s, try again)</small>`, "bad"); inp.value = ""; inp.focus({ preventScroll: true }); return; }
    finish(j.x);
  });

  // Lock in an answer (or none), dive, then reveal.
  function finish(x) {
    if (G.busy) return;
    G.busy = true;
    clearInterval(G.timer);
    $("ans").disabled = true; $("go").disabled = true;
    $("ans").blur();
    const P = G.rounds[G.i], tier = x ? x.tier : CD.MISS;
    const before = CD.layerOf(G.score);
    G.score += tier.pts;
    G.results.push({ P, x, tier });
    const after = CD.layerOf(G.score);
    hud();
    const level = x ? CD.TIERS.length - CD.TIERS.indexOf(tier) : 0;
    if (!x) { SCENE.buzz(); return reveal(P, x, tier, before, after); }
    // Dive animation: streaks, sound, the camera pans down.
    document.body.classList.add("diving");
    stage.classList.add("away");
    SCENE.whoosh(1.9);
    let t0 = performance.now();
    const ramp = () => { const k = (performance.now() - t0) / 1900; SCENE.fx.diving = k < 1 ? Math.sin(Math.PI * k) * (0.3 + level * 0.12) : 0; if (k < 1) requestAnimationFrame(ramp); };
    ramp();
    camera(CD.depthOf(G.score));
    setTimeout(() => {
      if (after !== before) { SCENE.fxSet(after); document.body.dataset.layer = after; }
    }, 900);
    setTimeout(() => {
      document.body.classList.remove("diving"); stage.classList.remove("away");
      SCENE.chime(level);
      reveal(P, x, tier, before, after);
    }, 1950);
  }

  function reveal(P, x, tier, before, after) {
    $("rTier").textContent = tier.name;
    $("rTier").style.setProperty("--c", tier.color);
    $("rTier").className = "t-" + tier.id;
    $("rLine").textContent = tier.line;
    $("rAns").textContent = x ? `“${x.name}”` : "No answer locked in";
    $("rPts").innerHTML = x ? `<b style="color:${tier.color}">+${tier.pts} PTS</b> · about ${pct(x.share)} of people say this` : `<b style="color:${tier.color}">+0 PTS</b> · you stay at the same depth`;
    $("rNote").textContent = (x && x.note) || P.fact;
    const L = $("rLayer");
    if (after > before) {
      const names = CD.LAYERS.slice(before + 1, after + 1).map((l) => l.name);
      L.innerHTML = `<small>▼ NEW LAYER${names.length > 1 ? "S" : ""}: ${esc(names.join(" → "))}</small><p>${esc(CD.LAYERS[after].mat)}</p>`;
      L.hidden = false;
    } else L.hidden = true;
    const top = P.list.slice(0, 3).map((a) => `${esc(a.name)} <i>${pct(a.share)}</i>`).join(" · ");
    const rare = P.list[P.list.length - 1];
    $("rTop").innerHTML = `<small>MOST COMMON</small> ${top}<br><small>RAREST WE KNOW</small> ${esc(rare.name)}`;
    $("bNext").textContent = G.i + 1 < CD.ROUNDS ? "NEXT PROMPT ▼" : "SEE HOW DEEP YOU WENT ▼";
    show("reveal");
    hud();
    $("bNext").focus({ preventScroll: true });
  }

  $("bNext").onclick = () => {
    G.i++;
    if (G.i < CD.ROUNDS) ask(); else end();
  };

  function end() {
    const li = CD.layerOf(G.score), L = CD.LAYERS[li];
    const best = Math.max(store.get("best", 0), G.score); store.set("best", best);
    if (G.mode === "daily") store.set("daily", { day: G.day, score: G.score });
    $("eRank").textContent = L.rank;
    $("eSum").innerHTML = `<b>${G.score}</b> points · reached the <b>${esc(L.name)}</b><br><small>${G.mode === "daily" ? "Today's core #" + G.day : "Free dive"} · your best: ${best}</small>`;
    $("eRows").innerHTML = G.results.map((r, k) =>
      `<div class="er"><i style="background:${r.tier.color}"></i><span>${k + 1}. ${esc(r.P.q.replace(/^Name /, "").replace(/\.$/, ""))}</span><b>${r.x ? esc(r.x.name) : "—"}</b><em style="color:${r.tier.color}">${r.tier.name} +${r.tier.pts}</em></div>`).join("");
    $("eLayers").innerHTML = CD.LAYERS.map((l, k) => `<li class="${k <= li ? "ok" : ""}"><b>${esc(l.name)}</b><span>${esc(l.mat)}</span></li>`).join("");
    $("eShare").textContent = CD.shareText(G.results, G.score, G.mode, G.day);
    show("end");
    if (li === CD.LAYERS.length - 1) SCENE.chime(6);
  }

  $("bShare").onclick = async () => {
    const text = $("eShare").textContent, b = $("bShare");
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
    } catch (err) {
      if (err && err.name === "AbortError") return;
      const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ } ta.remove();
    }
    b.textContent = "COPIED ✓"; setTimeout(() => (b.textContent = "SHARE RESULT"), 1800);
  };

  function title() {
    clearInterval(G.timer);
    G.score = 0; G.results = []; camera(0); SCENE.fxSet(0); document.body.dataset.layer = 0;
    const d = store.get("daily", null), best = store.get("best", 0);
    $("tMeta").textContent = `Core #${G.day} · 7 prompts · 25 seconds each` + (best ? ` · best ${best}` : "") +
      (d && d.day === G.day ? ` · today: ${d.score} pts` : "");
    show("title");
  }

  $("bDaily").onclick = () => start("daily");
  $("bFree").onclick = () => start("free");
  $("bAgain").onclick = () => start("free");
  $("bHome").onclick = title;
  const how = $("how");
  $("bHow").onclick = () => { how.hidden = false; $("bHowClose").focus(); };
  $("bHowClose").onclick = () => { how.hidden = true; $("bHow").focus(); };
  how.addEventListener("click", (e) => { if (e.target === how) how.hidden = true; });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !how.hidden) how.hidden = true; });

  layout();
  title();
  // Test hook (used by our automated checks only).
  window.__CD = { G, judge: CD.judge };
})();

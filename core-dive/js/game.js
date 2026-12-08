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

  const stage = $("stage");
  SCENE.init($("px"));
  SOUND.s.on = store.get("sound", true);

  const G = { layer: 0, mode: "daily", day: CD.dayNumber(), rounds: [], i: 0, score: 0, results: [], end: 0, timer: 0, pending: null, busy: false };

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
    SCENE.mode(name);
    if (name !== "reveal") SCENE.tier(null, null);
    stage.scrollTop = 0;
  }

  let shown = 0;
  function hud(score = G.score) {
    const L = CD.LAYERS[G.layer];
    $("hLayer").textContent = L.name;
    $("hScale").textContent = "scale " + L.scale;
    $("hScore").textContent = Math.round(score);
    $("hRound").textContent = `PROMPT ${Math.min(G.i + 1, CD.ROUNDS)} OF ${CD.ROUNDS}`;
    $("pips").innerHTML = Array.from({ length: CD.ROUNDS }, (_, k) => {
      const r = G.results[k];
      return `<i class="${k === G.i && !r ? "now" : ""}" style="${r ? "background:" + r.tier.color + ";box-shadow:none" : ""}"></i>`;
    }).join("");
  }
  // The score and layer name count up while the neutron dives.
  function rollTo(score, ms) {
    const from = shown, t0 = performance.now();
    const step = () => {
      const k = ms ? Math.min(1, (performance.now() - t0) / ms) : 1;
      shown = from + (score - from) * k; hud(shown);
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  }

  function setMute(on) {
    SOUND.s.on = on; store.set("sound", on);
    $("mute").setAttribute("aria-label", on ? "Sound on" : "Sound off");
    $("mute").setAttribute("aria-pressed", String(!on));
  }
  setMute(SOUND.s.on);
  $("mute").onclick = () => setMute(!SOUND.s.on);

  // ---------- a game ----------
  function start(mode) {
    SOUND.unlock();
    G.mode = mode; G.day = CD.dayNumber(); G.i = 0; G.score = 0; G.layer = 0; G.results = []; shown = 0;
    const recent = store.get("recent", []);
    const idx = mode === "daily" ? CD.pick(CD.ROUNDS, G.day * 7919) : CD.pick(CD.ROUNDS, (Math.random() * 1e9) | 0, recent);
    if (mode === "free") store.set("recent", idx);
    G.rounds = idx.map((k) => CD.prep(CD.BANK[k]));
    SCENE.dive(0, 0, true);
    ask();
  }

  function ask() {
    const P = G.rounds[G.i];
    G.pending = null; G.busy = false;
    SCENE.clearLanding();
    $("pNum").textContent = `PROMPT ${G.i + 1} OF ${CD.ROUNDS}`;
    $("pQ").textContent = P.q;
    $("pTag").textContent = "· " + P.tag;
    $("msg").textContent = ""; $("msg").className = "msg";
    const inp = $("ans"); inp.value = ""; inp.disabled = false; $("go").disabled = false;
    show("play"); hud();
    inp.focus({ preventScroll: true });
    G.end = performance.now() + CD.TIME * 1000;
    clearInterval(G.timer);
    G.timer = setInterval(tickTimer, 100);
    tickTimer();
  }

  let lastSec = 99;
  function tickTimer() {
    const left = Math.max(0, (G.end - performance.now()) / 1000), s = Math.ceil(left);
    $("tNum").textContent = s;
    $("tBar").style.width = (100 * left) / CD.TIME + "%";
    $("form").classList.toggle("hurry", left <= 5);
    if (s !== lastSec && s <= 8 && s > 0) for (let k = 0; k < 9 - s; k++) setTimeout(() => SOUND.click(0.2), Math.random() * 700);
    lastSec = s;
    if (left <= 0) {
      clearInterval(G.timer);
      // A typed answer that matches exactly still counts when the clock runs out.
      const j = CD.judge(G.rounds[G.i], $("ans").value);
      finish(j.kind === "hit" ? j.x : null);
    }
  }

  function say(html, cls) { const m = $("msg"); m.innerHTML = html; m.className = "msg " + (cls || ""); }
  function penalty() {
    G.end -= 2000;
    const f = $("form"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    SOUND.buzz();
  }

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (G.busy) return;
    const P = G.rounds[G.i], inp = $("ans"), text = inp.value;
    let j = CD.judge(P, text);
    if (j.kind === "suggest" && G.pending && G.pending.from === CD.norm(text)) j = G.pending.j; // confirmed
    if (j.kind === "suggest") {
      const fixed = j.text;
      G.pending = { from: CD.norm(fixed), j: j.x ? { kind: "hit", x: j.x } : { kind: "near", name: j.near.name, why: j.near.why } };
      say(`“${esc(text.trim())}” → <b>“${esc(fixed)}”</b><br><small>tap DIVE again to confirm · or edit</small>`, "hint");
      inp.value = fixed;
      inp.focus({ preventScroll: true });
      return;
    }
    G.pending = null;
    if (j.kind === "empty") { inp.focus({ preventScroll: true }); return; }
    if (j.kind === "near") { penalty(); say(`<b>${esc(text.trim())}</b>: ${esc(j.why)} <small>−2 s, try again</small>`, "bad"); inp.value = ""; inp.focus({ preventScroll: true }); return; }
    if (j.kind === "unknown") { penalty(); say(`<b>${esc(text.trim())}</b> isn't in our reactor logs for this one. <small>−2 s, try again</small>`, "bad"); inp.value = ""; inp.focus({ preventScroll: true }); return; }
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
    const before = G.layer;
    G.score += tier.pts;
    G.layer = Math.min(CD.LAYERS.length - 1, G.i + 1); // one layer deeper for every prompt
    G.results.push({ P, x, tier });
    const after = G.layer;
    const level = x ? CD.TIERS.length - CD.TIERS.indexOf(tier) : 0;
    stage.classList.add("away");
    const ms = SCENE.dive(G.layer, tier.frac);
    if (x) SOUND.dive(ms); else SOUND.buzz();
    rollTo(G.score, ms);
    setTimeout(() => {
      SCENE.land(`${tier.name} +${tier.pts}`, tier.color);
      if (tier.id === "fission") {
        SOUND.zap(); setTimeout(() => SOUND.boom(), 1450);
        SCENE.fission(() => { stage.classList.remove("away"); SOUND.tier(level); reveal(P, x, tier, before, after); });
      } else { stage.classList.remove("away"); SOUND.tier(level); reveal(P, x, tier, before, after); }
    }, ms + 120);
  }

  function reveal(P, x, tier, before, after) {
    $("rTier").textContent = tier.name;
    $("rTier").style.color = tier.color;
    $("rTier").style.setProperty("--c", tier.color);
    $("rTier").className = "t-" + tier.id;
    $("rLine").textContent = tier.line;
    $("rAns").textContent = x ? `“${x.name}”` : "No answer locked in";
    $("rPts").innerHTML = x ? `<b style="color:${tier.color}">+${tier.pts} PTS</b> · about ${pct(x.share)} of people say this` : `<b style="color:${tier.color}">+0 PTS</b> · you drift in at the top of the layer`;
    $("rNote").textContent = (x && x.note) || P.fact;
    const L = $("rLayer");
    if (after > before) {
      const names = CD.LAYERS.slice(before + 1, after + 1).map((l) => l.name);
      L.innerHTML = `<small>▼ NEW LAYER${names.length > 1 ? "S" : ""}: ${esc(names.join(" → ").toUpperCase())}</small><p>${esc(CD.LAYERS[after].mat)}</p>`;
      L.hidden = false;
    } else L.hidden = true;
    const top = P.list.slice(0, 3).map((a) => `${esc(a.name)} <i>${pct(a.share)}</i>`).join(" · ");
    const rare = P.list[P.list.length - 1];
    $("rTop").innerHTML = `<small>MOST COMMON</small> ${top}<br><small>RAREST WE KNOW</small> ${esc(rare.name)}`;
    $("bNext").textContent = G.i + 1 < CD.ROUNDS ? "DIVE ON ▼" : "SEE HOW DEEP YOU WENT ▼";
    show("reveal");
    SCENE.tier(tier.id, $("rTier"));
    hud();
    $("bNext").focus({ preventScroll: true });
  }

  $("bNext").onclick = () => { G.i++; if (G.i < CD.ROUNDS) ask(); else end(); };

  function end() {
    const li = G.layer, ri = CD.rankOf(G.score);
    const best = Math.max(store.get("best", 0), G.score); store.set("best", best);
    if (G.mode === "daily") store.set("daily", { day: G.day, score: G.score });
    $("eRank").textContent = CD.LAYERS[ri].rank;
    $("eSum").innerHTML = `<b>${G.score}</b> points · you dove all the way to the <b>${esc(CD.LAYERS[li].name)}</b><br><small>${G.mode === "daily" ? "TODAY'S CORE #" + G.day : "FREE DIVE"} · YOUR BEST: ${best}</small>`;
    $("eRows").innerHTML = G.results.map((r, k) =>
      `<div class="er"><i style="background:${r.tier.color}"></i><span>${k + 1}. ${esc(r.P.q.replace(/^Name /, "").replace(/\.$/, ""))}</span><b>${r.x ? esc(r.x.name) : "—"}</b><em style="color:${r.tier.color}">${r.tier.name} +${r.tier.pts}</em></div>`).join("");
    $("eLayers").innerHTML = CD.LAYERS.map((l, k) => `<li class="${k <= li ? "ok" : ""}"><b>${esc(l.name)}</b><span>${esc(l.mat)}</span></li>`).join("");
    $("eShare").textContent = CD.shareText(G.results, G.score, G.mode, G.day);
    SCENE.clearLanding();
    G.saved = false;
    $("pName").value = store.get("name", ""); $("pName").disabled = false; $("bSave").disabled = false;
    $("saveMsg").textContent = BOARD.online ? "One live board for every player at the expo." : "The board keeps scores on this device.";
    show("end");
    if (ri >= CD.LAYERS.length - 2) SOUND.tier(6);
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
    G.score = 0; G.results = []; shown = 0;
    G.layer = 0; SCENE.dive(0, 0, true); SCENE.clearLanding();
    const d = store.get("daily", null), best = store.get("best", 0);
    $("tMeta").textContent = `CORE #${G.day} · 7 PROMPTS · 25 SECONDS EACH` + (best ? ` · BEST ${best}` : "") + (d && d.day === G.day ? ` · TODAY: ${d.score}` : "");
    show("title");
  }

  // ---------- leaderboard ----------
  $("saveForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (G.saved) return;
    const name = BOARD.clean($("pName").value);
    if (name.length < 2) { $("saveMsg").textContent = "Type a name (2 to 16 letters)."; $("pName").focus(); return; }
    G.saved = true; $("bSave").disabled = true; $("pName").disabled = true; $("saveMsg").textContent = "Saving…";
    store.set("name", name);
    const res = await BOARD.submit({ name, score: G.score, layer: CD.rankOf(G.score), mode: G.mode, day: G.day, tiers: G.results.map((r) => r.tier.emoji).join("") });
    const kind = G.mode === "daily" ? "today" : "all", { rows, total } = await BOARD.list(kind, G.day);
    const rank = rows.findIndex((r) => r.id === res.id) + 1;
    const where = res.where === "online" ? "" : res.error ? " (Couldn't reach the live board, so it's saved on this device for now.)" : " (on this device)";
    $("saveMsg").innerHTML = (rank ? `Saved! You're <b>#${rank}</b> of ${total} ${kind === "today" ? "on today's core" : "dives"}.` : "Saved!") + esc(where);
    SOUND.tier(rank === 1 ? 6 : 3);
    openBoard(kind, res.id);
  });

  const board = $("board");
  let tab = "today", hi = null, refresh = 0;
  async function renderBoard() {
    $("tabToday").setAttribute("aria-selected", String(tab === "today"));
    $("tabAll").setAttribute("aria-selected", String(tab === "all"));
    const { rows, total, where } = await BOARD.list(tab, CD.dayNumber());
    const mine = BOARD.mine();
    $("boardWhere").textContent = (where === "online" ? "LIVE · ALL PLAYERS · " : where === "device-fallback" ? "OFFLINE · SHOWING THIS DEVICE · " : "THIS DEVICE · ") +
      (tab === "today" ? `CORE #${CD.dayNumber()} · SAME 7 PROMPTS FOR EVERYONE` : "EVERY DIVE, DAILY AND FREE") + ` · ${total} SCORE${total === 1 ? "" : "S"}`;
    $("boardList").innerHTML = rows.length ? rows.map((r, k) => {
      const rank = CD.LAYERS[Math.min(CD.LAYERS.length - 1, Math.max(0, r.layer | 0))].rank;
      return `<li class="${r.id === hi || mine.includes(r.id) ? "me" : ""}"><span class="rk">${k + 1}</span>` +
        `<span class="nm">${esc(r.name)}<small>${r.mode === "daily" ? "CORE #" + (r.day | 0) : "FREE DIVE"} · ${esc(rank.toUpperCase())}</small></span>` +
        `<span class="sc">${r.score | 0}<small>${esc(r.tiers || "")}</small></span></li>`;
    }).join("") : `<li class="empty">No scores yet. Be the first diver!</li>`;
    const me = $("boardList").querySelector("li.me"); if (me && hi) me.scrollIntoView({ block: "nearest" });
  }
  function openBoard(which, id) {
    tab = which || tab; hi = id || null; board.hidden = false; renderBoard();
    clearInterval(refresh); refresh = setInterval(() => !board.hidden && renderBoard(), 15000);
    $("bBoardClose").focus({ preventScroll: true });
  }
  function closeBoard() { board.hidden = true; clearInterval(refresh); }
  $("bBoard").onclick = () => openBoard("today");
  $("bBoard2").onclick = () => openBoard(G.mode === "daily" ? "today" : "all");
  $("bBoardClose").onclick = closeBoard;
  $("tabToday").onclick = () => { tab = "today"; renderBoard(); };
  $("tabAll").onclick = () => { tab = "all"; renderBoard(); };
  board.addEventListener("click", (e) => { if (e.target === board) closeBoard(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !board.hidden) closeBoard(); });

  $("bDaily").onclick = () => start("daily");
  $("bFree").onclick = () => start("free");
  $("bAgain").onclick = () => start("free");
  $("bHome").onclick = title;
  const how = $("how");
  $("bHow").onclick = () => { how.hidden = false; $("bHowClose").focus(); };
  $("bHowClose").onclick = () => { how.hidden = true; $("bHow").focus(); };
  how.addEventListener("click", (e) => { if (e.target === how) how.hidden = true; });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !how.hidden) how.hidden = true; });

  title();
  // core-dive/#leaderboard shows the board full screen, e.g. on a TV at the booth. It refreshes every 15 s.
  if (location.hash === "#leaderboard") { document.body.classList.add("kiosk"); openBoard("today"); }
  window.__CD = { G }; // used by our automated checks
})();

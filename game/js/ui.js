"use strict";
// Game flow: build phase, night report, final verdict.
{
  const $ = (id) => document.getElementById(id);
  const { C, SITES, CARDS, EVENTS } = SIM;
  const ORDER = ["solar", "wind", "battery", "apr", "smr"];
  const CITIES = [[46.72, 24.69, 1], [39.17, 21.55, 1], [39.83, 21.42, 0], [39.6, 24.47, 0], [50.1, 26.4, 1], [49.58, 25.38, 0],
    [36.57, 28.38, 0], [41.69, 27.52, 0], [43.97, 26.33, 0], [42.5, 18.2, 0], [42.55, 16.89, 0], [44.13, 17.49, 0]];
  const pos = (ll) => "left:" + (((ll[0] - 32) * 19.2) / 480) * 100 + "%;top:" + (((34 - ll[1]) * 21.5) / 408) * 100 + "%";
  const heart = (on) => '<svg viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="' + (on ? "#ff6b5e" : "#3a3f5c") +
    '" d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>';
  const money = (v) => "$" + v.toFixed(1) + "B";
  const sitesFor = (k) => Object.keys(SITES).filter((s) => SITES[s].kinds.includes(k));
  const count = (k, site) => G.builds.filter((b) => b.kind === k && (!site || b.site === site)).length;
  let G;

  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function newGame() {
    DAY.stop();
    G = { round: -1, money: 0, spent: 0, hearts: 3, builds: [], placed: [], picking: null, history: [], seed: (Math.random() * 1e9) | 0 };
    $("final").hidden = true;
    nextRound();
  }

  function nextRound() {
    G.round++;
    G.money += C.budget;
    G.placed = [];
    G.picking = null;
    const r = SIM.rng(G.seed + G.round * 977);
    if (G.round === 0) G.forecast = ["clear"];
    else {
      const reactors = SIM.fleet(G.builds, G.round).units.length > 0;
      G.forecast = shuffle(["heat", "dust", "calm", "breeze", reactors ? "refuel" : "heat"].filter((v, i, a) => a.indexOf(v) === i), r).slice(0, 2);
    }
    G.event = G.forecast[Math.floor(r() * G.forecast.length)];
    show("build");
    renderBuild();
    $("b-title").focus({ preventScroll: true });
  }

  function show(stage) {
    for (const id of ["build", "day", "report"]) $(id).hidden = id !== stage;
    document.body.classList.toggle("playing", stage === "day");
    if (stage !== "day") $("clock").textContent = stage === "build" ? "BUILD" : "REPORT";
    if (stage === "build") { $("map").classList.remove("lit", "dark"); $("night").style.opacity = "0"; }
    hud();
  }

  function hud() {
    $("hud-year").textContent = C.years[Math.max(0, G.round)];
    $("hud-hearts").innerHTML = [0, 1, 2].map((i) => heart(i < G.hearts)).join("");
    $("hud-hearts").setAttribute("aria-label", G.hearts + " lives left");
    $("hud-money").textContent = money(G.money);
  }

  function blocked(k) {
    const c = CARDS[k];
    if (G.round + c.lead > 4) return "Too late: it would not run before 2040.";
    if (!sitesFor(k).some((s) => count(k, s) < c.max)) return "Every site for this is full.";
    if (c.cost > G.money + 1e-9) return "Not enough money: needs " + money(c.cost) + ".";
    return "";
  }

  function renderBuild() {
    const r = G.round, year = C.years[r];
    $("b-round").textContent = "ROUND " + (r + 1) + " OF 5";
    $("b-title").textContent = "Build for " + year + ".";
    $("b-forecast").textContent = G.forecast.map((e) => EVENTS[e].name).join(" or ");
    $("b-oil").textContent = C.oil[r] + " GW" + (r ? "  (−" + (C.oil[r - 1] - C.oil[r]) + " retired)" : "");
    $("b-oilbar").style.width = (100 * C.oil[r]) / 30 + "%";
    $("cards").innerHTML = ORDER.map((k) => {
      const c = CARDS[k], why = blocked(k), n = count(k);
      const tag = c.lead === 0 ? "ONLINE NOW" : G.round + c.lead > 4 ? "TOO LATE" : "READY " + C.years[r + c.lead];
      return '<button type="button" class="card ' + k + (G.picking === k ? " picking" : "") + '" data-k="' + k + '" aria-disabled="' + !!why +
        '" aria-pressed="' + (G.picking === k) + '"' + (why ? ' style="opacity:.55"' : "") + '><span class="tag">' + tag + "</span>" +
        '<span class="sprite s-' + k + '"></span><strong>' + c.name + '</strong><span class="cost">' + money(c.cost) +
        (n ? " · built " + n : "") + "</span><small><b>" + c.stat + "</b><br>" + c.note + "</small></button>";
    }).join("");
    $("undo").disabled = !G.placed.length;
    const f = SIM.fleet(G.builds, r);
    const parts = [];
    if (f.solar) parts.push(f.solar + " GW solar");
    if (f.wind) parts.push(f.wind.toFixed(1) + " GW wind");
    if (f.nuclear) parts.push(f.nuclear.toFixed(1) + " GW nuclear");
    if (f.gwh) parts.push(f.gwh + " GWh storage");
    $("b-note").textContent = G.forecast.map((e) => EVENTS[e].name + ": " + EVENTS[e].text).join(" ") +
      "  Running in " + year + ": " + (parts.join(", ") || "no clean power yet") + ".";
    hud();
    renderMap();
  }

  function renderMap() {
    const bySite = {};
    for (const b of G.builds) (bySite[b.site] ||= []).push(b);
    $("facilities").innerHTML = Object.entries(bySite).map(([site, list]) => {
      const waiting = list.filter((b) => G.round < b.round + CARDS[b.kind].lead);
      const sprites = list.map((b) => '<span class="sprite s-' + (G.round < b.round + CARDS[b.kind].lead ? "build" : b.kind) + '"></span>').join("");
      const label = waiting.length ? "<small>" + C.years[Math.min(...waiting.map((b) => b.round + CARDS[b.kind].lead))] + "</small>" : "";
      return '<div class="facility" style="' + pos(SITES[site].ll) + '">' + sprites + label + "</div>";
    }).join("");
    const pins = $("pins");
    pins.hidden = !G.picking;
    pins.innerHTML = G.picking ? sitesFor(G.picking).filter((s) => count(G.picking, s) < CARDS[G.picking].max).map((s) =>
      '<button type="button" class="pin ' + G.picking + '" data-site="' + s + '" style="' + pos(SITES[s].ll) + '"><span>' + SITES[s].name + "</span></button>"
    ).join("") : "";
    $("caption").textContent = G.picking ? "Tap a glowing site for your " + CARDS[G.picking].name.toLowerCase() + "." :
      "Old oil plants: " + C.oil[G.round] + " GW. Gas plants: " + C.gas + " GW. Above that, only clean power keeps the lights on.";
  }

  $("cards").addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const k = card.dataset.k, why = blocked(k);
    if (why) { $("b-hint").textContent = CARDS[k].name + ": " + why; return; }
    G.picking = G.picking === k ? null : k;
    $("b-hint").textContent = G.picking ? CARDS[k].name + ": now tap a glowing site on the map." : "Tap a card, then tap a glowing site on the map.";
    renderBuild();
    $("pins").querySelector("button")?.focus({ preventScroll: true });
  });

  $("pins").addEventListener("click", (e) => {
    const pin = e.target.closest(".pin");
    if (!pin || !G.picking) return;
    const k = G.picking, c = CARDS[k];
    const b = { kind: k, site: pin.dataset.site, round: G.round };
    G.builds.push(b); G.placed.push(b);
    G.money -= c.cost; G.spent += c.cost;
    G.picking = null;
    $("b-hint").textContent = c.name + " started at " + SITES[b.site].name + (c.lead ? ". It runs from " + C.years[G.round + c.lead] + "." : ".");
    renderBuild();
  });

  $("undo").addEventListener("click", () => {
    const b = G.placed.pop();
    if (!b) return;
    G.builds.splice(G.builds.indexOf(b), 1);
    G.money += CARDS[b.kind].cost; G.spent -= CARDS[b.kind].cost;
    $("b-hint").textContent = CARDS[b.kind].name + " removed. Money refunded.";
    renderBuild();
  });

  $("go").addEventListener("click", () => {
    G.picking = null;
    renderMap();
    $("pins").hidden = true;
    show("day");
    $("caption").textContent = "Keep every city lit until dawn.";
    DAY.start(SIM.newDay(G.builds, G.round, G.event, G.seed + G.round), endDay);
  });

  function lessons(d, yr) {
    const out = [], f = d.f, rows = d.rows, black = d.tot.un > 0.05;
    const nightBlack = rows.some((q) => q.un > 0.05 && q.S === 0), dayBlack = rows.some((q) => q.un > 0.05 && q.S > 0);
    if (black) {
      if (d.missed > 0) out.push(["bad", "Storage still held power while cities went dark. Hold the button as soon as the warning flashes."]);
      if (nightBlack && d.evKey === "calm") out.push(["bad", "The wind died after sunset. Wind complements other sources, but it is not guaranteed."]);
      else if (nightBlack && d.evKey === "refuel") out.push(["bad", "A reactor was offline for refuelling. A reliable grid keeps spare capacity for this."]);
      else if (nightBlack && d.evKey === "dust") out.push(["bad", "Dust halved solar, so the batteries never filled. A mixed grid rides out bad weather."]);
      else if (nightBlack) out.push(["bad", f.solar > 2 * (f.wind + f.nuclear + f.bgw) ? "Solar sleeps at sunset. The evening needs storage, wind or steady nuclear." : "After sunset there wasn't enough clean power to fill the gap left by retired oil plants."]);
      if (dayBlack) out.push(["bad", d.evKey === "heat" ? "The heatwave pushed the afternoon peak past gas and oil limits. Solar fits that peak." : "The afternoon peak beat your supply. Solar farms match midday demand best."]);
    } else {
      out.push(["good", d.evKey === "clear" ? "Every city stayed lit through the night." : EVENTS[d.evKey].name + " handled. Every city stayed lit."]);
    }
    if (d.stored > 5) out.push(["tip", Math.round(d.stored) + " GWh of stored solar went unused. Releasing it at night cuts oil burning."]);
    if (G.round <= 1 && !G.builds.some((b) => b.kind === "apr"))
      out.push(["tip", "Reactors take about 8 years. An APR1400 started in " + C.years[G.round + 1] + " runs from " + C.years[G.round + 3] + (G.round === 1 ? ". Next round is the last chance." : ".")]);
    if (G.round < 4) out.push(["tip", "Next round, oil plants drop to " + C.oil[G.round + 1] + " GW. Plan for a " + C.years[G.round + 1] + " evening with less backup."]);
    if (G.round >= 2 && yr.reduction < 30) out.push(["tip", "CO₂ is down " + Math.max(0, yr.reduction).toFixed(0) + "%. Clean power pushes out oil first, so more clean energy means far less oil burned."]);
    return out.slice(0, 4);
  }

  function goals(yr, reliable, relText) {
    const meter = (v, goal, scale) => '<span class="meter"><i style="width:' + Math.min(100, (100 * Math.max(0, v)) / scale) + "%;background:" +
      (v >= goal ? "#3ee08f" : "#a3abd0") + '"></i><u style="left:' + (100 * goal) / scale + '%"></u></span>';
    const li = (ok, name, val, m) => '<li><b>' + name + '</b><span class="' + (ok ? "pass" : "fail") + '">' + (ok ? "✓ " : "") + val + "</span>" + (m || "") + "</li>";
    return li(yr.share >= 25, "Clean power (goal 25%)", yr.share.toFixed(1) + "%", meter(yr.share, 25, 40)) +
      li(yr.reduction >= 30, "Lower CO₂ (goal 30%)", Math.max(0, yr.reduction).toFixed(1) + "%", meter(yr.reduction, 30, 45)) +
      li(reliable, "Reliable power", relText);
  }

  function endDay(d) {
    const black = d.tot.un > 0.05;
    if (black) G.hearts--;
    const yr = SIM.year(G.builds, G.round);
    const hours = [...d.tot.unHours].sort((a, b) => ((a + 18) % 24) - ((b + 18) % 24));
    G.history.push({ year: C.years[G.round], ev: d.evKey, un: d.tot.un, yr });
    G.last = { d, yr, black };
    show("report");
    $("map").classList.toggle("dark", black);
    $("map").classList.add("lit");
    $("night").style.opacity = "0.5";
    $("p-kicker").textContent = C.years[G.round] + " · " + EVENTS[d.evKey].name.toUpperCase();
    const v = $("p-verdict");
    v.textContent = black ? "Blackout from " + String(hours[0]).padStart(2, "0") + ":00." : "Lights stayed on.";
    v.className = "verdict " + (black ? "badv" : "good");
    $("p-sub").textContent = (black ? d.tot.un.toFixed(0) + " GWh of demand went unmet, and you lost a heart. " : "") +
      "Oil burned today: " + d.tot.oil.toFixed(0) + " GWh. Storage released: " + d.tot.released.toFixed(0) + " GWh. Yearly estimate below.";
    $("p-goals").innerHTML = goals(yr, !black, black ? "Blackout" : "No blackout");
    $("p-lessons").innerHTML = lessons(d, yr).map(([k, t]) => '<li class="' + (k === "bad" ? "badl" : "") + '">' + t + "</li>").join("");
    $("next").textContent = G.hearts <= 0 || G.round === 4 ? "See the final result →" : "Build for " + C.years[G.round + 1] + " →";
    $("caption").textContent = black ? "Cities went dark. Lives left: " + G.hearts + "." : "Dawn. Every city made it through the night.";
    v.focus({ preventScroll: true });
  }

  $("next").addEventListener("click", () => (G.hearts <= 0 || G.round === 4 ? final() : nextRound()));

  function final() {
    const { yr, black } = G.last, year = C.years[G.round];
    const met = yr.share >= 25 && yr.reduction >= 30;
    let title, sub, stars = 0;
    if (G.hearts <= 0) { title = "The grid went dark."; sub = "Three blackouts by " + year + ". The public lost trust in the plan."; }
    else if (black) { title = "Dark in 2040."; sub = "The final night failed. A clean grid has to keep the lights on after sunset."; }
    else if (!met) { title = "Lights on. Goal missed."; sub = "Every city stayed lit, but not enough oil was replaced."; }
    else { title = "Kingdom powered."; stars = G.hearts; sub = "All three goals met in 2040, with " + G.hearts + " of 3 hearts left."; }
    $("f-title").textContent = title;
    $("f-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    $("f-sub").textContent = sub;
    $("f-goals").innerHTML = goals(yr, G.hearts > 0 && !black, G.hearts > 0 && !black ? "Lit in 2040" : "Failed");
    const tips = [];
    const kinds = new Set(G.builds.map((b) => b.kind));
    if (!kinds.has("battery") && !kinds.has("apr") && !kinds.has("smr")) tips.push("Try storage or nuclear: something has to carry the evening after solar stops.");
    if (kinds.has("solar") && !kinds.has("wind") && !kinds.has("apr") && !kinds.has("smr")) tips.push("An all-solar grid struggles after dark and in dust storms. Mix sources.");
    if (!met && G.hearts > 0) tips.push("Reach 125 TWh of clean power a year. Each clean GWh pushes out oil before gas, which is what cuts CO₂.");
    if (!G.builds.some((b) => b.kind === "apr")) tips.push("Reactors must start early: an APR1400 begun after 2034 cannot run by 2040.");
    tips.push("You spent " + money(G.spent) + " of " + money(C.budget * 5) + ". Our group's plan costs about $50B.");
    $("f-lessons").innerHTML = tips.slice(0, 3).map((t) => "<li>" + t + "</li>").join("");
    const rowsT = ORDER.map((k) => "<tr><td>" + CARDS[k].name + "</td><td>" + count(k) + "</td><td>" + C.plan[k] + "</td></tr>").join("");
    $("f-table").innerHTML = "<table><thead><tr><th>Project</th><th>You</th><th>Our plan</th></tr></thead><tbody>" + rowsT +
      "<tr><td>Clean power</td><td>" + yr.twh.toFixed(0) + " TWh</td><td>125 TWh</td></tr><tr><td>CO₂ per year</td><td>" + yr.mt.toFixed(0) +
      " Mt</td><td>140 Mt</td></tr><tr><td>Oil freed</td><td>" + Math.round(yr.barrels).toLocaleString("en-US") +
      " bbl/day</td><td>≈504,000 bbl/day</td></tr></tbody></table><p>Simplified teaching model. Plan figures from our ME 454 report.</p>";
    $("final").hidden = false;
    $("again").focus({ preventScroll: true });
  }

  $("again").addEventListener("click", newGame);
  $("start").addEventListener("click", () => { $("intro").hidden = true; $("b-title").focus({ preventScroll: true }); });
  $("cities").innerHTML = CITIES.map(([lo, la, big]) => '<span class="city' + (big ? " big" : "") + '" style="' + pos([lo, la]) + '"></span>').join("");
  newGame();
}

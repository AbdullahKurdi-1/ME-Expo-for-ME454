/* ME 454 Group 2 · "The Sun Sets. The Grid Can't." · interactive story */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fmt = (n, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const SVGNS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- stars ---------------- */
  const stars = $("#stars");
  for (let i = 0; i < 70; i++) {
    const s = document.createElement("i");
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 62 + "%";
    s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
    const z = Math.random() < 0.15 ? 3 : 2;
    s.style.width = s.style.height = z + "px";
    stars.appendChild(s);
  }

  /* ---------------- scroll: hero, progress, chapter pill ---------------- */
  const hero = $("#hero"), sun = $("#sun"), skyNight = $("#skyNight"), domeGlow = $("#domeGlow");
  const h1b = $("#h1b"), cue = $("#scrollCue"), bar = $("#progressBar");
  const pill = $("#chapterPill"), pillText = $("#chapterPillText");
  const chapters = $$("[data-chapter]");
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    const heroSpan = hero.offsetHeight - vh;
    const p = clamp(y / heroSpan, 0, 1);

    sun.setAttribute("transform", `translate(0 ${(p * 95).toFixed(1)})`);
    skyNight.style.opacity = smooth(0.05, 0.75, p);
    stars.style.opacity = smooth(0.3, 0.9, p);
    domeGlow.setAttribute("opacity", smooth(0.45, 0.85, p).toFixed(2));
    h1b.classList.toggle("on", p > 0.28);
    cue.style.opacity = 1 - smooth(0.75, 0.95, p);

    const docH = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${clamp(y / docH, 0, 1)})`;

    pill.classList.toggle("show", y > heroSpan + vh * 0.4);
    let current = chapters[0];
    for (const c of chapters) if (c.getBoundingClientRect().top < vh * 0.45) current = c;
    if (pillText.textContent !== current.dataset.chapter) pillText.textContent = current.dataset.chapter;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------------- reveal + counters ---------------- */
  function countUp(node) {
    const to = parseFloat(node.dataset.to), dec = parseInt(node.dataset.dec || "0", 10);
    if (reduceMotion) { node.textContent = fmt(to, dec); return; }
    const t0 = performance.now(), dur = 1400;
    (function step(t) {
      const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(to * e, dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$(".count", en.target).forEach(countUp);
      if (en.target.classList.contains("count")) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal, .firm-bar").forEach((n) => io.observe(n));

  /* range fill helper (WebKit track colour) */
  function paintRange(input) {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }

  /* ---------------- 01 bulbs ---------------- */
  const bulbs = $("#bulbs"), bulbInfo = $("#bulbInfo");
  const bulbSVG = (fuel) => `
    <svg viewBox="0 0 30 40" aria-hidden="true">
      <circle class="glass" cx="15" cy="14" r="12" fill="${fuel === "oil" ? "rgba(255,143,60,.22)" : "rgba(143,134,255,.2)"}" stroke="${fuel === "oil" ? "#ff8f3c" : "#8f86ff"}" stroke-width="1.6"/>
      <path class="flame" d="M15 6 C19 11 20 14 18 18 C17 20 13 20 12 18 C10 14 12 11 15 6Z" fill="${fuel === "oil" ? "#ff8f3c" : "#8f86ff"}"/>
      <rect x="10" y="27" width="10" height="4" rx="1" fill="#a3abd0"/>
      <rect x="11" y="32" width="8" height="3" rx="1" fill="#a3abd0"/>
    </svg>`;
  const fuelText = {
    oil: "<b style='color:#ff8f3c'>Oil.</b> Burned at about 40% efficiency. Every TWh releases 0.630 Mt of CO₂ and burns about 1,470 barrels of crude a day that could have been sold.",
    gas: "<b style='color:#8f86ff'>Natural gas.</b> Modern combined-cycle plants reach about 60% efficiency and release 0.330 Mt of CO₂ per TWh, about half of oil.",
  };
  for (let i = 0; i < 9; i++) {
    const fuel = i < 3 ? "oil" : "gas";
    const b = document.createElement("button");
    b.className = "bulb lit";
    b.setAttribute("aria-label", fuel === "oil" ? "Oil-fired power" : "Gas-fired power");
    b.innerHTML = bulbSVG(fuel);
    b.style.animationDelay = i * 0.08 + "s";
    b.addEventListener("click", () => {
      $$(".bulb", bulbs).forEach((x) => x.classList.remove("sel"));
      b.classList.add("sel");
      bulbInfo.innerHTML = fuelText[fuel];
    });
    bulbs.appendChild(b);
  }

  /* ---------------- 02 oil first toggle ---------------- */
  const modes = {
    avg: {
      value: 25.0, pass: false,
      formula: "125 TWh × 0.430 ÷ 215 Mt = 25.0%",
      note: "Swapping out an average mix of oil and gas plants mostly retires gas, the cleaner fuel. Same 125 TWh, and the target is missed.",
    },
    oil: {
      value: 34.7, pass: true,
      formula: "125 TWh × 0.630 ÷ 215 Mt = 36.6% gross, 34.7% after counting the CO₂ from building the plants",
      note: "Oil is the dirtiest fuel per kWh, so every clean kWh that replaces oil removes almost twice the CO₂ of one that replaces gas.",
    },
  };
  const meterFill = $("#meterFill"), meterValue = $("#meterValue"), meterVerdict = $("#meterVerdict");
  const meterFormula = $("#meterFormula"), meterNote = $("#meterNote");
  let meterShown = 0;
  function setMode(m) {
    const d = modes[m];
    $$("#oilToggle button").forEach((b) => b.setAttribute("aria-selected", b.dataset.mode === m));
    meterFill.style.width = (d.value / 50) * 100 + "%";
    meterFill.classList.toggle("fail", !d.pass);
    meterVerdict.textContent = d.pass ? "CO₂ cut · passes" : "CO₂ cut · fails";
    meterVerdict.className = d.pass ? "pass" : "fail";
    meterFormula.textContent = d.formula;
    meterNote.textContent = d.note;
    const from = meterShown, to = d.value, t0 = performance.now();
    (function step(t) {
      const k = reduceMotion ? 1 : clamp((t - t0) / 900, 0, 1), e = 1 - Math.pow(1 - k, 3);
      meterShown = from + (to - from) * e;
      meterValue.textContent = meterShown.toFixed(1) + "%";
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  $$("#oilToggle button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  new IntersectionObserver((en, obs) => {
    if (en[0].isIntersecting) { setMode("oil"); obs.disconnect(); }
  }, { threshold: 0.5 }).observe($("#co2Meter"));
  meterFill.style.width = "0%";
  meterValue.textContent = "0.0%";

  /* ---------------- 03 plan ---------------- */
  const plan = {
    solar: {
      name: "Solar", color: "var(--sun)", sub: "67.8 TWh a year · 54% of the clean power",
      grid: [["78.9 M", "400 W panels"], ["31.6 GWp", "installed (23.4 GW AC)"], ["$14.4B", "to build"], ["468 km²", "of desert land"]],
      text: "Bulk cheap energy at 1.24 ¢/kWh, the price Sudair actually bid. Single-axis trackers, bifacial panels and robotic cleaning. Sites: Sudair, Al Shuaibah, Al Jouf, Bisha.",
    },
    wind: {
      name: "Wind", color: "var(--wind)", sub: "32.8 TWh a year · 26% of the clean power",
      grid: [["1,560", "turbines, 6 MW each"], ["9.36 GW", "installed"], ["$11.7B", "to build"], ["40%", "capacity factor, measured at Dumat Al Jandal"]],
      text: "Desert wind keeps blowing after sunset, filling the evening when solar fades. Sites: the Al Jouf corridor and the Yanbu–Umluj Red Sea coast.",
    },
    nuc: {
      name: "Nuclear", color: "var(--nuc)", sub: "24.5 TWh a year · 20% of the clean power, day and night",
      grid: [["2 × APR1400", "2,800 MW at Khor Duwaiheen"], ["1 SMR", "300 MW at NEOM"], ["90%", "capacity factor"], ["$15.0B", "to build"]],
      text: "The APR1400 is the Korean reactor already running at Barakah in the UAE. Two units give steady power on the Gulf coast. The small modular reactor serves NEOM with off-grid power and desalinated water, where a large reactor can't go.",
    },
    battery: {
      name: "Batteries", color: "var(--batt)", sub: "55.1 GWh of storage",
      grid: [["55.1 GWh", "of storage"], ["$8.3B", "to build"], ["88%", "round-trip efficiency"], ["2.3 GW", "for 24 hours"]],
      text: "They shift midday solar into the evening peak. Placed at solar hubs and Riyadh and Jeddah substations, next to SEC's existing battery sites at Bisha, Dawadmi, Al Jouf and Rabigh.",
    },
    all: {
      name: "The whole fleet", color: "var(--text)", sub: "125 TWh a year · exactly 25% of demand",
      grid: [["125 TWh", "clean power a year"], ["$49.4B", "to build"], ["$4.34B", "a year, all-in"], ["5.7 GW", "firm power for 24 hours"]],
      text: "Every number comes from one reproducible optimization model. Solar and wind deliver cheap energy, batteries move it into the evening, and nuclear holds the grid through the long nights.",
    },
  };
  const planDetail = $("#planDetail");

  // map
  const map = $("#ksaMap");
  const P = (lon, lat) => [10 + (lon - 34.4) * 0.9135 * 19, 10 + (32.4 - lat) * 19];
  const border = [[34.95,29.36],[36.07,29.19],[36.5,29.5],[36.74,29.87],[37.5,30],[37.67,30.34],[37.99,30.51],[37,31.51],[38.99,32],[39.2,32.16],[40.4,31.89],[41.89,31.19],[44.71,29.18],[46.57,29.1],[47.46,29],[47.71,28.53],[48.42,28.55],[48.81,27.69],[49.3,27.46],[49.47,27.11],[50.15,26.69],[50.21,26.28],[50.11,25.94],[50.24,25.61],[50.53,25.33],[50.66,24.99],[50.81,24.75],[51.11,24.56],[51.39,24.63],[51.58,24.25],[51.62,24.01],[52,23],[55.01,22.5],[55.21,22.71],[55.67,22],[55,20],[52,19],[49.12,18.62],[48.18,18.17],[47.47,17.12],[47,16.95],[46.75,17.28],[46.37,17.23],[45.4,17.33],[45.22,17.43],[44.06,17.41],[43.79,17.32],[43.38,17.58],[43.12,17.09],[43.22,16.67],[42.78,16.35],[42.65,16.77],[42.35,17.08],[42.27,17.47],[41.75,17.83],[41.22,18.67],[40.94,19.49],[40.25,20.17],[39.8,20.34],[39.14,21.29],[39.02,21.99],[39.07,22.58],[38.49,23.69],[38.02,24.08],[37.48,24.29],[37.15,24.86],[37.21,25.08],[36.93,25.6],[36.64,25.83],[36.25,26.57],[35.64,27.38],[35.13,28.06],[34.63,28.06],[34.79,28.61],[34.83,28.96]];
  el("path", { d: "M" + border.map((c) => P(c[0], c[1]).map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z", class: "map-land" }, map);
  const sea1 = el("text", { x: 40, y: 228, class: "map-sea", transform: "rotate(56 40 228)" }, map); sea1.textContent = "RED SEA";
  const sea2 = el("text", { x: 258, y: 82, class: "map-sea", transform: "rotate(38 258 82)" }, map); sea2.textContent = "ARABIAN GULF";

  const techColor = { nuc: "#3cc8ff", wind: "#3ee08f", solar: "#ffc93c", battery: "#b9c3ef" };
  const sites = [
    { n: "Khor Duwaiheen · 2 APR1400", t: "nuc", lon: 51.35, lat: 24.35, a: "middle", dx: -24, dy: 17, r: 7 },
    { n: "NEOM · SMR", t: "nuc", lon: 35.6, lat: 28.1, a: "start", dx: 9, dy: 3, r: 6 },
    { n: "Dumat Al Jandal", t: "wind", lon: 39.6, lat: 29.6, a: "end", dx: -9, dy: 4 },
    { n: "Yanbu–Umluj", t: "wind", lon: 37.7, lat: 24.7, a: "end", dx: -9, dy: 3 },
    { n: "Al Jouf", t: "solar", lon: 40.9, lat: 30.4, a: "start", dx: 9, dy: 3 },
    { n: "Sudair", t: "solar", lon: 45.5, lat: 25.9, a: "start", dx: 9, dy: -4 },
    { n: "Al Shuaibah", t: "solar", lon: 39.75, lat: 20.85, a: "end", dx: -9, dy: 6 },
    { n: "Bisha", t: "solar", lon: 42.6, lat: 20.0, a: "start", dx: 9, dy: 3 },
    { n: "Riyadh", t: "battery", lon: 46.7, lat: 24.7, a: "start", dx: 9, dy: 4 },
    { n: "Dawadmi", t: "battery", lon: 44.4, lat: 24.5, a: "end", dx: -8, dy: 14 },
    { n: "Jeddah", t: "battery", lon: 39.4, lat: 21.6, a: "end", dx: -9, dy: 2 },
    { n: "Rabigh", t: "battery", lon: 39.3, lat: 22.9, a: "end", dx: -9, dy: 3 },
  ];
  const pins = sites.map((s) => {
    const [x, y] = P(s.lon, s.lat), c = techColor[s.t], r = s.r || 5;
    const g = el("g", { class: "pin", "data-t": s.t }, map);
    el("circle", { cx: x, cy: y, r: r, class: "ring", stroke: c }, g);
    if (s.t === "nuc") el("circle", { cx: x, cy: y, r: r, fill: "#0f1330", stroke: c, "stroke-width": 2.5 }, g);
    else el("circle", { cx: x, cy: y, r: r, fill: c }, g);
    const tx = el("text", { x: x + s.dx, y: y + s.dy, "text-anchor": s.a }, g); tx.textContent = s.n;
    return g;
  });

  function selectTech(t) {
    $$("#mixbar .mx").forEach((b) => b.setAttribute("aria-selected", t === "all" || t === "battery" ? "true" : String(b.dataset.tech === t)));
    $$(".mixbar-sub .chip").forEach((c) => c.classList.toggle("on", c.dataset.tech === t));
    pins.forEach((p) => p.classList.toggle("dim", t !== "all" && p.dataset.t !== t));
    const d = plan[t];
    planDetail.innerHTML = `
      <div class="fade-swap">
        <div class="pd-head"><h4 style="color:${d.color}">${d.name}</h4></div>
        <p class="pd-big">${d.sub}</p>
        <div class="pd-grid">${d.grid.map((g) => `<div><b>${g[0]}</b><span>${g[1]}</span></div>`).join("")}</div>
        <p class="pd-text">${d.text}</p>
      </div>`;
  }
  $$("[data-tech]").forEach((b) => b.addEventListener("click", () => selectTech(b.dataset.tech)));
  selectTech("solar");

  /* ---------------- 04 night ---------------- */
  const hours = $("#hours"), hoursOut = $("#hoursOut"), battStack = $("#battStack"), battKwh = $("#battKwh");
  const darkSky = $("#darkSky"), darkLabel = $("#darkLabel");
  const cbBatt = $("#cbBatt"), cbBattV = $("#cbBattV"), cbNuc = $("#cbNuc"), verdict = $("#nightVerdict");
  const chart = $("#nightChart");
  const NUC = 460;            // $ per firm kW-yr, APR1400 net of displaced solar
  const K = 0.131;            // battery annualisation factor (IDC·CRF(6%,15) + 2.5% O&M)
  let price = 150;

  // chart scaffold
  const cx0 = 36, cx1 = 312, cy0 = 12, cy1 = 140, XMAX = 72, YMAX = 2400;
  const X = (h) => cx0 + (h / XMAX) * (cx1 - cx0);
  const Y = (v) => cy1 - (Math.min(v, YMAX) / YMAX) * (cy1 - cy0);
  [0, 1000, 2000].forEach((v) => {
    el("line", { x1: cx0, x2: cx1, y1: Y(v), y2: Y(v), stroke: "rgba(255,255,255,.08)" }, chart);
    el("text", { x: cx0 - 6, y: Y(v) + 3, "text-anchor": "end" }, chart).textContent = "$" + fmt(v);
  });
  [0, 24, 48, 72].forEach((h) => {
    el("text", { x: X(h), y: cy1 + 14, "text-anchor": "middle" }, chart).textContent = h + "h";
  });
  el("text", { x: cx1, y: cy1 + 28, "text-anchor": "end" }, chart).textContent = "hours of firm power needed →";
  const priceLines = {};
  [75, 150, 250].forEach((p) => {
    const hEnd = Math.min(XMAX, YMAX / (K * p));
    priceLines[p] = el("line", { x1: X(0), y1: Y(0), x2: X(hEnd), y2: Y(K * p * hEnd), stroke: "#b9c3ef", "stroke-width": 1.5, "stroke-linecap": "round" }, chart);
  });
  el("line", { x1: X(0), x2: X(XMAX), y1: Y(NUC), y2: Y(NUC), stroke: "#3cc8ff", "stroke-width": 2.5 }, chart);
  el("text", { x: X(XMAX), y: Y(NUC) - 5, "text-anchor": "end", style: "fill:#3cc8ff" }, chart).textContent = "Nuclear $460";
  const cross = el("circle", { r: 4.5, fill: "#fff", stroke: "#0a0d24", "stroke-width": 2 }, chart);
  const crossT = el("text", { "text-anchor": "middle", style: "fill:#fff;font-weight:700" }, chart);
  const cursor = el("line", { y1: cy0, y2: cy1, stroke: "#ffc93c", "stroke-width": 1.5, "stroke-dasharray": "3 3" }, chart);

  function scenario(h) {
    if (h <= 14) return "A normal night";
    if (h <= 30) return "Night + a dusty morning";
    if (h <= 54) return "A two-day sandstorm";
    return "A windless, dusty heat wave";
  }
  function updateNight() {
    const h = +hours.value;
    paintRange(hours);
    hoursOut.textContent = h + " h";
    battKwh.textContent = h + " kWh";
    darkLabel.textContent = scenario(h);
    darkSky.classList.toggle("storm", h > 30);

    const want = Math.ceil(h / 6);
    while (battStack.children.length < want) { const b = document.createElement("i"); b.className = "batt"; battStack.appendChild(b); }
    while (battStack.children.length > want) battStack.lastChild.remove();

    const bc = h * price * K;
    const scale = Math.max(bc, NUC) * 1.1;
    cbBatt.style.width = (bc / scale) * 100 + "%";
    cbNuc.style.width = (NUC / scale) * 100 + "%";
    cbBattV.textContent = "$" + fmt(bc);
    cbBatt.classList.toggle("loses", bc > NUC * 1.05);

    const hx = NUC / (K * price);
    if (bc < NUC * 0.95) verdict.innerHTML = `<span class="c-wind">Batteries are cheaper</span> for ${scenario(h).toLowerCase()}.`;
    else if (bc > NUC * 1.05) verdict.innerHTML = `<span class="c-nuc">Nuclear is cheaper.</span> Batteries cost ${(bc / NUC).toFixed(1)}× more.`;
    else verdict.innerHTML = `About even: the crossover is at ${Math.round(hx)} hours.`;

    Object.keys(priceLines).forEach((p) => {
      priceLines[p].setAttribute("opacity", +p === price ? 1 : 0.18);
      priceLines[p].setAttribute("stroke-width", +p === price ? 2.5 : 1.5);
    });
    if (hx <= XMAX) {
      cross.setAttribute("cx", X(hx)); cross.setAttribute("cy", Y(NUC)); cross.setAttribute("opacity", 1);
      crossT.setAttribute("x", X(hx)); crossT.setAttribute("y", Y(NUC) + 18); crossT.setAttribute("opacity", 1);
      crossT.textContent = Math.round(hx) + " h";
    } else { cross.setAttribute("opacity", 0); crossT.setAttribute("opacity", 0); }
    cursor.setAttribute("x1", X(h)); cursor.setAttribute("x2", X(h));
  }
  hours.addEventListener("input", updateNight);
  $$("#priceChips .chip").forEach((c) => c.addEventListener("click", () => {
    price = +c.dataset.price;
    $$("#priceChips .chip").forEach((x) => x.classList.toggle("on", x === c));
    updateNight();
  }));
  updateNight();

  /* ---------------- 05 before / after ---------------- */
  const ba = $("#baSlider"), baBars = $$("#baBar i");
  const TOTAL = 500.1;
  function updateBA() {
    const t = ba.value / 100;
    paintRange(ba);
    const v = [166.7 - 125 * t, 333.3, 67.8 * t, 32.8 * t, 24.5 * t];
    baBars.forEach((b, i) => (b.style.width = (v[i] / TOTAL) * 100 + "%"));
    $("#baOil").textContent = fmt(v[0]);
    $("#baSun").textContent = fmt(v[2]);
    $("#baWnd").textContent = fmt(v[3]);
    $("#baNuc").textContent = fmt(v[4]);
    const co2 = 215 - 74.65 * t;
    $("#baCo2").textContent = fmt(co2);
    const cut = ((215 - co2) / 215) * 100;
    const cutEl = $("#baCut");
    cutEl.textContent = "−" + cut.toFixed(1) + "%";
    cutEl.style.color = cut >= 30 ? "var(--wind)" : "";
    $("#baBbl").textContent = fmt(504 * t) + "k";
  }
  ba.addEventListener("input", updateBA);
  updateBA();
  // gentle demo: when first seen, glide the slider to the plan
  new IntersectionObserver((en, obs) => {
    if (!en[0].isIntersecting) return;
    obs.disconnect();
    if (reduceMotion) { ba.value = 100; updateBA(); return; }
    const t0 = performance.now();
    let touched = false;
    ba.addEventListener("pointerdown", () => (touched = true), { once: true });
    (function step(t) {
      if (touched) return;
      const k = clamp((t - t0 - 400) / 2200, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      ba.value = e * 100; updateBA();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }, { threshold: 0.6 }).observe($("#baBar"));

  /* ---------------- 06 cost: oil & gas prices ---------------- */
  // All numbers follow the brief's baseline: 166.7 TWh oil (40% efficient), 333.3 TWh gas (60%),
  // 125 TWh clean at $4.34B a year all-in. TWh × $/MWh ÷ 1000 = $B.
  const C = { ETA_OIL: 0.40, ETA_GAS: 0.60, GJ_BBL: 6.12, GJ_MMBTU: 1.055056, OIL: 166.7, GAS: 333.3, CLEAN: 125, COST: 4.34 };
  const GJ_OIL = 3.6 / C.ETA_OIL, GJ_GAS = 3.6 / C.ETA_GAS;   // GJ of fuel per MWh of electricity
  const BBL = GJ_OIL / C.GJ_BBL, MMBTU = GJ_GAS / C.GJ_MMBTU; // 1.471 bbl/MWh, 5.687 MMBtu/MWh
  const CLEAN_C = (C.COST / C.CLEAN) * 100;                   // 3.47 ¢/kWh
  const STRATS = [
    { id: "oil", name: "Oil first", sub: "our plan", oil: 125, gas: 0 },
    { id: "avg", name: "Average slice", sub: "⅓ oil, ⅔ gas", oil: 125 / 3, gas: 250 / 3 },
    { id: "gas", name: "Gas first", sub: "", oil: 0, gas: 125 },
  ];
  const pOil = $("#pOil"), pGas = $("#pGas"), barrels = $("#barrels");
  const usd = (v, d = 1) => (v < 0 ? "−$" : "$") + fmt(Math.abs(v), d);
  const row = (k, expr, res) => `<div class="cr"><span class="ck">${k}</span><span class="cv">${expr} = <b>${res}</b></span></div>`;
  const head = (t, cls = "") => `<div class="ch ${cls}">${t}</div>`;
  const barrelSVG = `<svg viewBox="0 0 20 26" aria-hidden="true"><rect x="2" y="1" width="16" height="24" rx="4" fill="#ffc93c"/><rect x="2" y="7" width="16" height="2" fill="#0f1330" opacity=".35"/><rect x="2" y="17" width="16" height="2" fill="#0f1330" opacity=".35"/></svg>`;
  for (let i = 0; i < 14; i++) barrels.insertAdjacentHTML("beforeend", barrelSVG);

  // chart: net yearly saving ($B) vs oil price, one line per strategy
  const cc = $("#costChart");
  const kx0 = 34, kx1 = 312, ky0 = 10, ky1 = 150, PX0 = 20, PX1 = 150, VMIN = -6, VMAX = 26;
  const KX = (p) => kx0 + ((p - PX0) / (PX1 - PX0)) * (kx1 - kx0);
  const KY = (v) => ky1 - ((clamp(v, VMIN, VMAX) - VMIN) / (VMAX - VMIN)) * (ky1 - ky0);
  [-5, 0, 5, 10, 15, 20, 25].forEach((v) => {
    el("line", { x1: kx0, x2: kx1, y1: KY(v), y2: KY(v), stroke: v === 0 ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.08)", "stroke-dasharray": v === 0 ? "4 3" : "" }, cc);
    if (v % 10 === 0 || v === -5) el("text", { x: kx0 - 5, y: KY(v) + 3, "text-anchor": "end" }, cc).textContent = (v < 0 ? "−$" : "$") + Math.abs(v) + "B";
  });
  [20, 50, 80, 110, 150].forEach((p) => { el("text", { x: KX(p), y: ky1 + 14, "text-anchor": "middle" }, cc).textContent = "$" + p; });
  el("text", { x: kx1, y: ky1 + 28, "text-anchor": "end" }, cc).textContent = "oil price, $ per barrel →";
  el("text", { x: kx1, y: KY(0) + 12, "text-anchor": "end", style: "fill:#ff6b5e" }, cc).textContent = "below 0: plan loses money";
  const COL = { oil: "#ff8f3c", avg: "#eef1ff", gas: "#8f86ff" };
  const lines = {}, dots = {};
  STRATS.forEach((st) => {
    lines[st.id] = el("line", { stroke: COL[st.id], "stroke-width": st.id === "oil" ? 3 : 2, "stroke-dasharray": st.id === "avg" ? "5 4" : "", "stroke-linecap": "round" }, cc);
  });
  const kCursor = el("line", { y1: ky0, y2: ky1, stroke: "#ffc93c", "stroke-width": 1.5, "stroke-dasharray": "3 3" }, cc);
  const beDot = el("circle", { r: 3.5, fill: "#0a0d24", stroke: "#ff8f3c", "stroke-width": 2 }, cc);
  const beT = el("text", { "text-anchor": "start", style: "fill:#ff8f3c" }, cc);
  STRATS.forEach((st) => { dots[st.id] = el("circle", { r: 4.5, fill: COL[st.id], stroke: "#0a0d24", "stroke-width": 2 }, cc); });

  const worth = (st, p, g) => (st.oil * BBL * p + st.gas * MMBTU * g) / 1000; // $B a year of fuel no longer burned

  function updateCost() {
    const p = +pOil.value, g = +pGas.value;
    paintRange(pOil); paintRange(pGas);
    $("#pOilOut").textContent = "$" + p + " / barrel";
    $("#pGasOut").textContent = "$" + g.toFixed(2) + " / MMBtu";
    $$(".preset").forEach((box) => { const v = +$("#" + box.dataset.for).value; $$(".chip", box).forEach((c) => c.classList.toggle("on", +c.dataset.v === v)); });

    // step 1: fuel cost per MWh / kWh
    const oilMWh = BBL * p, gasMWh = MMBTU * g;   // $/MWh
    const oilC = oilMWh / 10, gasC = gasMWh / 10; // ¢/kWh
    $("#calc1").innerHTML =
      head("Oil plant", "h-oil") +
      row("fuel heat per MWh", "3.6 GJ ÷ 0.40", "9.00 GJ") +
      row("barrels per MWh", "9.00 GJ ÷ 6.12 GJ/bbl", BBL.toFixed(3) + " bbl") +
      row("fuel cost", BBL.toFixed(3) + " bbl × $" + p, "$" + oilMWh.toFixed(1) + "/MWh = " + oilC.toFixed(2) + "¢/kWh") +
      head("Gas plant", "h-gas") +
      row("fuel heat per MWh", "3.6 GJ ÷ 0.60", "6.00 GJ") +
      row("MMBtu per MWh", "6.00 GJ ÷ 1.055 GJ/MMBtu", MMBTU.toFixed(3) + " MMBtu") +
      row("fuel cost", MMBTU.toFixed(3) + " MMBtu × $" + g.toFixed(2), "$" + gasMWh.toFixed(1) + "/MWh = " + gasC.toFixed(2) + "¢/kWh") +
      head("Our clean plan", "h-nuc") +
      row("all-in cost", "$4.34B ÷ 125 TWh", CLEAN_C.toFixed(2) + "¢/kWh, at any oil or gas price");
    const sc = Math.max(oilC, gasC, CLEAN_C) * 1.08;
    $("#fbOil").style.width = (oilC / sc) * 100 + "%"; $("#fbOilV").textContent = oilC.toFixed(1) + "¢";
    $("#fbGas").style.width = (gasC / sc) * 100 + "%"; $("#fbGasV").textContent = gasC.toFixed(1) + "¢";
    $("#fbCln").style.width = (CLEAN_C / sc) * 100 + "%";
    const r = oilC / CLEAN_C;
    $("#costVerdict1").innerHTML = oilC > CLEAN_C
      ? `Burning oil costs <span class="c-oil">${r.toFixed(1)}×</span> more per kWh than our whole clean plan, in fuel alone.`
      : `At $${p} a barrel, oil fuel is cheaper per kWh than our plan. Oil would have to stay this low for 60 years.`;

    // step 2: yearly bill
    const oilB = (C.OIL * oilMWh) / 1000, gasB = (C.GAS * gasMWh) / 1000, left = C.OIL - C.CLEAN;
    const oilB2 = (left * oilMWh) / 1000, now = oilB + gasB, plan = oilB2 + gasB + C.COST, save = now - plan;
    $("#calc2").innerHTML =
      head("Today") +
      row("oil", "166.7 TWh × $" + oilMWh.toFixed(1) + "/MWh", usd(oilB) + "B") +
      row("gas", "333.3 TWh × $" + gasMWh.toFixed(1) + "/MWh", usd(gasB) + "B") +
      row("total", usd(oilB) + "B + " + usd(gasB) + "B", usd(now) + "B a year") +
      head("With our plan (125 TWh of oil replaced)") +
      row("oil", left.toFixed(1) + " TWh × $" + oilMWh.toFixed(1) + "/MWh", usd(oilB2) + "B") +
      row("gas", "333.3 TWh × $" + gasMWh.toFixed(1) + "/MWh", usd(gasB) + "B") +
      row("clean fleet", "125 TWh, all-in", "$4.34B") +
      row("total", usd(oilB2) + "B + " + usd(gasB) + "B + $4.34B", usd(plan) + "B a year") +
      head("Saving", "h-save") +
      row("", usd(now) + "B − " + usd(plan) + "B", usd(save) + "B a year");
    $("#billNow").textContent = usd(now) + "B";
    $("#billPlan").textContent = usd(plan) + "B";
    const bs = $("#billSave"); bs.textContent = usd(save) + "B"; bs.className = save >= 0 ? "c-wind" : "c-co2";
    const freed = (C.CLEAN * oilMWh) / 1000;
    $$("svg", barrels).forEach((s, i) => s.classList.toggle("off", i >= Math.round(freed / 2)));

    // step 3: strategies
    const nets = STRATS.map((st) => worth(st, p, g) - C.COST);
    const best = nets.indexOf(Math.max(...nets));
    $("#stratTable tbody").innerHTML = STRATS.map((st, i) => {
      const fuel = [st.oil ? fmt(st.oil * BBL) + "M bbl" : "", st.gas ? fmt(st.gas * MMBTU) + "M MMBtu" : ""].filter(Boolean).join(" + ");
      return `<tr class="s-${st.id}${i === best ? " best" : ""}"><td><b>${st.name}</b>${st.sub ? `<small>${st.sub}</small>` : ""}</td>
        <td>${usd(worth(st, p, g))}B<small>${fuel}</small></td><td class="${nets[i] >= 0 ? "pos" : "neg"}">${usd(nets[i])}B</td></tr>`;
    }).join("");
    const beOil = (C.COST * 1000) / (C.CLEAN * BBL), beGas = (C.COST * 1000) / (C.CLEAN * MMBTU), ratio = MMBTU / BBL;
    $("#calc3").innerHTML =
      head("Break-even prices") +
      row("oil first", "$4.34B × 1000 ÷ (125 TWh × " + BBL.toFixed(3) + ")", "$" + beOil.toFixed(1) + "/bbl") +
      row("gas first", "$4.34B × 1000 ÷ (125 TWh × " + MMBTU.toFixed(3) + ")", "$" + beGas.toFixed(2) + "/MMBtu") +
      head("When does oil first beat gas first?") +
      row("tie when", "price of oil ÷ price of gas = " + MMBTU.toFixed(3) + " ÷ " + BBL.toFixed(3), ratio.toFixed(2)) +
      row("right now", "$" + p + " ÷ $" + g.toFixed(2), (p / g).toFixed(1));
    const oilWins = p / g > ratio;
    $("#costVerdict3").innerHTML = (oilWins
      ? `<span class="c-oil">Oil first saves the most</span> because a barrel costs ${(p / g).toFixed(1)}× an MMBtu (more than ${ratio.toFixed(2)}×).`
      : `<span class="c-gas">At these prices gas first saves more money</span>, but it misses the 30% CO₂ target (chapter 02).`) +
      (nets[0] >= 0 ? ` Our plan pays for itself above $${beOil.toFixed(0)} a barrel.` : ` Below $${beOil.toFixed(0)} a barrel our plan costs more than the oil it saves.`);

    // chart
    STRATS.forEach((st, i) => {
      const a = worth(st, PX0, g) - C.COST, b = worth(st, PX1, g) - C.COST;
      lines[st.id].setAttribute("x1", KX(PX0)); lines[st.id].setAttribute("y1", KY(a));
      lines[st.id].setAttribute("x2", KX(PX1)); lines[st.id].setAttribute("y2", KY(b));
      dots[st.id].setAttribute("cx", KX(p)); dots[st.id].setAttribute("cy", KY(nets[i]));
    });
    kCursor.setAttribute("x1", KX(p)); kCursor.setAttribute("x2", KX(p));
    beDot.setAttribute("cx", KX(beOil)); beDot.setAttribute("cy", KY(0));
    beT.setAttribute("x", KX(beOil) + 6); beT.setAttribute("y", KY(0) + 13); beT.textContent = "break-even $" + beOil.toFixed(0);
  }
  [pOil, pGas].forEach((i) => i.addEventListener("input", updateCost));
  $$(".preset .chip").forEach((c) => c.addEventListener("click", () => {
    $("#" + c.parentNode.dataset.for).value = c.dataset.v; updateCost();
  }));
  updateCost();

  /* ---------------- 07 materials ---------------- */
  const barriers = [
    {
      tab: "Pellet", name: "Fuel pellet", mat: "Uranium dioxide (UO₂) ceramic",
      pts: ["Melts near 2,800 °C, far above normal fuel temperatures.", "Its crystal lattice traps most fission products right where they form.", "Enriched to under 5% U-235 and stacked inside 4-metre fuel rods."],
      watch: "Watch out: UO₂ conducts heat poorly, so the pellet centre runs very hot. Over time radiation makes pellets swell and crack.",
    },
    {
      tab: "Cladding", name: "Fuel cladding", mat: "Zirconium alloy tubes",
      pts: ["Zirconium barely absorbs neutrons, so it doesn't starve the chain reaction.", "Resists corrosion in pressurized water above 300 °C.", "A sealed thin-walled tube holds the pellets and the gases they release."],
      watch: "Watch out: the metal slowly picks up hydrogen and forms brittle hydrides. Above about 1,200 °C it reacts fast with steam and makes hydrogen, the lesson of Fukushima.",
    },
    {
      tab: "Vessel", name: "Pressure boundary", mat: "SA-508 low-alloy steel vessel · Alloy 690 tubes",
      pts: ["The vessel holds water at about 15.5 MPa and over 300 °C, so it stays liquid.", "A stainless-steel overlay on the inside protects the carbon steel from corrosion.", "Steam-generator tubes use nickel-based Alloy 690. Its high chromium resists the stress-corrosion cracking that hit older Alloy 600 tubes."],
      watch: "Watch out: neutrons embrittle the vessel steel and raise its ductile-to-brittle transition temperature. Test specimens inside the vessel are checked throughout its 60-year life.",
    },
    {
      tab: "Containment", name: "Containment building", mat: "Prestressed concrete with a steel liner",
      pts: ["Steel tendons squeeze the concrete so it can hold pressure after an accident without cracking through.", "A welded steel liner keeps the inside leak-tight.", "Walls about a metre thick also shield radiation and resist outside impacts."],
      watch: "Watch out: desert heat changes how thick concrete cures. Voids and tendon corrosion have to be found and repaired during construction and inspections.",
    },
  ];
  const tabs = $("#barrierTabs"), info = $("#barrierInfo");
  barriers.forEach((b, i) => {
    const t = document.createElement("button");
    t.innerHTML = `<span>${i + 1}</span>${b.tab}`;
    t.addEventListener("click", () => selectBarrier(i));
    tabs.appendChild(t);
  });
  $$("#barrierSvg .ring").forEach((r) => r.addEventListener("click", () => selectBarrier(+r.dataset.b)));
  function selectBarrier(i) {
    $$("#barrierTabs button").forEach((t, j) => t.classList.toggle("on", j === i));
    $$("#barrierSvg .ring").forEach((r) => r.classList.toggle("on", +r.dataset.b === i));
    const b = barriers[i];
    info.innerHTML = `<div class="fade-swap"><h4>${i + 1} · ${b.name}</h4><p class="mat">${b.mat}</p>
      <ul>${b.pts.map((p) => `<li>${p}</li>`).join("")}</ul><p class="watch">${b.watch}</p></div>`;
  }
  selectBarrier(0);

  /* ---------------- 08 regret ---------------- */
  const regretData = [
    { n: 1, base: 4.36, worst: 1.28, avg: 0.31, opt: 13, msg: "Cheapest in 13 of the 27 futures. But if batteries stay expensive or outages run long, it overpays by up to $1.28B a year." },
    { n: 2, base: 4.34, worst: 0.65, avg: 0.30, opt: 0, msg: "Our pick. Never the very cheapest, but never far off: whatever the future, it overpays by at most $0.65B a year, the lowest risk of any option." },
    { n: 3, base: 4.32, worst: 1.30, avg: 0.29, opt: 7, msg: "Cheapest at a 6% interest rate, by just $0.02B a year, but twice the worst-case risk of 2 units." },
    { n: 4, base: 4.42, worst: 1.99, avg: 0.47, opt: 7, msg: "A Barakah twin. The best choice if financed at 3% ($3.17B a year with no batteries). That's why we reserve the site for units 3 and 4." },
    { n: 5, base: 5.00, worst: 2.83, avg: 1.08, opt: 0, msg: "Too much nuclear. Costs climb quickly and it is never the best choice in any future." },
    { n: 6, base: 5.59, worst: 3.67, avg: 1.68, opt: 0, msg: "Too much nuclear. Costs climb quickly and it is never the best choice in any future." },
    { n: 7, base: 6.17, worst: 4.50, avg: 2.29, opt: 0, msg: "Too much nuclear. Costs climb quickly and it is never the best choice in any future." },
  ];
  const regret = $("#regret"), regretInfo = $("#regretInfo");
  regretData.forEach((d, i) => {
    const b = document.createElement("button");
    b.className = "rbar" + (d.n === 2 ? " best" : "");
    b.setAttribute("aria-label", d.n + " reactors");
    b.innerHTML = `<em>$${d.worst.toFixed(2)}</em><i data-h="${(d.worst / 4.5) * 100}"></i><span>${d.n}</span>`;
    b.addEventListener("click", () => selectRegret(i));
    regret.appendChild(b);
  });
  function growRegret() {
    $$(".rbar", regret).forEach((b, i) => {
      const bar = $("i", b), h = +bar.dataset.h;
      setTimeout(() => {
        bar.style.height = `calc((100% - 28px) * ${h / 100})`;
        $("em", b).style.bottom = `calc((100% - 28px) * ${h / 100} + 30px)`;
      }, i * 70);
    });
  }
  new IntersectionObserver((en, obs) => { if (en[0].isIntersecting) { growRegret(); obs.disconnect(); } }, { threshold: 0.4 }).observe(regret);
  function selectRegret(i) {
    const d = regretData[i];
    $$(".rbar", regret).forEach((b, j) => b.classList.toggle("on", j === i));
    regretInfo.innerHTML = `<div class="fade-swap"><h4>${d.n} × APR1400</h4>
      <div class="pd-grid"><div><b>$${d.base.toFixed(2)}B</b><span>cost/yr, base case</span></div>
      <div><b>$${d.worst.toFixed(2)}B</b><span>worst-case regret</span></div>
      <div><b>${d.opt}/27</b><span>futures where it's cheapest</span></div></div>
      <p class="pd-text">${d.msg}</p></div>`;
  }
  selectRegret(1);

  /* ---------------- 09 quiz ---------------- */
  const quiz = [
    { s: "Nuclear makes the cheapest kWh in Saudi Arabia.", a: "myth", why: "Solar was bid at 1.24 ¢/kWh at Sudair. An APR1400 costs about 6.8 ¢/kWh. Nuclear earns its place with firm power, not cheap energy." },
    { s: "Each APR1400 frees about 44,000 barrels of oil a day.", a: "fact", why: "11.04 TWh a year at 40% oil-plant efficiency is about 44,500 barrels a day, worth around $1.3B a year at $80." },
    { s: "Any 125 TWh of clean power meets the 30% CO₂ target.", a: "myth", why: "Replacing an average slice cuts only 25%. Replacing oil first cuts 34.7%, even after counting the CO₂ from building the plants." },
    { s: "Batteries beat nuclear for outages of any length.", a: "myth", why: "At $150/kWh batteries win up to about 24 hours. Past that, nuclear is the cheaper firm power. At $75/kWh the crossover moves to about 48 hours." },
    { s: "Stretching a reactor licence from 60 to 80 years cuts its cost by a quarter.", a: "myth", why: "Money spent decades from now is worth less today. Discounted at 6%, the extra 20 years cut the cost by only 1.3%." },
    { s: "Our 2-reactor plan is the same size as Saudi Arabia's planned first nuclear plant.", a: "fact", why: "2 × 1,400 MW = 2.8 GW, matching the two-reactor plant planned at Khor Duwaiheen. The optimizer chose it by minimizing risk, not by copying it." },
  ];
  const qBox = $("#quizBox"), qScore = $("#quizScore");
  let answered = 0, right = 0;
  quiz.forEach((q, i) => {
    const d = document.createElement("div");
    d.className = "q reveal";
    d.innerHTML = `<p class="s">${i + 1}. ${q.s}</p>
      <div class="btns"><button data-v="myth">Myth</button><button data-v="fact">Fact</button></div>
      <p class="ans"></p>`;
    $$("button", d).forEach((b) => b.addEventListener("click", () => {
      if (d.classList.contains("done")) return;
      const ok = b.dataset.v === q.a;
      d.classList.add("done", ok ? "right" : "wrong");
      b.classList.add("pick");
      $(".ans", d).innerHTML = `<span class="tag" style="color:${ok ? "var(--wind)" : "var(--co2)"}">${ok ? "CORRECT" : "NOT QUITE"} · ${q.a.toUpperCase()}.</span>${q.why}`;
      answered++; if (ok) right++;
      if (answered === quiz.length) {
        const msg = right === quiz.length ? "Perfect. You could join Group 2." : right >= 4 ? "Strong. You think like an engineer." : "Now you know more than most.";
        qScore.textContent = `You got ${right} / ${quiz.length}. ${msg}`;
        qScore.classList.add("in");
      }
    }));
    qBox.appendChild(d);
    io.observe(d);
  });

  /* ---------------- share ---------------- */
  $("#shareBtn").addEventListener("click", async () => {
    const data = { title: "The Sun Sets. The Grid Can't.", text: "Clean power for a quarter of Saudi Arabia, with nuclear to carry the night.", url: location.href.split("#")[0] };
    const btn = $("#shareBtn");
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); btn.textContent = "Link copied!"; setTimeout(() => (btn.textContent = "Share this story"), 2000); }
    } catch (e) { /* user cancelled */ }
  });
})();

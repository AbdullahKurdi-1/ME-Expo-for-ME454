"use strict";
// Night Shift: grid model. One playable day per round, 06:00 to 06:00, in steps of 15 minutes.
// Scale follows the ME 454 scenario: ~500 TWh/yr demand, gas 2/3 and oil 1/3 of fossil supply,
// baseline ~215 Mt CO2/yr, oil displaced first (it sits at the top of the dispatch stack).
const SIM = (() => {
  const RAW = [52, 50, 48, 47, 46, 46, 48, 51, 54, 57, 60, 63, 65, 67, 68, 68, 67, 65, 64, 64, 63, 61, 58, 55];
  const K = 1370 / RAW.reduce((a, b) => a + b, 0);
  const DEMAND = RAW.map((v) => v * K);          // GW by clock hour; 1,370 GWh/day = 500 TWh/yr

  const C = {
    gas: 40,                                      // GW of gas plants, kept all game
    oil: [30, 27, 24, 20, 16],                    // GW of oil plants still running each round (old units retire)
    years: [2028, 2031, 2034, 2037, 2040],
    budget: 11,                                   // $B added each round; unspent money carries over
    eff: 0.88,                                    // battery round-trip efficiency
    steps: 4,                                     // steps per hour
    dr: 0.06, drHours: 2,                         // "save power" appeal: -6% demand for 2 hours, once per night
    co2: { oil: 0.63, gas: 0.33, solar: 0.048, wind: 0.012, nuclear: 0.012 },   // kt per GWh (= Mt per TWh)
    plan: { solar: 4, wind: 2, battery: 4, apr: 2, smr: 1 },                     // the group's reference mix
  };

  const SITES = {
    jouf: { name: "Al Jouf", ll: [39.87, 29.81], kinds: ["solar", "wind"] },
    yanbu: { name: "Yanbu–Umluj", ll: [37.62, 24.58], kinds: ["wind"] },
    sudair: { name: "Sudair", ll: [45.92, 25.59], kinds: ["solar"] },
    shuaibah: { name: "Al Shuaibah", ll: [39.55, 20.72], kinds: ["solar"] },
    bisha: { name: "Bisha", ll: [42.6, 19.99], kinds: ["solar"] },
    gulf: { name: "Khor Duwaiheen", ll: [50.84, 24.72], kinds: ["apr"] },
    neom: { name: "NEOM", ll: [35.07, 28.08], kinds: ["smr"] },
    riyadh: { name: "Riyadh", ll: [46.72, 24.69], kinds: ["battery"] },
    jeddah: { name: "Jeddah", ll: [39.17, 21.55], kinds: ["battery"] },
    dawadmi: { name: "Dawadmi", ll: [44.39, 24.51], kinds: ["battery"] },
    rabigh: { name: "Rabigh", ll: [39.03, 22.8], kinds: ["battery"] },
  };

  const CARDS = {
    solar: { name: "Solar farm", cost: 3.7, gw: 8, lead: 0, max: 2, stat: "8 GW at noon · 0 at night",
      note: "Cheap clean energy. Sleeps at sunset." },
    wind: { name: "Wind farm", cost: 5.85, gw: 4.68, lead: 0, max: 2, stat: "4.7 GW · varies by the hour",
      note: "Often breezier after dark. Not always." },
    battery: { name: "Battery hub", cost: 2.1, gwh: 14, gw: 3.5, lead: 0, max: 2, stat: "14 GWh · 3.5 GW",
      note: "Charges from solar. You decide when to release it." },
    apr: { name: "APR1400", cost: 6.2, gw: 1.4, lead: 2, max: 2, stat: "1.4 GW · day and night",
      note: "Big and steady. Takes about 8 years to build." },
    smr: { name: "Small reactor", cost: 2.7, gw: 0.3, lead: 1, max: 4, stat: "0.3 GW · day and night",
      note: "Smaller, faster to build, pricier per MW." },
  };

  const EVENTS = {
    clear: { name: "Clear skies", text: "An ordinary hot day." },
    heat: { name: "Heatwave", text: "Air conditioners run hard: demand +7% all day.", demand: 1.07 },
    dust: { name: "Dust storm", text: "Haze cuts solar output in half.", solar: 0.5 },
    calm: { name: "Windless night", text: "The wind dies after sunset.", calm: 0.12 },
    refuel: { name: "Reactor refuelling", text: "One reactor unit is offline.", refuel: true },
    breeze: { name: "Cool breeze", text: "Strong wind, milder heat: wind +40%, demand −3%.", wind: 1.4, demand: 0.97 },
  };

  function rng(seed) {                                          // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clock = (t) => (6 + t) % 24;                            // t = hours since 06:00
  function demandAt(h) {
    const i = Math.floor(h) % 24, f = h - Math.floor(h);
    return DEMAND[i] * (1 - f) + DEMAND[(i + 1) % 24] * f;
  }
  const solarAt = (h) => (h > 6 && h < 18 ? 0.8 * Math.sin((Math.PI * (h - 6)) / 12) : 0);

  function windProfile(seed, ev) {                              // capacity factor per step, mean ~0.4
    const r = rng(seed), n = 24 * C.steps, pts = [];
    for (let k = 0; k <= 25; k++) pts.push(0.75 + 0.5 * r());
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / C.steps, h = clock(t);
      const k = Math.floor(t), f = t - k, noise = pts[k] * (1 - f) + pts[k + 1] * f;
      let cf = 0.4 * (1 + 0.35 * Math.cos((2 * Math.PI * (h - 21)) / 24)) * noise * (ev.wind || 1);
      if (ev.calm && t >= 12) cf *= ev.calm;
      out.push(Math.min(0.95, cf));
    }
    return out;
  }

  // builds: [{kind, site, round}]; a unit runs from round + lead onwards
  function fleet(builds, round, ev = {}) {
    const f = { solar: 0, wind: 0, nuclear: 0, gwh: 0, bgw: 0, units: [] };
    for (const b of builds) {
      const c = CARDS[b.kind];
      if (round < b.round + c.lead) continue;
      if (b.kind === "solar") f.solar += c.gw;
      if (b.kind === "wind") f.wind += c.gw;
      if (b.kind === "battery") { f.gwh += c.gwh; f.bgw += c.gw; }
      if (b.kind === "apr" || b.kind === "smr") f.units.push(c.gw);
    }
    if (ev.refuel && f.units.length) f.units.sort((a, b) => b - a).shift();
    f.nuclear = 0.95 * f.units.reduce((a, b) => a + b, 0);
    return f;
  }

  function newDay(builds, round, evKey, seed) {
    const ev = EVENTS[evKey];
    return {
      round, evKey, ev, f: fleet(builds, round, ev), wind: windProfile(seed, ev), i: 0, t: 0,
      stored: 0, drLeft: 1, drUntil: -1, rows: [],
      tot: { demand: 0, oil: 0, gas: 0, un: 0, clean: 0, co2: 0, curt: 0, charged: 0, released: 0, unHours: new Set() },
    };
  }
  const done = (d) => d.i >= 24 * C.steps;

  function saveDemand(d) {                                      // the once-per-night appeal to save power
    if (d.drLeft <= 0) return false;
    d.drLeft = 0; d.drUntil = d.t + C.drHours;
    return true;
  }

  // One step. hold = the player is releasing storage.
  function step(d, hold, dry) {
    const dt = 1 / C.steps, t = d.t + dt / 2, h = clock(t), ev = d.ev, f = d.f;
    const D = demandAt(h) * (ev.demand || 1) * (t < d.drUntil ? 1 - C.dr : 1);
    const S = f.solar * solarAt(h) * (ev.solar || 1);
    const W = f.wind * d.wind[d.i];
    const N = f.nuclear;
    const oilCap = C.oil[d.round];
    let need = D - S - W - N, ch = 0, dis = 0;
    if (hold && d.stored > 1e-9) {
      dis = Math.min(f.bgw, d.stored / dt, Math.max(0, need));
    } else if (!hold && S > 0 && f.gwh - d.stored > 1e-9) {
      const spare = Math.max(0, -need) + Math.max(0, C.gas + oilCap - Math.max(0, need));
      ch = Math.min(f.bgw, (f.gwh - d.stored) / (C.eff * dt), S, spare);
    }
    need += ch - dis;
    const curt = Math.max(0, -need);
    const gas = Math.min(C.gas, Math.max(0, need));
    const oil = Math.min(oilCap, Math.max(0, need - gas));
    const un = Math.max(0, need - gas - oil);
    const row = { t: d.t, h, D, S, W, N, ch, dis, gas, oil, un, curt, oilCap, stored: d.stored };
    if (dry) return row;
    d.stored = Math.max(0, d.stored + ch * C.eff * dt - dis * dt);
    row.stored = d.stored;
    const T = d.tot;
    T.demand += D * dt; T.oil += oil * dt; T.gas += gas * dt; T.un += un * dt; T.curt += curt * dt;
    T.charged += ch * dt; T.released += dis * dt;
    T.clean += (S + W + N - curt - ch + dis) * dt;
    T.co2 += (oil * C.co2.oil + gas * C.co2.gas + S * C.co2.solar + (W + N) * C.co2.wind) * dt;
    if (un > 0.05) T.unHours.add(Math.floor(h));
    d.rows.push(row);
    d.i++; d.t = d.i / C.steps;
    return row;
  }

  // Shortfall the grid would have this step if storage stayed shut.
  const shortfall = (d) => step(d, false, true).un;

  // Typical year: a clear day with storage released after sunset. Used for the annual targets.
  const BASE = (() => {
    let co2 = 0, demand = 0, oilSum = 0;
    for (let h = 0; h < 24; h++) {
      const D = DEMAND[h], gas = Math.min(C.gas, D), oil = D - gas;
      co2 += oil * C.co2.oil + gas * C.co2.gas; demand += D; oilSum += oil;
    }
    return { co2, demand, oil: oilSum };                                      // kt/day and GWh/day
  })();
  function year(builds, round) {
    const d = newDay(builds, round, "clear", 7);
    while (!done(d)) step(d, d.t > 12 && d.t < 24);
    const T = d.tot, co2 = T.co2 + T.un * C.co2.oil;             // unmet demand counted as emergency oil
    return {
      share: (100 * T.clean) / T.demand,
      reduction: 100 * (1 - co2 / BASE.co2),
      mt: (co2 * 365) / 1000,
      twh: (T.clean * 365) / 1000,
      barrels: (Math.max(0, BASE.oil - T.oil - T.un) * 3.6e6) / (0.4 * 6120),     // barrels of oil freed per day
    };
  }

  return { C, SITES, CARDS, EVENTS, DEMAND, BASE, rng, clock, demandAt, fleet, newDay, step, done, shortfall, saveDemand, year };
})();
if (typeof module !== "undefined") module.exports = SIM;

# Build brief: "The Sun Sets. The Grid Can't."

Paste this whole file into an AI coding tool, or follow it by hand, to rebuild the same site.
Attach the group's poster and the "KSA Energy Mix – Optimized Results" PDF if you have them. Every number is also listed below.

---

## 1. What to build

A **mobile-first, single-page scrollytelling website** for an engineering expo. Visitors scan a QR code on their phone and scroll through a story with animations and touch interactions.

- **Topic:** the future of nuclear power in Saudi Arabia, comparing today's oil-and-gas grid with our group's optimized clean-energy plan.
- **Course / team:** ME 454 *Materials in Nuclear Power Plants*, Group 2, ME Expo 2026. Team: Abdullah Kurdi, Ali Al-yami, Ghaida Al-timyat, Nawaf Al-zahrani. Supervised by Prof. Zuhair Gasem.
- **Story arc:** the sun sets → today's problem → the key decision (oil first) → our plan → the night nuclear carries → the result → what oil and gas prices change → the materials that make it safe → our vision → quiz → team.
- **Tone:** confident, plain English, short sentences, honest about weaknesses (say where nuclear is *not* the answer). No hype words.

### Technical constraints
- Plain **HTML + CSS + vanilla JavaScript**. No framework, no build step, no libraries. Three files: `index.html`, `css/style.css`, `js/main.js`.
- Must run smoothly on a mid-range phone and be under ~100 KB total. Only external resource: Google Fonts.
- Design for a **390 px wide phone first**; content column is capped at 720 px on larger screens.
- No horizontal page scroll (the timeline scrolls sideways inside its own box only).
- Hosted free on GitHub Pages (static files, `.nojekyll` file in root).
- Respect `prefers-reduced-motion` (turn animations off).
- Touch targets at least 44 px tall (range sliders are 44 px tall with a 30 px thumb).

---

## 2. Visual identity

The site continues the poster: a **dark navy night** with three bright "energy" colours on it. Everything is dark mode. Colour has a fixed meaning and is used the same way everywhere.

### Colour palette (CSS variables)

| Variable | Hex | Meaning / use |
|---|---|---|
| `--bg` | `#0f1330` | Page background (deep navy) |
| `--bg2` | `#151a3f` | Secondary navy |
| `--text` | `#eef1ff` | Main text (soft white) |
| `--muted` | `#a3abd0` | Secondary text, labels, captions |
| `--sun` | `#ffc93c` | **Solar**; highlights, sliders, "ME EXPO" tag, barrels |
| `--wind` | `#3ee08f` | **Wind**; "passes", correct answers, CO₂-cut success |
| `--nuc` | `#3cc8ff` | **Nuclear**; the hero accent line, reactor outlines |
| `--co2` | `#ff6b5e` | **CO₂ / warning / fail** |
| `--oil` | `#ff8f3c` | **Oil** |
| `--gas` | `#8f86ff` | **Natural gas** |
| `--batt` | `#b9c3ef` | **Batteries** |

Supporting values:

- Card fill `rgba(255,255,255,.045)`, card/hairline border `rgba(255,255,255,.12)`, inset tiles `rgba(0,0,0,.22)`.
- Lead paragraph colour `#d6dbf5`.
- Night chapter background: vertical gradient `#0f1330 → #0a0d24 (30%) → #0a0d24 (70%) → #0f1330`. Team footer background `#0b0e26`.
- Warning callouts: `rgba(255,107,94,.1)` fill, 3 px `--co2` left border, text `#ffd4cf`.
- Dark text on bright fills (bars, chips, selected buttons): `#10132c`.
- Progress bar and "share" button gradient: `--sun → --wind → --nuc` (bar) and `--sun → --nuc` (button).

**Never** use one colour for two meanings. Solar is always yellow, wind green, nuclear cyan, oil orange, gas violet, batteries pale blue-grey, bad/CO₂ coral red.

### Typography
- **Display / body:** **Archivo** (Google Fonts), weights 400, 600, 800, 900. Fallback `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- **Numbers, labels, kickers, formulas, axis text:** **JetBrains Mono**, weights 500, 700. Fallback `ui-monospace, Menlo, Consolas, monospace`.
- Google Fonts link: `family=Archivo:wght@400;600;800;900&family=JetBrains+Mono:wght@500;700&display=swap`.

| Element | Style |
|---|---|
| Body | 17 px / 1.5, `--text` |
| Lead paragraph | 18 px, `#d6dbf5` |
| `h1` (hero) | Archivo 900, UPPERCASE, `clamp(44px, 13.5vw, 96px)`, line-height 1.05, letter-spacing −0.01em |
| `h2` (chapter title) | Archivo 900, UPPERCASE, `clamp(30px, 8.2vw, 48px)` |
| `h3` | Archivo 900, UPPERCASE, 22 px |
| Big stats | Archivo 900, `clamp(46px, 14vw, 64px)`, letter-spacing −0.02em; unit (TWh, Mt) at 0.5em |
| Kicker (small label above each title) | JetBrains Mono, 13 px, UPPERCASE, letter-spacing 0.2em, `--muted`; the chapter number sits in a small white box with navy text |
| Captions / notes | 14 px `--muted` |
| Formulas | JetBrains Mono 13 px on a dark tile |

Voice of the type: **huge, heavy, uppercase headlines** against small mono labels. Hero headline: line 1 white, line 2 `--nuc` cyan.

### Shape, spacing, motion
- Content column: max 720 px, 20 px side padding. Chapters have 88 px top / 72 px bottom padding and a 1 px `rgba(255,255,255,.06)` divider.
- Cards: radius **16 px**, 18 px padding, 1 px border. Chips: pill (radius 99 px). Bars: radius 8–13 px.
- **One easing curve everywhere:** `cubic-bezier(.2,.8,.2,1)` (fast start, soft landing). Durations: reveal 0.7 s, bar growth 1.0–1.4 s, button state 0.25 s.
- Every block fades in and slides up 26 px when it scrolls into view (IntersectionObserver, adds class `.in`).
- Big numbers count up from 0 over 1.4 s (ease-out cubic) when first seen.
- Bars grow from 0 to their width when first seen, staggered by 0.15–0.3 s.

### Fixed UI
- **Progress bar:** 3 px at the very top, scales 0→100% with scroll, gradient sun→wind→nuc.
- **Chapter pill:** appears at the top centre after the hero ("03 · THE PLAN"), frosted dark pill (`rgba(15,19,48,.82)` + backdrop blur), mono 11 px, updates as you scroll.

---

## 3. The hero (most important moment)

A **sticky full-screen scene, 230 vh tall**, driven by scroll progress `p` (0→1):

- **Sky:** two stacked layers. Dusk gradient (top→bottom) `#2a2f6b → #6b4a8a (45%) → #e3795e (78%) → #ffb35c`. Night gradient `#0b0f2a → #141a44 (60%) → #222a63`. Night opacity eases in from p=0.05 to 0.75.
- **Stars:** 70 tiny white dots at random positions in the top 62%, twinkling (3 s loop); fade in from p=0.3 to 0.9.
- **Sun:** yellow circle (`#ffc93c`) with an orange-gold radial glow at the right, **sinks 95 units** as you scroll.
- **Silhouette (SVG):** two dune layers (`#1d2350` far, `#141a40` near), two white wind turbines with blades spinning forever (3.2 s and 2.6 s), and **two reactor domes** (dome outlines `#3cc8ff`, 2 px) whose cyan glow turns on at p=0.45–0.85.
- **Text:** top bar "ME EXPO · 2026" (yellow "ME EXPO") left, "ME 454 · GROUP 2" right, in mono. Headline "THE SUN SETS." appears on load; **"THE GRID CAN'T." fades in in cyan once p > 0.28.** Subtitle: *"Clean power for a quarter of Saudi Arabia, with nuclear to carry the night."*
- **Scroll cue:** "SCROLL TO BEGIN" with a mouse-wheel icon at the bottom, fades out near the end of the hero.

---

## 4. Chapters (content, data and interactions)

Each chapter: small kicker (`01 TODAY`), a big uppercase title, a lead paragraph, then cards.

### 01 · Today: *"Every kilowatt-hour is paid for in fuel we could export."*
- Three count-up stats: **500 TWh** a year, all from oil & gas · **215 Mt** of CO₂ a year (coral) · **1 in 3** kWh made by burning oil.
- **Bulbs card:** nine light-bulb icons (3 orange = oil, 6 violet = gas), flickering. Tapping one shows a text about that fuel (oil: ~40% efficient, 0.630 Mt CO₂/TWh; gas: ~60% efficient, 0.330 Mt/TWh).
- **Split bars:** "Energy" bar Oil 167 | Gas 333 TWh; "CO₂" bar Oil 105 | Gas 110 Mt. Caption: oil is a third of the power but about half the CO₂.
- **Swipeable timeline** (horizontal scroll-snap cards): Decades, burning crude · 2010 K.A.CARE founded · 2016 Vision 2030 · 2017 renewables program (NREP) · 2021 Sakaka 900 GWh/yr and Sudair 1.5 GW bid at 1.239 ¢/kWh · 2022 Dumat Al Jandal wind, 400 MW at 40% · 2024 Barakah next door (four APR1400s, ~25% of UAE power) · 2026 Khor Duwaiheen chosen for KSA's first 2.8 GW plant · "Our plan →".

### 02 · Oil first: *"Which fire do we put out first?"*
- Brief: supply 125 TWh clean (25% of 500) and cut CO₂ by at least 30%.
- Two-option toggle: **Replace an average slice** → 25.0%, **fails** (coral bar, "CO₂ cut · fails"). **Replace oil first** → 34.7%, **passes** (green bar).
- Animated meter 0–50% with a white **30% target** line, a big number that counts to the value, and a mono formula line:
  - average: `125 TWh × 0.430 ÷ 215 Mt = 25.0%`
  - oil first: `125 × 0.630 ÷ 215 = 36.6% gross, 34.7% after counting the CO₂ from building the plants`.

### 03 · The plan: *"Sun for the day. Wind for the evening. Nuclear for the night."*
- Tappable mix bar (grows in): **SOLAR 68 | WIND 33 | NUC 24** (widths 54.2 / 26.4 / 19.4%). Two chips: "+ 55.1 GWh batteries" and "Show everything on the map".
- A detail card swaps with a short fade for each choice:

| | Solar | Wind | Nuclear | Batteries |
|---|---|---|---|---|
| Energy | 67.8 TWh/yr | 32.8 TWh/yr | 24.5 TWh/yr | 55.1 GWh |
| Units | 78.9 M panels (400 W) | 1,560 turbines × 6 MW | 2 × APR1400 (2,800 MW) + 1 SMR (300 MW) | 55.1 GWh |
| Capacity | 31.6 GWp (23.4 GW AC) | 9.36 GW | CF 90% | 88% round-trip |
| CAPEX | $14.4B | $11.7B | $15.0B ($12.3B + $2.7B) | $8.3B |
| Other | 468 km² | CF 40% | Khor Duwaiheen + NEOM | 2.3 GW for 24 h |

- **Map card:** hand-drawn SVG outline of Saudi Arabia with pulsing pins (nuclear pins are hollow rings, the rest filled). Tapping a technology dims the other pins. Sites: Khor Duwaiheen (2 APR1400), NEOM (SMR); wind: Dumat Al Jandal, Yanbu–Umluj; solar: Al Jouf, Sudair, Al Shuaibah, Bisha; batteries: Riyadh, Dawadmi, Jeddah, Rabigh. Caption: "Site positions are approximate."
- Totals row: **$49.4B** to build · **$4.34B** a year all-in · **3.47¢** per kWh.

### 04 · The night: *"Batteries cover one night. Past 24 hours, nuclear wins."* (cyan on the second sentence)
- Card "How long is the dark? Drag to find out."
  - Night-sky panel with a label that changes with the slider (normal night / night + dusty morning / two-day sandstorm / windless heat wave); the sky turns brown above 30 h.
  - Left: a stack of battery icons that grows (one icon per 6 hours) with "Batteries needed for 1 kW: N kWh". Right: **one** reactor dome that never changes ("1 kW, any duration").
  - Slider 4–72 h (default 24). Battery price chips **$75 / $150 / $250 per kWh** (default $150).
  - Two horizontal cost bars: Battery = `hours × price × 0.131`, Nuclear = **$460** (constant). Verdict text: batteries cheaper / about even (crossover at N h) / nuclear cheaper (batteries cost X× more).
  - SVG line chart: x = hours (0–72), y = $/kW-yr (0–2,400); three grey-blue battery lines (one per price, selected one bright), a cyan flat nuclear line at $460, a white dot at the crossover (≈ 23–24 h at $150, ≈ 48 h at $75), and a dashed yellow cursor following the slider.
- Second card: "Our 5.7 GW of firm power" as a segmented bar: Nuclear 2.95 | Battery 2.30 | Wind 0.47 GW (solar 0). Note that 2 × APR1400 hold 2.8 GW steady, matching KSA's planned first plant.

### 05 · The result: *"Drag from today to our plan."*
- Slider 0→100% morphs a stacked bar (TWh): Oil 166.7→41.7, Gas 333.3 (constant), Solar 0→67.8, Wind 0→32.8, Nuclear 0→24.5; legend with live numbers; three tiles: CO₂ (215 → 140 Mt), CO₂ cut (0 → −34.7%, turns green at ≥ 30%), barrels freed (0 → 504k/day). The slider auto-glides to the plan the first time it is seen, unless the visitor touches it.
- Three headline stat boxes: **−35%** CO₂ (target was −30%) · **504k** barrels of oil freed per day · **$4.3B** a year to run.
- A short link points to chapter 06 for the oil and gas price calculations.

### 06 · The cost: *"What if oil or gas gets cheaper, or dearer?"*
- Two sliders: oil $20–150/bbl (default $80, presets $50/$80/$110) and gas $1–20/MMBtu (default $6, presets $3/$6/$12). Fuel is valued at export (opportunity) prices.
- Step 1, fuel cost of one kWh, every line shown live: oil `3.6 GJ ÷ 0.40 ÷ 6.12 GJ/bbl = 1.471 bbl/MWh × price`; gas `3.6 GJ ÷ 0.60 ÷ 1.055 GJ/MMBtu = 5.687 MMBtu/MWh × price`; clean plan `$4.34B ÷ 125 TWh = 3.47 ¢/kWh` at any price. Bars compare the three.
- Step 2, yearly bill: today `166.7 TWh × oil $/MWh + 333.3 TWh × gas $/MWh`; with our plan `41.7 TWh oil + 333.3 TWh gas + $4.34B`; saving = difference ($10.4B at $80/$6). Barrel icons: 1 = $2B of freed oil.
- Step 3, which fuel to replace: table for oil first / average slice / gas first with fuel value saved and net (value − $4.34B). Break-even prices: oil first $23.6/bbl, gas first $6.11/MMBtu. Oil first beats gas first whenever oil $/bbl ÷ gas $/MMBtu > 3.87. Line chart of net saving vs oil price for all three.
- CO₂ cut does not depend on prices.

### 07 · Materials: *"Four walls between the fuel and you."* (course-specific chapter)
- SVG of four concentric rings, tappable, plus four tabs. Each shows material, 3 bullets and a red "Watch out" callout:
  1. **Fuel pellet**, UO₂ ceramic (melts ~2,800 °C; traps fission products; poor heat conduction, swelling/cracking).
  2. **Cladding**, zirconium alloy (low neutron absorption; hydride brittleness; fast steam reaction above ~1,200 °C, the Fukushima lesson).
  3. **Pressure boundary**, SA-508 low-alloy steel vessel with stainless overlay, Alloy 690 steam-generator tubes (15.5 MPa, >300 °C; neutron embrittlement; Alloy 690 resists the stress-corrosion cracking of Alloy 600).
  4. **Containment**, prestressed concrete with steel liner (tendons, leak-tight liner, ~1 m walls; desert-heat curing, tendon corrosion).
- "Built for the Saudi climate" four small cards: hot Gulf seawater, desert heat, sand & dust, low seismicity.

### 08 · Our vision: *"Decide now. Adapt later."*
- Reactors take ~8 years to build; solar, wind and batteries 1–2. We tested 1–7 APR1400 units across 27 futures (interest rate 3/6/9% × battery price $75/150/250 × outage 12/24/48 h).
- Bar chart of **worst-case regret ($B/yr)**, tappable: units 1–7 → 1.28, **0.65**, 1.30, 1.99, 2.83, 3.67, 4.50. Bar 2 is the pick (cyan). Detail tile shows base-case cost (4.36, 4.34, 4.32, 4.42, 5.00, 5.59, 6.17), regret, and in how many of the 27 futures it is cheapest (13, 0, 7, 7, 0, 0, 0).
- Vertical roadmap with a gradient line: **2026 Decide** (2 × APR1400 at Khor Duwaiheen, reserve units 3–4) → **2027–30 Build the fast stuff** → **~2034 The reactors switch on** → **Beyond: Adapt** (add units 3–4 if financing is ~3%, otherwise add batteries).
- Closing quote with a yellow left border: *"Three quarters of the oil we burn for power, sold instead of burned. And a grid that keeps running after the sun sets."*

### 09 · Myth or fact? *"Test yourself."*
Six cards with Myth / Fact buttons; answering shows green (correct) or coral (wrong) and a one-paragraph explanation; a score appears after the last one.
1. Nuclear makes the cheapest kWh in KSA → **Myth** (solar 1.24 ¢ vs APR1400 ~6.8 ¢).
2. Each APR1400 frees ~44,000 barrels/day → **Fact**.
3. Any 125 TWh of clean power meets the 30% target → **Myth** (25% vs 34.7%).
4. Batteries beat nuclear for outages of any length → **Myth** (crossover ~24 h at $150, ~48 h at $75).
5. A 60→80-year licence cuts reactor cost by a quarter → **Myth** (only 1.3% once discounted at 6%).
6. Our 2-reactor plan is the same size as KSA's planned first plant → **Fact** (2 × 1,400 = 2.8 GW).

### Footer / team
Names in two columns, course name, "Supervised by Prof. Zuhair Gasem", a full-width gradient **Share this story** button (Web Share API, falls back to copying the link), and two collapsible sections: **Assumptions & method** and **References**.
Must include the robustness flag: the 30% target holds only if the gas fleet averages ≥ 45.5% efficiency; we assume 60%.

---

## 5. Key numbers and formulas (source of truth)

- Baseline: 500 TWh = 166.7 oil (η 40%, 0.070 kg/MJ) + 333.3 gas (η 60%, 0.055 kg/MJ). CO₂ 105 + 110 = **215 Mt**. Intensity oil 0.630, gas 0.330, average 0.430 Mt/TWh. Target cut ≥ 64.5 Mt (final ≤ 150.5 Mt).
- Plan: 125 TWh clean = Solar 67.8 + Wind 32.8 + Nuclear 24.5 (22.1 APR1400 + 2.4 SMR). Lifecycle CO₂ 4.1 Mt (IPCC AR5: nuclear 12, wind ≈12, solar 48 g/kWh). Final emissions `215 − 78.75 + 4.1 = 140.3 Mt` → **34.7% cut**.
- Capacity factors: APR1400 90%, SMR 90%, wind 40% (Dumat Al Jandal), solar panel 25.4% (Sakaka 900 GWh ÷ 405 MWp, not the 34.25% AC figure).
- Costs (6% real discount): APR1400 6.78 ¢/kWh, SMR 11.07 ¢/kWh; solar and wind use real Saudi tariffs 1.24 ¢ and 1.99 ¢. Total CAPEX $49.4B, $4.34B/yr, 3.47 ¢/kWh.
- Firm power: floor 5.71 GW for 24 h; nuclear firm cost ≈ $460 per kW-yr; battery firm cost = `hours × price × 0.131`; breakeven `H* = 460 ÷ (0.131 × price)`.
- Barrels freed: `125 TWh × 3.6e9 MJ ÷ 0.40 ÷ 6,120 MJ/bbl = 184 M bbl/yr = 504k bbl/day` (~59% of KSA's 860 kboe/d utilities displacement target).

### Claims to avoid
"Nuclear is the cheapest kWh in KSA" · "extending the licence cuts costs 25%" · "SMRs at $6 M/MW" · "two reactors remove a quarter of the oil" (the *whole plan* removes ~75% of oil-fired power; two reactors alone replace ~13%).

### Content not from the report (verify before presenting)
The timeline dates (2010, 2016, 2017, 2024) and all the chapter 06 materials facts come from general knowledge. Check them against course slides.

---

## 6. Build and QA checklist

1. Build the hero first and make it feel right on a phone.
2. Add chapters in order; use the data tables above, not rounded guesses.
3. Test on a 390 × 844 viewport: no horizontal scroll, all buttons tappable, text never clipped.
4. Check every interaction: toggle, bulbs, mix bar + map, hours slider + price chips, both result sliders, barrier rings/tabs, regret bars, all six quiz questions, share button.
5. Confirm there are no console errors and `prefers-reduced-motion` still shows all content.
6. Publish with GitHub Pages (Settings → Pages → Deploy from a branch → root), then make a QR code of the live URL (error-correction level H, navy `#0f1330` on white, at least 4 cm printed).

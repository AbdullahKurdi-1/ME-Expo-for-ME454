# Power the Kingdom: Night Shift

A grid strategy + action game for the ME 454 Group 2 expo. Play `power-the-kingdom-night-shift.html` (one self-contained file, works offline) or the dev version `index.html`.

## How it plays
Five rounds: 2028, 2031, 2034, 2037, 2040. Each round:
1. **Build.** You get $11B a round (unspent money carries over). Buy project cards and tap a site on the map.
   Solar, wind and batteries run right away. A small reactor runs next round. An APR1400 runs two rounds later, so after 2034 it is too late.
2. **Run the day** (06:00 to 06:00). Old oil plants retire every round (30 → 16 GW) and gas stays at 40 GW. Above that limit, only clean power keeps the lights on.
   Batteries fill from solar automatically. **Hold the storage button** (or the space bar) to release that energy. **Save power** cuts demand 6% for 2 hours, once per night.
3. **Weather.** Each round shows a forecast of two possible events: heatwave, dust storm, windless night, reactor refuelling or cool breeze. One of them happens.
4. **Lose a heart** for every night with a blackout. Lose all three, or black out in 2040, and the grid fails.
5. **Win** by reaching 25% clean power and ≥30% lower CO₂ in 2040 (a typical clear-sky day ×365, with unmet demand counted as oil), with the lights on.

The group's own mix (4 solar farms, 2 wind farms, 2 APR1400, 1 SMR, 4 battery hubs, ≈$50B) reaches about 126 TWh, −35% CO₂ and ≈484,000 barrels/day freed in this model, close to the report's 125 TWh, −34.7% and ≈504,000.

## Files
- `js/sim.js` grid model: demand curve, dispatch (clean → storage → gas → oil → blackout), cards, sites, events, yearly results. Pure; runs in Node.
- `js/day.js` live day loop, chart, storage button.  `js/ui.js` build phase, reports, final screen.
- `style.css`, `index.html`, `assets/` (art and fonts from the original Power the Kingdom game; fonts SIL OFL).
- `build.py` bundles everything into the single HTML file: `python3 build.py`.

Simplified teaching model of the project scenario. Not a forecast.

# Core Dive

A nuclear trivia game for the ME 454 expo. It is live at
https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/core-dive/ and linked from the three-line menu on every page.

## How to play

- You are a neutron outside the plant. There are 7 prompts, such as "Name a radioactive element".
- You give one answer per prompt and have 25 seconds.
  - A wrong guess costs 2 seconds, and you can try again.
  - If you make a typo, the game suggests the fix and you tap DIVE again to confirm it.
- The rarer your correct answer, the more points you score and the deeper you go:
  plant site → containment building → steam generator → pressure vessel → core → fuel rod → fuel pellet → U-235 nucleus.
  Each barrier you pass names its material, such as the concrete and liner, Alloy 690, SA-508 steel or zirconium alloy.
- At the end you see how deep you went, what each layer is made of, and a result you can share.
- "Today's core" gives everyone the same 7 prompts on the same day. "Free dive" picks 7 at random.

## Tiers

| Tier | Share of people who give the answer | Points |
|---|---|---|
| Background | 15% or more | 10 |
| Stable | 6 to 15% | 25 |
| Enriched | 2 to 6% | 40 |
| Fissile | 0.7 to 2% | 60 |
| Critical | 0.2 to 0.7% | 80 |
| Fission | under 0.2% | 100 |
| Scram | the time runs out | 0 |

The share for each answer is our own estimate of how often people would give it, based on how common it is in web searches and everyday talk.
The game does not query Google live, so it works without a network at the expo.

## Files

- `index.html` and `style.css`: the page.
- `js/data.js`: 19 prompts. Each answer has aliases and an estimated weight; near-misses carry a reason (for example, "Saudi Arabia: not yet!").
- `js/engine.js`: tiers, reactor layers, answer matching (aliases, plurals, typos, isotope forms such as U235, 235U and uranium-235), and the daily prompt pick.
- `js/scene.js`: the reactor art (SVG drawn in code), the particle effects and the sound (Web Audio).
- `js/game.js`: the game flow.

To add a prompt, add an entry to `BANK` in `js/data.js` in the form `"Name/alias:weight|..."`.
Fonts come from `../game/assets` (licences are there).

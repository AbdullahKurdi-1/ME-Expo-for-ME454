# Core Dive

A nuclear trivia game for the ME 454 expo. It is live at
https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/core-dive/ and linked from the three-line menu on every page.

## How to play

- You are a neutron outside the plant. There are 7 prompts, such as "Name a radioactive element".
- You give one answer per prompt and have 25 seconds.
  - A wrong guess costs 2 seconds, and you can try again.
  - If you make a typo, the game suggests the fix and you tap DIVE again to confirm it.
- Every prompt takes you one layer deeper, so all 7 layers are seen in one game:
  containment building → steam generator → pressure vessel → core → fuel rod → fuel pellet → U-235 nucleus.
  The gauge on the right shows where you are in the whole reactor.
- The rarer your correct answer, the deeper you sink into that layer and the more points you score.
  Each barrier you pass names its material, such as the concrete and liner, Alloy 690, SA-508 steel or zirconium alloy.
- Your total score gives you a rank: Site visitor (0), Containment inspector (100), Steam engineer (180), Vessel specialist (260),
  Core physicist (340), Fuel designer (420), Materials scientist (500) or Nucleus diver (580 and over).
- At the end you see how deep you went, what each layer is made of, and a result you can share.
- "Today's core" gives everyone the same 7 prompts on the same day. "Free dive" picks 7 at random.
  Every dive has at least 2 prompts on nuclear materials and 2 on Saudi Arabia.
- At the end, players can put their name on the leaderboard. It has two tabs: "Today's core" (everyone had the same prompts) and "All dives".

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
- `js/data.js`: 33 prompts, including 10 on nuclear materials and 9 on Saudi Arabia. Each answer has aliases and an estimated weight; near-misses carry a reason (for example, "Saudi Arabia: not yet!").
- `js/engine.js`: tiers, reactor layers, answer matching (aliases, plurals, typos, isotope forms such as U235, 235U and uranium-235), and the daily prompt pick.
- `js/pixel.js`: the pixel-art renderer and the sound.
  - The art is drawn in code on one low-resolution canvas and scaled up with crisp pixels.
  - The reactor is one continuous dive: the neutron moves further down with every answer, and rarer answers move it further.
  - Each layer has its own animations (gulls, waves, crane, bubbles, coolant flow, control rods, Cherenkov sparkles, fission sparks, and a nucleus splitting).
  - Every tier has its own creature, and a FISSION answer plays a cutscene: a neutron leaves the plant and splits a U-235 nucleus.
  - The sound is made with Web Audio.
- `js/game.js`: the game flow.

After changing any file, raise the `?v=` number on the links in `index.html` so browsers fetch the new version.
To add a prompt, add an entry to `BANK` in `js/data.js` in the form `"Name/alias:weight|..."`.
Fonts are in `assets/fonts`, each with its SIL Open Font License: Jersey 10, Pixelify Sans and Silkscreen.

## Leaderboard

`js/board.js` saves scores, and `js/config.js` says where they go.

- **Not set up (the default):** scores stay on the device they were played on. This is fine if everyone plays on the one booth iPad.
- **Shared by everyone:** connect a free Firebase Realtime Database, and every phone and iPad shares one live board.
  1. Go to https://console.firebase.google.com, choose **Add project** (for example `core-dive`). Google Analytics can stay off.
  2. Open **Build → Realtime Database → Create database**, pick a location (Belgium, `europe-west1`, is closest to Saudi Arabia) and start in **locked mode**.
  3. In the **Rules** tab, paste the contents of `firebase-rules.json` and press **Publish**.
     - With these rules, the site can only add new scores. Nobody can edit or delete scores from the site.
     - Names must be 2 to 16 characters, and scores must be between 0 and 700.
  4. Copy the database URL shown at the top of the **Data** tab (for example `https://core-dive-12345-default-rtdb.europe-west1.firebasedatabase.app`) into `js/config.js`.
- **Removing a name:** delete the entry in the Firebase **Data** tab.
- **Booth TV:** open `core-dive/#leaderboard` to show the board full screen. It refreshes every 15 seconds.
- **If the network drops:** a score is kept on the device instead, and the player is told.

The free Spark plan is far more than an expo needs.

# The Sun Sets. The Grid Can't.

An interactive, mobile-first story website for **ME 454 · Materials in Nuclear Power Plants, Group 2 (ME Expo 2026)**.
It covers the future of nuclear power in Saudi Arabia, comparing today's oil-and-gas grid with our optimized 125 TWh clean-energy plan.

**Live site (after publishing):** https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/

## Chapters

| # | Chapter | Interaction |
|---|---------|-------------|
| Hero | The sun sets as you scroll, stars come out, the reactors light up | scroll |
| 01 | Today: 500 TWh, 215 Mt CO₂, timeline from 2010 to 2026 | tap the bulbs, swipe the timeline |
| 02 | Why "oil first" | toggle between the two strategies |
| 03 | The plan: solar, wind, nuclear, batteries | tap the mix bar to see stats and map pins |
| 04 | The night: batteries vs. nuclear for firm power | drag the hours slider, pick a battery price |
| 05 | The result: today vs. our plan, the barrel dividend | drag the before/after and oil-price sliders |
| 06 | Inside the APR1400: four material barriers | tap the rings |
| 07 | Our vision: robust reactor count and roadmap | tap the regret bars |
| 08 | Myth or fact quiz | answer 6 questions |

## Files

```
index.html          page content (edit text here)
css/style.css       design
BRIEF.md            full design brief to rebuild the site
js/main.js          animations and interactive data
js/menu.js          three-line menu (top right) linking the story site and both games
game/               "Night Shift" game, live at /game/ (see game/README.md)
core-dive/          "Core Dive" nuclear trivia game, live at /core-dive/ (see core-dive/README.md)
assets/qr-code.png  QR code pointing at the live site
assets/qr-code.svg  same QR code, vector, for printing large
```

No build step, frameworks or libraries. Open `index.html` in a browser to preview it locally.

## Publish with GitHub Pages (free)

1. On GitHub, open the repository, then go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Pick the branch that holds these files and folder **/ (root)**, then click **Save**.
   Right now that is `claude/admiring-brahmagupta-bntf73` (the repo has no `main` branch yet).
   If you'd rather use `main`, first rename the branch under **Code → Branches**, then pick `main`.
4. Wait 1–2 minutes and refresh. The page shows *"Your site is live at https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/"*.
5. Open that link on your phone to check it, then print `assets/qr-code.png` (or `.svg`).

The URL does not depend on the branch name, so the QR code works either way.
Any later push to the published branch updates the live site within a minute or two; the QR code stays the same.

### Expo-day tips

- Print the QR code at least 4 × 4 cm, with the white border around it. Put a short URL under it as a fallback.
- Test the scan at the booth on both iPhone and Android before visitors arrive.
- Expo Wi-Fi is often slow. The site is under 100 KB and needs no downloads apart from the font, so it loads quickly on mobile data too.

# Farkle — KCD2 Dice

A two-player, pass-and-play Farkle dice game with 3D graphics, using the
Kingdom Come: Deliverance 2 rules. Built with React, TypeScript and
react-three-fiber. Installable as a PWA (fullscreen, works offline).

## Rules

- 6 dice, players alternate turns, first to the target score wins.
- After every roll you must set aside at least one scoring combination,
  then either roll the remaining dice or bank your turn total.
- A roll with no scoring dice is a **farkle** — the whole turn total is lost.
- If all six dice score (**hot dice**), you pick them all up and keep rolling.

| Combo | Points |
| --- | --- |
| Single 1 / 5 | 100 / 50 |
| Three 1s | 1000 |
| Three of a kind (2–6) | face × 100 |
| 4 / 5 / 6 of a kind | 2× / 4× / 8× the triple |
| Straight 1–5 / 2–6 | 500 / 750 |
| Full straight 1–6 | 1500 |

## Match modes (v1.1)

Choose **Single game**, **Best of 3** or **Best of 5** on the setup screen.

- Players alternate who starts each game.
- If a Bo3 reaches 1–1 (or a Bo5 reaches 2–2), the deciding game's starter is
  decided by a one-die roll-off each — ties are re-rolled until one die is higher.
- Scoring help is kept small. A **plaque on the table** shows **Set aside** (points you
  have already locked in this turn) and **Potential** (what the turn is worth if you
  bank right now, including the dice you've tapped). There is no "best available" hint
  and no amounts on the buttons.

## The Halls (v2.1)

Open **Halls of Fame & Shame** from the setup screen (or **Stats** after a match). Everything
is saved on the device.

- **🏆 Hall of Fame:** the five best banked turns (with who and when), best win streak,
  match run, hot-dice count, blessings used, plus the biggest win and the closest game.
- **🐈 Shame & Records:** win/loss records, farkle ranking, costliest farkle, farkle rate
  and the longest run of farkles.
- **Hold to reset all** wipes both halls. It needs a 1.5 s press-and-hold, so a stray tap can't.
- **Szotyi is not listed anywhere.** A player whose name contains "Szotyi" rolls rigged
  dice, so his turns, wins, streaks and games are never recorded. The opponent's own
  record of that game still counts. Szotyi entries saved by older versions are dropped
  when the halls load.

## Fun mode & special dice (v2.0)

Turn on **Fun mode** on the setup screen (it's off by default and remembered).

- **🐾 Szotyi's Blessing:** once per game, when you farkle, the cat card glows and
  you can spend the blessing for a free reroll of the dice you just rolled ("Szotyi
  forgives you"). Your turn points and the dice you set aside stay.
- **Dice draft:** before every game each player drafts one of three random special
  dice. It replaces one of the six dice and is tinted so you can see it:
  - 🃏 **Jester's Die:** a 6 on it is wild — it counts as whatever scores best.
  - 🪞 **Mirror Die:** copies another die's face on every roll.
  - 🪙 **Gilded Die:** a set-aside 1 is worth +100 extra, a 5 +50 extra.
  - 🗡️ **Cutpurse's Die:** bank with it set aside and steal 200 from your opponent.
  - 🔥 **Phoenix Die:** farkle with it set aside and keep half your banked turn points.
  - ⏳ **Hourglass Die:** once per turn, flip it to its opposite face — even to undo a farkle.
- The setup screen shows the app version at the bottom (handy to confirm you got the update).

Special-die rules live in `src/engine/specials.ts` (pure and unit-tested), so new dice
are one entry in `SPECIALS` plus its effect there.

## Two-player buttons (v2.2)

Roll and Hold to Bank appear **on both sides of the screen**, so two people sharing a
tablet each have their own pair. In each stack **Roll is the bottom button and Hold to
Bank sits above it**; both sides do exactly the same thing, so whoever's turn it is can
use whichever is closer. This replaces the old Left/Right hand setting. On phones in
portrait the two stacks are two columns at the bottom.

## Themes & layout (v1.3)

- **Medieval table** (default): worn tavern planks, a stitched leather dice mat,
  bone dice with hand-bored pips, a flickering candle and a pewter tankard of ale.
  All textures are generated in code (`src/three/textures.ts`), so nothing extra
  to download. Switch to **Regular** any time.
- **Landscape** is now full-bleed: the table fills the screen and the HUD floats
  over it (scores in the top corners, a button stack in each bottom corner).
- **Layout toggle** (the ▯ / ▭ / A button in game, or on the setup screen): Auto
  follows the device orientation, or force Portrait / Landscape.
- Theme and layout are remembered on the device.

## Extras (v1.2)

- **Hold to Bank:** Bank only fires after a ~0.65 s press-and-hold (with a fill
  animation), so a quick accidental tap can't bank.
- **Landscape / tablet layout:** the camera adapts so all dice fit on narrow phones.
- **Stats & Hall of Shame:** saved on the device (localStorage) — game/match
  records, best turn, farkle counts, costliest farkle and farkle rate.
- **Rematch** keeps names and settings and gives the other player the first start.
- **Photo on match win** (`HER_PHOTOS` in `src/ui/cats.ts`: add more photos there).
- **Rules popup** with the **?** button during a game.
- **Easter egg:** a player whose name contains "Szotyi" rolls only 1s. 😼

## Develop

```bash
npm install
npm run dev        # local dev server
npm test           # engine unit tests (vitest)
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

The game engine is pure TypeScript in `src/engine/` (scoring + state
machine), fully covered by tests. The 3D dice live in `src/three/`, the
screens in `src/ui/`.

## Deploy for free (Vercel)

1. Push this folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com), sign in with GitHub, click
   **Add New → Project**, and import the repository. Vercel auto-detects
   Vite — just click **Deploy**.
3. You get a URL like `https://farkle-yourname.vercel.app`. Every push to
   `main` redeploys automatically.

On iPhone/iPad: open the URL in Safari → Share → **Add to Home Screen**.
It launches fullscreen like a native app and works offline.

(Netlify and GitHub Pages work just as well — any static host does.)

## Regenerate PWA icons

```bash
node scripts/gen-icons.mjs
```

# Brinebell Cove

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/laowu199377/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/laowu199377/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game for make.fun's **Make the best fishing game**
(`best-fishing-game-20261213-1200`). Referrer: **golden-panda-13-3529**.

One angler, one dock, one long day — and a bell on the buoy that rings for
rare fish. Brinebell Cove is a side-on harbour where
you can watch the water above *and* below the surface: charge a cast into the
shallows or out over the deep kelp, wait for the bite, strike on the **!**,
then play the fish in against a tension gauge — hold to reel, release before
the line sings, and lean into its surges. Every catch is counted in the
harbour ledger beside you, which always shows what the day is worth.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server, e.g. `node serve.ts`). No network, no build step, no dependencies.

- **Hold SPACE / mouse, release** — charge and cast (farther = deeper fish)
- **A / D or ← / →** — aim, jiggle the lure, lean against a surging fish
- **SPACE on the !** — strike the bite before it spits the hook
- **Hold SPACE** — reel in; release to let tension fall. Red tension snaps
- **B** shop · **L** catch log · **Q** quests · **S** sell creel · **1/2/3** buy
- **N** end the day · **P / Esc** pause · **H** help · **M** mute · **R** restart

## The cove pushes back

- **12 invented species** from Pebble Sprat to the Bellfin Leviathan, each
  with its own depth, strength, weight range and price per kilo.
- **Weather and dusk change what bites**: rain wakes Rain Eels, fog brings
  the Moonpale Ray, sun draws Amber Koi up, dusk stirs Glowbellies.
- **A clock, not a timer bar**: 06:00 to 20:00, sky and sun following along.
  At dusk the harbour bell tolls and the day is settled — catch count,
  weight, species, quest rewards and exactly what the day was worth.
- **Tackle shop**: three upgrade tracks (rod, bait, line), four tiers each.
  Better bait finds rarer fish; Silksteel line holds a Leviathan's surge.
- **Daily quests and a species log** that remembers your discoveries and
  best weights between visits. `?seed=N` replays the same day's luck.
- All art is canvas shapes and all sound is WebAudio synthesis — the harbour
  bell really does answer a rare catch.

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`config`, `data`, `random`, `world`, `render`, `input`, `audio`, `shots`,
  `main`). Static files only; it makes no network requests.
- `main.ts` — builds the make.fun dossier into `out/` (`MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `serve.ts` — tiny static server for local play (`node serve.ts`).
- `screenshots/` — four real renders: title, the fight, the shop, settlement.
- `vendor/makefun-game.ts` — the kit library, copied unchanged.

## License

MIT — see [LICENSE](LICENSE).

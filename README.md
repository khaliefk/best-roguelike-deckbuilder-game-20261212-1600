# KEEP THE LAST BEAM — a lighthouse roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/khaliefk/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/khaliefk/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

You are the keeper of the last lighthouse on a storm rock, and the
storm is climbing up to put you out. It comes in three lanes. Your
beam lights one of them and sweeps to the next lane every turn, and
every attack card aimed into its light deals **double damage**. That
is the whole game: rotate the beam with Slew the Beam, drag a monster
into the light with Storm Hook, hold your Beam Lance one turn too
long, and read the intent bubbles so the Captain Squall never catches
you with your shutters down.

Climb a seeded chart of 13 floors: battles, elites that pay relics, a
salvage-skiff shop, sheltered rests where you heal or upgrade a card,
and strange events (a gull with a key, a mail boat, a note in your own
handwriting). Build a deck from 32 original cards (attacks, skills and
powers, three rarities, all upgradeable), collect relics, stack
Vulnerable, Weak and Salt, and face the Mother of Storms at the top.
Win and dawn breaks; lose and the light goes out. Either way the run
ends with a score and a grade.

## How to play

- Click a card (or press 1-5), then click the enemy to aim it. Cards
  that need no target play at once. Hovering a card lifts it.
- E or Space ends the turn. The beam then sweeps one lane, the storm
  acts on the intents it showed you, and you draw a fresh hand.
- On the chart, click a glowing room to climb. Esc/P pauses, M mutes,
  D shows your deck, R starts a new run from the end screen.

## Run it locally

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is
plain static files under `game/` with no build step, no assets and no
network requests; any static file server works. Source is split one
job per file under `game/src/` (random, cards, enemies, mapgen, world,
audio, render, input, shots, main), and all sound is synthesized with
WebAudio.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` with the vendored make.fun library. Screenshots are
staged scenes of the real game (`?shot=cover|map|reward|end&seed=7`,
listed in `shots.json`).

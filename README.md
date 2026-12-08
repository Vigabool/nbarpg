# Box Score Heroes

A fantasy basketball RPG. You sign five real NBA players under a salary cap and each one powers a hero (Warrior, Ranger, Cleric, Rogue, Wizard). Their box scores from a real week of games set how the heroes play, and each battle is a basketball game against a monster horde: a scoreboard, possessions and a playbook of set plays you call.

The game is in [`box-score-heroes/`](box-score-heroes/). For how it works and how it's tuned, start with [docs/play-calling-handoff.md](docs/play-calling-handoff.md); the design history is [docs/concept-play-calling.md](docs/concept-play-calling.md).

## Getting started

```bash
npm install
npm run data:build   # every data/raw/<season>.json → public/data/
npm run dev          # the game at http://localhost:5173
npm run build        # data:build, then the game → box-score-heroes/dist/ (page.html is the single-file artifact page)
```

## Season data

**The live season** comes from the NBA's public CDN. The **Refresh season data** workflow fetches it every Monday, commits `data/raw/<season>.json` to `main` and builds the game to check it. To fetch by hand:

```bash
npx tsx scripts/fetch-cdn.ts   # the current season's finished games → data/raw/2026-27.json
```

**A finished season** comes from stats.nba.com, which blocks most cloud servers, so it's downloaded on your own computer and committed:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r scripts/requirements.txt
python3 scripts/fetch_gamelogs.py --season 2025-26
```

`npm run data:calibrate` sets the tier thresholds from a season (`-- --apply` writes `src/rules/tiers.json`). No real data? `npm run data:synthetic && npm run data:build -- --raw data/synthetic/2025-26.json` builds an obviously fake season.

## Checks

```bash
npx tsc -b && npx tsc -p box-score-heroes/tsconfig.json   # type-check the shared code and the game
npm test                                                  # the shared tests and the game's (vitest)
npm run check:game                                        # the reference run: play must not change unless meant to
npm run check:random                                      # random play: no crash or endless game
npm run format:check
```

CI runs them all on every push.

## Project layout

| Path | What's there |
| --- | --- |
| `box-score-heroes/` | The game: `src/` (engine, encounters, screens, setup), its scripts and simulators, tests and build. |
| `src/rules/*.json` | Shared rules data: tiers and pools, salaries, classes, monsters, horde, traits, encounters. |
| `src/data/` | Season data types, raw-log ingestion, the compact file format and the form view. |
| `src/engine/` | Ratings and salaries, the horde, calibration. |
| `src/app/autoDraft.ts` | Auto Draft on the Roster screen. |
| `scripts/` | Season data: fetching, building, calibration. |
| `tests/` | Tests for the shared code and the synthetic season fixture. |
| `docs/` | The handoff, the design history and the encounter concepts. |

## Playtest site

Friends play the build on the `playtest` branch at https://vigabool.github.io/nbarpg/ (`.github/workflows/pages.yml`). `CLAUDE.md` has the steps to ship to it.

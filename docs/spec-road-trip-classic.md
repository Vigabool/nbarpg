# Spec: the Classic test Road Trip (build step 1)

> **Changed Dec 23, 2026:** the Road Trip now covers whole seasons (2025–26's 25 Weeks, and the live season up to its newest week), with a trip per season. This is the first build's spec; the handoff's Road Trip row is current.

Short spec for Nick's OK before any code. Design: the "Campaign mode design" doc (https://claude.ai/artifact/YUR6HKwoXH7sEB8kPzjd9c). Question this build answers: **is the weekly loop fun?** Nothing to spend, no choices on the map.

## Rules of this step

- **Play doesn't change.** `newGame` gets no modifiers; the reference run and Practice stay byte-identical (`npm run check:game` with no `--update`).
- Pressure is the existing Normal/Hard switch, fixed per Week by the ladder. No escalations yet.
- A loss never ends the run. The Road Trip adds memory between games and nothing else.

## Screens

1. **Title / Menu: "Road Trip"** entry. With no trip saved, "Start Classic Road Trip" (2025–26, bundled). With one, "Continue" plus "Abandon trip" (confirm).
2. **Road Trip screen** (the hub). Header: Week n of 16 · Leg · gold · Progression Points · stars. Below, the **Slate**: this Week's Headliner (encounter, Pressure, Rivalry Game tag on each Leg's last) and **Pickup Games** (none until games are left, see below). Under that, the roster with each player's games left this Week. Buttons: Play Headliner, Play a Pickup Game, Change roster (waiver swap, free in this step).
3. **Setup flow reused as is.** Roster (first visit only, then edits), Heroes, Pick games, Plan. Encounter is fixed by the node, so that step is skipped (as Heroes is when every hero plays). Pick games greys out games already used this Week.
4. **Result card** after the final buzzer: win/loss, margin, stars (win, win by 10+, encounter objective), gold and PP earned, games spent. "Back to the Road Trip". On a loss the node stays open (retry with games left).
5. **Week recap** when the Week is cleared or out of games: carries over unmet Headliner to next Week (design: "carries over when you run out"). **Trip over screen** after Week 16: totals only.

## The ladder (fixed, in `roadTrip/ladder.ts` as data)

16 Weeks = the first 16 weeks of 2025–26 that have games. Leg I (Weeks 1–3): Caravan Run, Tavern Brawl, Rivalry Game: Tavern Brawl (Hard). Leg II (4–9): Goblin Raid, The Crypt, Standing Stones, Goblin Raid (Hard), The Crypt (Hard), Rivalry: Dragon's Lair. Leg III (10–14): Caravan Run (Hard), Standing Stones (Hard), Dragon's Lair (Hard), Tavern Brawl (Hard), Rivalry: Crypt (Hard). Finale (15–16): Goblin Raid (Hard), Dragon's Lair (Hard). The Hydra's Fen (Hard) takes Week 13 in Leg III, now that it is on `main`. Easy to rearrange; it's a table.

## Games used once per Week

- Each (player, game) pair can power a hero **once per Week**, across Headliner, retries and Pickup Games. Tracked as `used: gameId[]` for the current Week, cleared on advancing.
- **Pickup Games**: after the Headliner, if any rostered player (starter or reserve) still has an unused game that Week, a Pickup Game node offers a rematch of an earlier-Leg encounter at Normal. Pays half the Headliner's gold and PP, no Rivalry bonus. A hero with no games left is filled by a reserve with games, or sits (existing rule).
- Week ends when the player taps "Next Week" (allowed once the Headliner is won, or when no games are left on anyone, which carries the Headliner over). Unspent games are lost.

## Rewards (data in `roadTrip/rewards.ts`, tallies only)

Stars: win 1, win by 10+ 2, and a third for a clean sheet (no hero taken down). Each encounter's own objective check comes later; the clean sheet stands in for it. Gold: win 6, loss 2 (the old economy's first draft), Rivalry win +6. PP: 1 per star, Rivalry Game +2. Pickup Games half, rounded up. Loss earns gold only. Nothing is spent; the hub shows running totals. Heroes can't level, so campaign power can't leak anywhere (and stays out of leagues).

## Save format

New key, `box-score-heroes-roadtrip-v1`, separate from `Saved`, plain JSON with `version` and a `MIGRATIONS` list like `save.ts`:

```
RoadTrip { version, season: '2025-26', week: 1..16, weekIndexes: number[] (season week index per Week),
  roster: { slots, reserves } (SetupState's own shape, salaries computed as today for now),
  used: string[] (gameIds spent this Week), headlinerDone: bool,
  results: Result[], gold, pp, stars }
Result { week, node: 'headliner'|'pickup', encounter, pressure, margin, won, stars, gamesUsed, at }
```

One `Result` per game is the record leagues will reuse. Locked salaries are **out of scope** (design step 4); step 1 recomputes salary from the season as the setup flow does.

## Code shape

`box-score-heroes/src/roadTrip/` : `ladder.ts`, `rewards.ts`, `save.ts` (load, store, migrate, pure reducers: `startTrip`, `recordResult`, `nextWeek`, `gamesLeft`), `RoadTrip.tsx` (hub, result card, recap), plus `useRoadTrip` hook. Small hooks into `App.tsx` (route + result callback), `Setup.tsx` (`spent` prop on Pick games, locked encounter), `nav.ts` (new `Screen`). Reducers have vitest tests; no engine file changes.

## Checks

`tsc`, `format:check`, `check:game` unchanged, vitest for reducers and save migration, a Playwright run at 390×844 through Week 1 (Headliner → result → Pickup Game → Week 2), the Practice walkthrough replay, handoff doc updated. Republish to the shared artifact (with any unmerged branches), only after asking Nick.

## Out of scope

Live calendar and Monday unlock; the story choice; side-node variety; Threat and escalations; Heroic runs; locked salaries, waivers beyond a free swap, contracts, cap and extra spots; Progression Points and gold spending; bounties, relics, trophies; the playoffs; the weekly challenge; leagues; any change to engine, encounters or tuning.

## Open for Nick

1. Is "carries over" on an unwon Headliner when games run out right (design says yes), or should the Week simply end?
2. Are Pickup Games a Normal rematch of earlier encounters, or the same encounter as the Headliner?
3. Ladder above OK, or want a different order?

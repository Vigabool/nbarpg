# Backlog

Planned work, roughly in priority order. Each item says why it matters, what to build, and when it's done. Design details live in [design-doc.md](design-doc.md); balance numbers come from the simulators (`npm run data:simulate`, `npm run data:season`, `--smart` / `--smart-bot` for the lookahead bot).

## 1. Code health before new encounters ✅ Done

Encounter rules are now mechanic modules in `src/engine/encounters/` ([guide](adding-an-encounter.md)), and the battle screen is split into `src/ui/battle/`. CI runs the type-check, Prettier, tests, the build and the golden baseline. Saves are versioned, with step-by-step migrations and Save file / Import. Simulator results are unchanged.


**Why.** Each encounter's mechanics (Restless Dead, the hoard and the sleeping Dragon, Topple, Phylactery, Molten Hide…) are special cases woven through `src/engine/combat.ts` (about 1,500 lines). `src/ui/BattleScreen.tsx` is about 1,100 lines. Every new encounter makes both harder to change safely.

**What.**
- **Encounter modules:** move each encounter's rules into its own module (for example `src/engine/encounters/crypt.ts`) that plugs into a small set of hooks: on hit, on death, round start and end, enemy turn, special, targeting. Core combat calls the hooks instead of checking encounter twists inline.
- **Split the battle screen:** break `BattleScreen.tsx` into its parts (enemy cards, hero rows, action sheet, detail sheet, threat callout).
- **CI:** add a GitHub Actions workflow that runs `tsc -b`, `vitest` and `npm run build` on every push and pull request.
- **Formatting:** add Prettier with a check step in CI, and reformat once (BattleScreen currently fails the check).
- **Save versioning:** give saves an explicit version number with step-by-step migrations, replacing the ad hoc `migrateSave`. Add export and import of a save, so progress survives browser resets.

**Done when.**
- Adding an encounter means one new module plus data, with no edits to core combat.
- CI is green on the branch.
- Saves from the current version load through a migration test.
- Simulator results are unchanged after the refactor (same seeds, same win rates).

## Before friends playtest ✅ Shipped

Getting the game ready for outside testers, in this order.

1. **Crash safety net ✅ Done.** Any error, while drawing a screen or from a button, shows an error screen instead of a blank page. It offers Try again, Restart this week's battle, Copy error report (build, run position, stack), Download save file, and Start a new run. Each build carries a label (commit and date) for reports.
2. **A link friends can open ✅ Set up.** Pushing to the `playtest` branch deploys to https://vigabool.github.io/nbarpg/ (`.github/workflows/pages.yml`). It needs Pages enabled once, with Source: GitHub Actions, and `playtest` allowed under Settings → Environments → github-pages → Deployment branches. First shipped to friends at build dfec572. The title screen shows the build label.
3. **Normal difficulty ✅ Done.** It's the default for new runs; the heuristic bot wins about 60% in every encounter.
4. **Weekly encounter choice ✅ Done (interim).** **Choose your encounter** is now the first step of each week, and players may pick any encounter. Weekly offers come with the season structure (item 2 below).
5. **First-battle walkthrough ✅ Done.** Coach marks in the first battle, one-time banners on the setup screens, and How to play split from a reference Guide (see the design doc's Onboarding section).
6. **Landing-damage warning and feat tags ✅ Done** (items 4 and 6 below).
7. **A full chapter on a phone:** play the exact build you'll share before sending it.

## Setup screens on phones

**The game (Nov 29):** the same changes are now in the game's setup screens (`prototypes/play-calling/src/setup/Setup.tsx`), in its own style: sticky, tappable step strip; class-first signing with auto-draft up front; Heroes skipped when every hero plays; Smart picks applied on arrival at Pick games, with compact cards, a Box scores toggle and a horde line in the footer; shorter encounter cards with Foes and rules, and one "Coming later" line for unplayable encounters. The section below was the legacy app's version.

**Open decisions for the user:** switch the friends' link (`pages.yml`) to build the game instead of the legacy app; add the game's type-check to CI.

### Legacy app

**Done ✅:** a sticky step strip and one footer layout for all four setup screens; class-first signing with auto-draft up front on Roster; Smart pick applied on arrival at Games, with compact game cards and a live horde line; Heroes skipped before the first battle when every hero plays; shorter Encounter cards (design doc: Setup screens).

**Still to do (from the same review):**
- Top bar: keep How to play, move Guide, Save file and Quit into a `⋯` menu, so it takes one row.
- Heroes: replace the native player dropdowns with a sheet listing rostered players with tier chip, games this week and "now Ranger".
- Tap-to-explain for the remaining hover-only `title` hints (over-cap salary, energy formulas).
- Roster: collapse the slot rows to a one-line summary once the roster is full, if friends find the page long.

## Live season (2026–27)

**Why.** Live results powering battles is the most compelling way to play, so the current season becomes the default mode. Today the app loads one finished season and rates players on whole-season averages, which look ahead in a replay and are empty early in a live season. Design: the design doc's Live season section.

**Built (data feed).** The form window (`src/data/form.ts`: last 15 regular-season games before the week, topped up from the prior season), with ratings fixed at each chapter's first week; players short of 15 games across both seasons (rookies included) can't be signed for now; the CDN fetcher (`scripts/fetch-cdn.ts`) and the Monday **Refresh season data** workflow; the build makes every season in `data/raw/` and a `seasons.json` list; the title screen opens on the live season with older seasons as replays; unfinished weeks stay locked. 2025–26 has no prior season in the repo, so it keeps whole-season averages and the golden baseline is unchanged.

**Still to do.**
1. **Schedule ✅:** `main` now carries everything on `possession-prototype` (the working branch, renamed from `milestones-1-3` on Nov 18), so the Monday run is live. GitHub starts it late when busy (6 hours late on Oct 26), still the same day. Since Dec 4, 2026 `main` is the working branch and the job commits there; `possession-prototype` is retired.
2. **First real fetch ✅:** the CDN answers GitHub's servers. On week 1's data: 389 players, 281 signable, a normal tier mix.
3. **Ship to friends (TBD):** decide how the weekly data reaches `playtest` (the workflow pushes to `main` only; a deploy needs a push to `playtest`).
4. **2024–25 data ✅:** in `data/raw/`. The live season reaches back to it for players who missed most of 2025–26 (16 more players signable on week 1), and the measurement of last season against this one is in the design doc. It also shows up as a replay season.
5. **Simulators on the live season:** the season simulator still rates players on whole-season averages; switch it to form views before tuning on 2026–27.
6. **Recalibration:** after 6–8 weeks, `npm run data:calibrate` on 2026–27; adopt at a chapter boundary if the tier mix moved.

**Done when.**
- A new run starts in the latest finished week of 2026–27, and the next week unlocks on its own after the refresh.
- No rating anywhere uses a game from the week being played or later.
- The simulators and golden baseline still run on 2025–26, unchanged.

**Decide during live testing.** Roster moves beyond ten-day contracts and cap raises: releasing a player at any time (not only between chapters), signing replacements mid-chapter, and what a release costs. See Gold, phase 2. Also whether excluded rookies should be signable after all (by draft slot; see the design doc).

## 2. Season structure and encounter use

**Why.** The encounter is still a "Testing:" dropdown, and the season simply stops when the data runs out. The pieces (encounters, chapters, progression, Smart pick) need a frame that makes a season feel like a campaign.

**What.**
- **Weekly encounter choice:** each week offers two encounters, with previews of the traits, boss and Fumbles each would bring with the chosen games. Each offer carries slightly different PP rewards, so picking the encounter becomes part of the strategy alongside game selection. Remove the testing dropdown (keep a dev toggle).
- **Encounter rotation:** decide how offers are drawn, for example never the same encounter three weeks running, and harder pairings in later chapters.
- **Season arc:** chapters of 4 weeks (already in place), ending in a playoffs finale: a "Champion's Gauntlet" of every boss across consecutive battles.
- **Season score:** a summary when the season ends (record, bosses defeated, PP earned, best week).
- **End-of-week recap:** a highlight line such as "Best play: the Wizard's Fireball cleared wave 1".

**Done when.**
- A full season can be played start to finish without the testing dropdown.
- The finale and the season summary exist.
- The season simulator plays the new structure, choosing encounters by a simple policy, and win rates by chapter stay near target.

## 3. Difficulty setting ✅ Done

Normal and Hard shipped (see the design doc's Difficulty section). Normal scales Champions and bosses per encounter, tuned so the heuristic bot wins about 60%.


**Why.** Encounters are now tuned so the smart (lookahead) bot, standing in for a strong player, wins about 75%. Casual play, represented by the heuristic bot, wins much less: Goblin Horde 48%, Crypt 23%, Dragon's Lair 47%, Giant's Hall 66%, and about 43% over a season with Smart pick. One difficulty can't serve both kinds of player.

**What.**
- **Normal and Hard:** chosen at New game, changeable between chapters.
- **Hard:** today's numbers (smart bot about 75%).
- **Normal:** a second set of per-encounter levers (Champion `statScale`, boss HP, the Lair's ambush multiplier, chapter scaling) tuned so the heuristic bot wins about 60%.
- **Storage:** keep both sets as data (for example `difficulty` blocks in `encounters.json` and `progression.json`) and select by the save's difficulty.
- **Visibility:** show the difficulty on the pick-games screen and in the season summary.

**Done when.**
- Both settings are selectable.
- The simulators accept `--difficulty` and confirm the targets: Normal about 60% for the heuristic bot, Hard about 75% for the smart bot.
- The Crypt's gap between casual and skilled play is checked separately. It's the most skill-dependent encounter, so it may need its own Normal levers.

## 4. Landing damage in the fall warning ✅ Done

When one more hit this turn could topple a giant, the topple bar turns red and names who its landing would drop ("⛰️ 22/25 ☠ · landing drops the Wizard"). Those heroes get a ⛰️☠ tag. Last Stand heroes are safe.


**Why.** A toppled giant deals 2 damage to every hero as it lands, and this happens during your own turn. The ☠ fall prediction only previews the enemy turn, so a hero at 1–2 HP can drop from your own topple with no warning.

**What.**
- **Topple bar warning:** when the next hit would topple a giant, show whether the landing would drop anyone (for example "⛰️ 31/34 · landing drops the Wizard").
- **Hero row:** mark heroes at or below the crash damage with the ☠ marker while a topple is possible this turn.

**Done when.** A test covers the warning, and the battle screen shows it.

## 5. Respec in the Armory ✅ Done (free)

Shipped free rather than for a fee: each hero's Armory has a Respec that refunds everything they bought (weapon and shield levels, gear, feats) in full (two taps). The How to play Progression tab and the Glossary explain it.


**Why.** Purchases are permanent. Players change over the season, and a build that fit one player may not fit the next, so permanent choices discourage experimenting with feats.

**What.**
- **Reset button:** a "Reset feats" button per hero in the Armory that refunds feat PP for a fee, for example 10% of the refund or a flat 50 PP.
- **Scope:** weapon and shield levels and gear stay permanent; only feats respec.
- **Confirmation:** the reset uses the same two-tap confirmation as buying.

**Done when.** Respec works and is covered by Armory tests, and the How to play Progression tab explains it.

## 6. Feat tags on hero rows ✅ Done

Hero rows show owned gear and passive feats with their Armory icons; tap one to explain it. A used Shadow Cloak dims. The log credits feats and gear where they change a result: "(+3 Smite)", "(+3 Opportunist)", "(+1 Quick Draw)", "(+2 Amulet of Healing)", "(Blessed Ward)".


**Why.** Passive feats (Cleave, Intercept, Opportunist, Smite, Arcane Surge, Evocation, Blessed Ward, Quick Draw) are invisible in battle. It's easy to forget you own them, or to miss why a hit was bigger than expected.

**What.**
- **Tags:** small tags on each hero row for owned feats and stat-changing gear, using their Armory icons, for example 🪓 Cleave and 🔮 Focus Crystal.
- **Explanations:** tapping a tag explains it, using the same Tag component as other hero tags.
- **Log credit:** where a feat changes a result, credit it in the log, for example "+3 Opportunist" or "cleaves 4 into…".

**Done when.** Every passive feat and gear effect is visible on the hero row and credited in the log where it fires.

## Gold, phase 2

**Why.** Phase 1 shipped gold: earning, ten-day contracts and cap room (see the design doc's Gold section). More sinks give gold real tradeoffs.

**What.**
- **Roster spots:** a 9th and a 10th spot at escalating prices (for example 40 and 80 gold), capped at 10.
- **Extra roster moves:** a signing outside the between-chapters window, at a price that rises each time.
- **Release any time:** drop a player mid-chapter to free a roster spot and cap room, which matters more in a live season (injuries, slumps, breakout free agents). Decide the cost (none, gold, or a lost move) during live testing.
- **Quartermaster consumables:** single-use battle items bought with gold, such as a Healing Potion, a Scroll of Fireball, a Smoke Bomb or War Paint.
- **Simulator:** let the season simulator make roster moves, so cap room can be weighed against rentals.

## Broader test: feedback and logging

For a wider test beyond close friends, who send feedback by text.

- **Feedback button:** captures the note plus context (build, week, encounter, round, and optionally the save). On an artifact the page can store it in a shared database; on GitHub Pages it would open a prefilled form.
- **Opt-in result logging:** encounter, outcome, rounds and difficulty per battle, to measure real players' win rates against the bots' estimates.

## Hustle stats (on hold)

**Why.** Deflections, contested shots, charges drawn, screen assists, loose balls and box outs reward players whose value doesn't show in the box score, and map naturally onto the Warrior (charges, contests, box outs), Rogue (deflections, loose balls) and Cleric (screen assists), or a "Hustle" bonus on a big night.

**Data.** Per player per game since about 2016, only from stats.nba.com (not the CDN the weekly refresh uses). One request per game day (`leaguehustlestatsplayer` with DateFrom = DateTo) gives per-game numbers, about 165 requests a season.

**Finding (Oct 30).** GitHub's servers can't reach stats.nba.com: the **Probe hustle stats** workflow (`scripts/probe-hustle.ts`) timed out on every request, the plain game log included. So hustle stats can't ride the Monday refresh. Options: a script on Nick's Mac each week, or a self-hosted GitHub runner on that Mac so the Monday job runs there. Counts are small and noisy, so a bonus or trait fits better than a class's main stat; calibrate before it touches balance.

## Play-calling prototype: ideas to come back to

Parked from design discussions (see `docs/concept-play-calling.md` and the Play Calling Strategy Tracker artifact, https://claude.ai/artifact/Edp1qkTxp68y8mNRUidMYH). Each one supports "several ways to win" and "scoring versus defending".

1. **Stops score.** Replaced by defense by count (Nov 28): each hero off the ball adds to a capped chance of stopping the horde's play. Watch in playtests whether the dice feel fair, and whether Lockdown (+1.3 / −13.0) should be viable.
2. **Full-court press.** Choose to run with all five heroes and no defenders for one possession: big offense, an unopposed horde turn. Sanctuary is the safe version.
3. **Specials as plans.** Each double-double/triple-double special should unlock a plan, not just hit harder: Volley as the Ranger's own crew clear, Chain Lightning Exposing every Champion, and so on (Sanctuary now freezes the objective).
4. **A Lich that matters.** Done in the Crypt rework: it's the halftime payoff, with 2.5× the boss's HP, a Death Bolt every turn and the phylactery's shield.
5. **A cold shooter in the Crypt.** Answered by Holy Chain: with a cold Wizard on the sample week it wins 56–28 (Normal) and 56–46 (Hard), where the default book loses 52–76 and 50–86. Keep checking with `OFFNIGHT=wizard`.
6. **Objectives for the other encounters:** the Dragon's Lair is done as a heist (Dec 4–5: the sleep meter, chests, live fury, the Gorger; called "a pretty good place" on Dec 5, see `docs/concept-dragons-lair.md`). Left: the Giant's Hall's Hearth (a tug-of-war that scores at the end of each quarter).
7. **Possession time.** Playtests ran 80–120 seconds a possession, then 42–76 in the Nov 29 Crypt games, and 26 in the last one after stacked minions, play chips with projections and the tuckable plan bar. The Goblin Siege's games went from 104–140 seconds (Nov 30) to 39–51 (Dec 3) after the tap-to-add builder. The old goal of about 20 may not be the right one; keep streamlining the UI and cutting what players must track.
8. **Critical Taunt is in five of six plans.** With Backstab ×2.5 against a Taunt, the Rogue scores 22–29 a game in every book that has it. Without it, the best Goblin Horde book is +13 on Normal and +1 on Hard. Consider ×2 or other strong Goblin Horde finishers.
9. **The runaway Ritual:** superseded by the Crypt rework (Nov 28). The ritual is now a flat clock to halftime.
10. **The Crypt, to watch in playtests** (called good on Nov 29, pending more testing): whether the loose dead (each skeleton beyond the first 3 scores 1 a turn, up to 8, once the ritual is over) are a fair clock for players who leave skeletons standing, or too punishing for casual players (the last playtest lost 73–75 with 32 loose-dead points); whether reknit (wounded skeletons heal at the end of each possession) reads clearly; and whether the free possessions after the Lich and the Death Knight fall need a Q4 hitter (item 13).
11. **Horde halftime adjustments.** The double-team (the top scorer's first hit each possession smothered unless Sure) was too obscure and is gone (Nov 28). What's left is "Protect the lead" or "Dig in" (Champions Armor +1) and the Goblin Horde's "All hands on the ram". What should the horde's halftime adjustment be, and how does the player see it coming?
12. **A phylactery that hardens before halftime** (the user's idea, Nov 28; the phylactery is back at 30 HP with four graves for now). It starts around 25 HP and gains 3 max HP at each enemy turn until it reaches 40 at halftime; damage done stays. Early focus is cheap at the cost of other threats, and waiting moves it out of easy Smite range. Variant: it starts at 40 and heals 3–4 each enemy turn until halftime, which mostly punishes chipping at it with side splits. The simulator can't judge either: the bots never go for the phylactery before halftime.
13. **A Q4 hitter in the Crypt** (the user's idea, Nov 29): a new scoring threat arriving in Q4, for the free possessions once the Lich and the Death Knight are down. Possibly only once the Lich has fallen. Try it if reknit and the loose dead at 8 still leave Q4 empty.
14. **The Goblin Siege, to watch in playtests** (Dec 3): whether the Firebomber's Firepot plus a strike makes the Wizard (22 HP) a takedown too often; whether the hunt (the second half goes after your top scorer, +3 a hit) feels fair and readable; the free window when the Hexer and Sharpshooter fall before the Brute arrives in Q2 (`bruteEarly` closes it but cost an average Ranger night the most); and Troll First, which the bots never complete.
15. **Split Crit Shot** (Spacing → Empower → Aimed Shot with Split) takes out two Champions a possession. Held: it burns the Ranger's touches. If it still dominates, halve Split's second target on single-target finishers (a global rule: it moves the Crypt too).
16. **The Dragon's Lair, to watch in playtests** (Dec 5): whether the Gorger stays a threat once it's familiar (the bots let it swallow and cut the hero out next play, +2 to them; `cutPoints` and `cutOut` are the levers); whether chests feel worth it at 25 gold with live fury; a tell for the Mimic (it took the Wizard down twice in late Spacing reveals); whether the vents earn their place; and possession time (38–53 seconds with the Gorger, up from 27–46).
17. **Teaching new players, phases 2 and 3** (Dec 5; phase 1 is built: the first-game title screen, the Practice game, the coach and the ? overlay; see the handoff's "Teaching new players"). Phase 2: a three-line scouting report per encounter on the plan screen's Horde tab (how they score, how you stop it, what to watch for); a one-time card the first time each mechanic appears (a Sapper's charge, the Wolf Riders, the Gorger…), remembered per player; the Guide split into a short How to play and Rules grouped by encounter; Suggest's why line outside the coach. Phase 3: a focus view for the first few games (Horde calls collapsed to one line, enemy cards without their status chips, the full board one toggle away) and a pass on the board's visual order (the score, then the horde's threat, then your play). Possibly encounter complexity labels on the title screen.

## Later / parked

- **Play Calling (concept, exploration only):** a possible pivot where battles become basketball games: a scoreboard and quarters, and a pre-game playbook of set plays (moves that pass a bonus to the next hero, ending in a finisher), called during the game with one tap. See [concept-play-calling.md](concept-play-calling.md). Next step if pursued: a paper prototype, then a standalone simulator.
- **New encounters:** the Colosseum (crowd favor) and the Twilight Court (bargains and illusions). Build them after item 1.
- **Stat affinities:** from the original progression plan, a way to widen which players fit a class.
- **More feats:** three feats per class, or a choice between two feats at each tier, for real build diversity.
- **Cleric heals cure poison:** a clean counter to Dirty Arrows.
- **Fumble chip:** if mis-taps continue, show only the count on enemy cards and spend from the detail sheet.
- **Flurry in the Giant's Hall:** replacing Venom Strike with Flurry raised the smart bot's chapter-1 Hall win rate from 76% to 83.5% (over a season 65% → 75%, on target). If playtests find early Hall battles too easy, raise Flurry's cost to 5 or drop it to G − 2 (see the design doc's Rogue section).
- **Smart pick refit:** rerun `npm run data:fit-picks` after big rules changes, and consider fitting with the smart bot.

# Play-calling prototype: handoff notes

For a new thread picking up the game (`prototypes/play-calling/`). **The play-calling version is now the game** (since Nov 28, 2026): it began as a prototype, and the original turn-based app in `src/ui/` is the frozen legacy app. See `CLAUDE.md`. The design history and every tuning result are in `docs/concept-play-calling.md`; open ideas are in `docs/backlog.md` ("Play-calling prototype: ideas to come back to"). This file holds what those don't: how the user likes to work, where things live, how the numbers are made, and what's unresolved. Current as of Nov 29, 2026 (evening).

**Keep this file current.** When work on the prototype changes something recorded here (a link, a convention, the tuning targets or method, the state of play, an open decision, or a rejected option), update this file in the same commit. Change the "Current as of" date when you do.

## Where things live

| What | Where | Notes |
| --- | --- | --- |
| The game (the playable page) | https://claude.ai/artifact/MMemEKiBujoQHu4G9GaSbF | Republish to this URL after every change: `node prototypes/play-calling/build.mjs`, then publish `prototypes/play-calling/dist/page.html`. Never make a new artifact. |
| Strategy tracker | https://claude.ai/artifact/Edp1qkTxp68y8mNRUidMYH | A Data (dashboard) artifact. See "Updating the tracker" below. |
| Powers List | https://claude.ai/artifact/PKpiBcAw2HuMB9Q29HdAWr | A Claude Docs doc (project id `PKpiBcAw2HuMB9Q29HdAWr`, body node `3ac78ecb-926e`). Every move, effect, defense, special and the Crypt's rules. The user asked for direct edits, not suggestions. Keep it in step when moves or rules change. |
| Legacy app's test artifact | https://claude.ai/artifact/2C61RY3DSCSKkhJZ4JKLoN | The frozen turn-based app in `src/ui/` (see `CLAUDE.md`); the game doesn't touch it. |
| Setup screens | `prototypes/play-calling/src/setup/Setup.tsx` | Roster, Encounter, Heroes, Games. A sticky step strip (done steps tappable); Find on a hero signs best fits one slot after another; auto-draft up front on an empty roster; Heroes is skipped when every hero plays; Pick games opens with Smart picks applied (`withSmartPicks`). |
| Branches | `possession-prototype`, mirrored to `main` | Commit, `git pull --rebase origin possession-prototype`, push, then `git push origin possession-prototype:main`. Never push `playtest` unless told. |

Commits end with the session trailer the harness gives (Co-Authored-By, Claude-Session). No model names in commits.

## How the user works

- **Asks for recommendations before builds.** "Brainstorm", "what do you think", "review and recommend" means analysis and a recommendation, not code. "Build it", "go ahead" or "let's try it" means build. Lay out options with numbers, and say which you'd pick and why.
- **Playtests and pastes game logs** (from the Log button's **Every beat** tab: `Play Calling prototype · <encounter> · <difficulty> · final A–B`, then a Playbook line; the Recap tab starts `The Crypt · Hard · Heroes A, Horde B`). Analyze them by possession. Say where the horde's points came from (hits, takedowns, objective), what made it easy or hard, and back it with simulator numbers.
- **"Don't change any code" means exactly that.** They want to finish a game first: answer, and hold the fix.
- **Wants numbers.** Every balance change gets before/after margins from the simulator (see "Tuning method"), plus the sample week and usually the cold-Wizard off night.
- **Keep the tracker and the Powers List current** after rule or plan changes, and mention them in the reply.
- Replies: lead with the outcome, a table of results, what to watch, then a one-line offer of the next step.

## Design principles the user has stated

- The game mirrors an NBA game: **a scoring race as much as tactical combat.** Close games are good. A "key stop" in a close game is the fantasy.
- **Several strategies should work in every encounter**, built around a central encounter objective.
- **Offense is the fun part.** Defense should be situational and simple. "Simpler is better": they rejected per-hero defensive effects as one more thing to track.
- **Don't nerf the star.** "Fireball is the three, SGA carrying is right." Support other strategies instead of weakening the strong one.
- **Don't fix difficulty with enemy HP.** Making takedowns slower is less fun. Prefer horde-side scoring (objective pace, hit points on Hard). Lower enemy HP where possible. The Lich is the one accepted exception: the boss fight should take a few plays.
- **Obscure rules get cut.** The halftime double-team was removed because a shot turned over with nothing on screen explaining why. Anything that can cancel a player's action needs a visible reason in the builder or Horde calls.
- They liked these and want to keep them: the Crypt's story (the Necromancer becoming a Lich, the halftime transformation, the phylactery), the Wraith's Wail, Horde calls, and the stop chance badge.

## Tuning method

**Targets (since Nov 29):** the smart bot, playing an encounter's suggested playbook on the 32 built rosters, should land near **+16 on Normal and +6 on Hard**. They were +12 / +2 with the old, weaker bots; when the bots learned to see the horde's turn, the user kept the game as it was and moved the targets (Goblin Horde default +18.1 / +3.4, Face the Lich +16.2 / +8.3). Expect heavy tuning once different players play the full game with real weeks; until then, don't re-tune difficulty from bot margins alone. The expert bot should still win most games. Also watch the share of close games (within 8 points; 20–45% is healthy) and whether each plan stays viable.

**Bots.** The *smart* bot plays a four-play book with automatic defense and an Iso when the book runs dry. The *expert* bot plays every saved play plus Isos. Since defense became a count, the expert's defense search has nothing to choose, and it now scores worse than the smart bot on some plans. **Treat the smart bot as the reference.**

**Bot paths in the Crypt.** Each Crypt plan in `PLANS` can carry a `path` (`BotPath` in `content.ts`), passed to `bestCall`/`project`:
- `'break'` (and no path): the original scoring. The guard, graves and breaking the ritual count; the phylactery only when it breaks.
- `'lich'`: preparing for the Lich. Phylactery damage counts 6 ÷ its HP per point; the guard counts only as takedown points (graves count when the loose dead are on).
- `'moon'`: phylactery damage before halftime counts 8 ÷ its HP per point, and taking the Necromancer only counts once the phylactery is gone.
- `'takedown'`: the ritual and graves don't count; taking out the horde's current hitter counts 5 instead of 3.
- With the loose dead on, every path values clearing skeletons that would score.
- `sim.ts` uses the plan's path; `books.ts` takes `BOTPATH=break|lich`. The game's Suggest uses no path.
- **The bots are much weaker than the user** (Nov 29, the sample week on Hard): the user won by 20–23 on the break path and 24–38 on the Lich path, where the smart bot gets +6 and +18 with the user's book. A bot can't plan the user's break line (the phylactery, then the Necromancer, so no Wraith): weighting the phylactery on the break path just pushed the bots onto the Lich path. Read bot margins as a floor for a skilled player, and re-anchor the Hard target before the next difficulty re-tune.
- **Reference plans:** `cr-user-break` and `cr-user-lich` are the user's own book (Critical Taunt, Kick Out, Twin Smite, Double Trouble). Their saved plays the library lacks live in `REFERENCE_PLAYS` (`planPlay(id)` finds either).

**Scripts** (run from the repo root with `npx tsx`):

- `prototypes/play-calling/scripts/books.ts`: the smart bot on the sample week, then the best books on the 32 built rosters. Prints margins, stops, takedown points, close %, and how often the ritual broke.
  - `ENC=crypt`
  - `BOOKS="a,b,c,d;e,f,g,h"` scores given books (ids from the library or `REFERENCE_PLAYS`)
  - otherwise it searches every four-play book that uses all five heroes (`TOP=60`, `EXCLUDE=critical-taunt`, `BENCH=warrior,rogue`)
  - `TUNE='{"key":value}'` overrides tuning
- `prototypes/play-calling/scripts/sim.ts`: the sample week, both bots.
  - `ENC=crypt`
  - `STRATEGY=<plan id>` (from `PLANS` in `content.ts`), or `PLAYBOOK=a,b,c,d`
  - `ROSTERS=8 MODES=balance,offense,defense,flexibility` for the built rosters
  - `OFFNIGHT=wizard` for a cold-shooter night
  - `TUNE=…`, `DEBUG=1`, `VERBOSE=1`
- `prototypes/play-calling/scripts/stops.ts`: how often horde hits are stopped, by source. It was written for the per-hero defense; it still runs, but most of its categories no longer apply.
- `prototypes/play-calling/tools/plans.sh`: every plan, both bots, sample week and built rosters, for both encounters (about 15 minutes; run it in the background). Writes to stdout.
- `prototypes/play-calling/tools/tune.sh "<label>" '<tuning JSON>'`: one-line smart-bot check of the Goblin Horde default book and the Crypt's suggested book. Good for sweeping a grid in parallel.
- For one-off questions (score by half, a traced game, a reproduction), write a throwaway script in `prototypes/play-calling/scripts/tmp-*.ts`, run it and delete it. Imports need the repo-relative paths those scripts use.

**Tuning knobs** are `DEFAULT_TUNING` in `prototypes/play-calling/src/engine.ts`. Bump `TUNING_VERSION` in `App.tsx` whenever defaults change, or players' saved tuning overrides them. Most knobs are global across encounters (Champion HP, stop chance). Per-encounter levers:
- Goblin Horde: `ramPer`, `pushPoints`, `gateHp`, `ramCap`, `goblinHp` (each minion type has its own HP: the user asked for that).
- Crypt: `skeletonHp` (7), `reknit` (1: wounded skeletons heal to full at the end of every possession), `restless` (0: every kill sticks; 1 = bone piles, 2 = only fire and holy touch skeletons, both kept only for measuring, and the UI no longer explains them), `clearBonus` (both encounters), `ritualClock`, `hardClock`, `vigor`, `wardMin`, `skeletonPer`, `lichHp`, `boltMult`, `lichPoints`, `necroBounty`, `phylacteryHp`, `wraithReform`, `wailMult`, `massStart`, `massGrowth`.

## Updating the tracker

The tracker is a Data-type artifact. Its page and data live in its store, written with the `ArtifactData` tool. Never publish a file to it.

1. Produce `final-gh.txt` and `final-cr.txt` (books.ts output for each plan's book, one line each, with `| takedown pts … | close … | broke …` stripped) and `plans2.txt` (the `plans.sh` output for expert numbers) in a working folder.
   - Lines for books run with `BOTPATH=lich` go in `final-cr.txt` prefixed `lich:`, and their plan rows in `make.mjs` end with `'lich'`, so two plans with the same book (the user's) stay apart.
2. Edit the plan rows and statuses, and the ideas list, in `prototypes/play-calling/tools/tracker/make.mjs`, then run `node make.mjs <folder>`. It writes `<folder>/tracker/plans.json` and `ideas.json`.
3. Upload both as assets: `Artifact` publish with `url`, `asset: true`.
4. In one `ArtifactData` batch:
   - point `datasets/plans` and `datasets/ideas` `source.url` at the new blobs, and set `updated`
   - if the page text changed, `set` `files/index.html` from `{"text": <index.html>}`
   - pin every write with `if_version`: each store write bumps it, and after the last update `plans` was at 16 and `ideas` at 20
5. Delete the previous two blobs (`Artifact` delete with `path` = the asset id). The Nov 29 update left one old blob (`1fa6e839f1a7c2c9a93fea536003e6be`, the old plans.json) because the delete was refused; it's harmless.

Status words: Works (ahead on Normal and Hard, Hard ≥ about +6), Thin on Hard, Not working, Expert only, Baseline, Reference.

## State of play (Nov 29)

**Both encounters** use defense by count:
- Each hero off the ball adds 12% × defensive tier to the chance of stopping the horde's called play, capped at 60%, in one seeded roll per possession. Previews show the play "if it lands".
- A stop gives the next finisher Crit (the fast break).
- The objective, the Death Bolt and the Wail can't be stopped.
- Protect, Ward, Close Out, the Steal, Strip the Ball, Triage and Manual defense are gone.
- **Hits are sized to score, not to kill:** horde damage is ×0.75 (`hordeDamage`), so a landed hit takes a hero down about 25–40% of the time instead of 40–57%. The user wants takedowns to be a threat, not an every-turn event: the tension is the score.

**The Crypt** is the Necromancer's transformation:
- **The ritual** is a flat clock: 4 a turn, 5 on Hard, +1 while the Wight stands, until halftime.
- **The ward:** he can't be hit while 3 or more skeletons stand. Four graves (`graves`) start open and each raises one a turn.
- **The Shambling Mass** (the rebounder's role, there from the start) absorbs a standing skeleton every enemy turn: its hit starts at half (`massStart`) and grows by 4 (`massGrowth`), and the guard thins. Disabled, it doesn't feed. It's the user's design: a scoring threat that escalates into a takedown threat, and a way into the Necromancer. It replaced the Bone Knight, whose skeleton toss copied the Ogre; the Crypt has no Toss play now.
- **An early takedown** breaks the ritual and leaves a Wraith that Wails every turn (¾ of its hit) and re-forms the next possession, worth nothing, while the phylactery stands.
- **Otherwise** he becomes the Lich at halftime.
- **The Death Knight** (the second scorer's role, replacing the Skeletal Archer) arrives at halftime on either path and leads the horde's plays, with the Lich's Dark Command. It was a free takedown until it was bound to the phylactery.
- **The dead are loose:** once the ritual is over, each skeleton standing beyond the first 3 scores 1 a turn, up to 8 (`deadLoose` 8, `deadLooseFree` 3). It was 2, then 4, then 8 on Nov 29 as playtests ignoring the skeletons kept winning big. The bots clear skeletons as they go, so the cap barely moves them; it only bites a player who leaves them standing. A per-possession cap on skeleton points was measured and dropped (hard to explain, and scoring more than 3 at once already takes tactical play). Sanctuary holds them back.
- **No bone piles, 7-HP skeletons** (Nov 29): every kill sticks, so the Wight's Raise Dead never casts (it keeps Unholy Vigor and its bounty), and Spacing → Flurry (Spread the Floor) clears about four skeletons, as many as a Fireball. Skeletons have their own HP (`skeletonHp` 7; goblins stay at 9: at 8 one Fireball clears the ram crew). The Takedown race's book swapped Regroup for Spread the Floor.
- **Skeletons reknit** (Nov 29): a wounded skeleton heals to full at the end of every possession, so it has to fall in one. It stops Spacing's chip damage stacking over several turns into a board wipe (a playtest took 15 skeletons in one possession for +15 after three earlier Spacings). The bots kill skeletons in one possession anyway, so their plans don't move. The board, the builder's notes, a term and the log say so.
- **Open idea: a Q4 hitter** for the free possessions once the Lich and the Death Knight are down (user's idea; try after reknit has been played).
- **The graves sink at halftime** (`graveSink` 1): the open graves leave the board, so closing them only scores in the first half. Before this, the user ignored them early and closed them late for +6 to +9.
- **The phylactery** (30 HP, holy damage only) halves the damage the Lich and the Death Knight take, and keeps the Wraith returning.
- **Suggested plays:** the Crypt has its own (with holy damage), Critical Taunt, Kick Out, Shut It Down, Twin Smite. The general default can't close graves.

**Plans** (`PLANS` in `content.ts`; latest margins are in the tracker):
- Goblin Horde: Clear the Ram, Hunt Champions, Lockdown.
- Crypt (the user's four strategies, Nov 29): Face the Lich (`lich`), Face a Wraith (`break`), Stop the Ritual, i.e. shooting the moon (`moon`), and a Takedown race (`takedown`, now with Spread the Floor), plus the user's own book on two paths. Fire Volume was dropped from the list.

## Unresolved, and decisions still to make

- **Horde halftime adjustments** (backlog item 11). After the double-team was cut, only "Protect the lead", "Dig in" (Champions Armor +1) and the Goblin Horde's "All hands on the ram" remain.
- **Lockdown** is −2.0 / −18.5 (Nov 28, after hits went to ×0.75). It's still not viable; the user is fine with situational defense over a pure defense plan.
- **Critical Taunt** (Provoke → Empower → Backstab ×2.5) is in most strong books. Flagged and not acted on. Backstab ×2 is the candidate fix.
- **The loose dead** (on since Nov 29, up to 4 a turn since the same evening, with the graves sinking at halftime). Replaying the user's two ignore-the-skeletons games by hand: 73–56 becomes 64–68, 70–52 becomes 64–64. The bots clear skeletons, so most plans barely moved, but the **Takedown race** collapsed (+10.8 / −3.3 → −4.3 / −16.2): its bot path doesn't value graves. Either teach that path to close graves, or accept it as the line the loose dead punish.
- **Destroy the horde** (Nov 29, replaces the mercy rule; the word "mercy" is not used in the game): clearing the board ends the game with +2 for each possession left, at least +2 (`clearBonus`). The objectives panel advertises it at 2 enemies left; the builder's notes say when a play would do it. The user chose this over a second-half floor and wants to watch it in week-over-week testing with real results: the sample week's high touches and the user's skill make clears common (4 of 6 games), but most players may not see the same lines.
- **Timeouts reveal the stop roll** (a retake replays it). The user is fine with it: timeouts are for undoing a bad decision. Recorded in the tracker.
- **Stop the Ritual is a gamble:** the bots pull off the moon in 25% of Hard games, and a failed one is costly on the sample week (60–85).
- **The Death Bolt and the Wail** now cause most Crypt takedowns (about 35% of them take a hero down): both aim at the lowest-HP hero every turn. If playtests still feel like "protect the Wizard", aim them elsewhere (the last scorer?).
- **The Mass's spill** (a weapon kill spills its absorbed skeletons as bone piles, rebuilding the guard) was proposed as a second step and not built.
- **The bots see the horde's turn (Nov 29, `BOT` in the engine).** `project()` plays out the enemy turn after the party's play (no stop roll) and counts the horde's hits, hero takedowns, Death Bolt and Wail at half weight (`hordeWeight` 0.5), plus the destroy-the-horde bonus. The ram, the ritual and the loose dead stay with the multi-turn objective terms: one turn ahead, Call the Pack refills the ram, so clearing the crew looked worthless and the gate fell. At full weight the one-turn view also outweighed the Goblin Shaman (its value is long-term) and Clear the Ram fell to −11 on Hard. Minions count by the kill (`killCount`, a flat 1, not by HP), and taking the Shambling Mass down before halftime costs the skeletons it would eat (`massCredit`). Scripts can switch any of it off: `BOT='{"seeHorde":false,"killCount":false,"massCredit":false}'` is the old bot.
- **A hardening phylactery** (backlog item 12): starts around 25 HP, +3 at each enemy turn to 40 at halftime. The 40-HP phylactery had one playtest; the user then set it back to 30 to try four graves alone.
- **Fire Volume** (no holy damage) fell to +5.3 / −8.2 with the 4th grave and lower with the loose dead (it can't close graves), and was dropped from the Crypt's plans on Nov 29. Bring it back only with a way past the graves.
- **The user's book** (Critical Taunt, Kick Out, Twin Smite, Double Trouble) is in the simulator as `cr-user-break` and `cr-user-lich`. The user beats the bots by 10–30 points on Hard; read bot margins as a floor.
- **Possession time:** recent Crypt playtests ran 27–48 seconds on average (one game was 108), against a goal of about 20 (backlog item 7).
- **The bots ignore the horde's turn** except through the stop-chance term in `project()` (engine). Their play choice doesn't foresee the horde's hits.

## Rejected options (don't re-propose without new evidence)

- **Grading hits by damage size:** adds a judgment per hit.
- **Champions coming back after a takedown** (difficulty option B): it moves the two encounters in opposite directions.
- **Ward as Blink** (Quick on an ally): one defender guarantees a stop.
- **The Ritual fed by every skeleton:** it ran away. Replaced by the flat clock.
- **The halftime double-team:** too obscure.
- **A re-forming Wraith that scores each time:** a points farm. Re-forms are worth nothing.
- **Difficulty through Champion HP alone:** squeezes out every plan without Critical Taunt.
- **Open graves feeding the ritual:** too blunt; every plan dropped and Fire Volume collapsed (Nov 29).
- **Skeletons guarding the phylactery:** the same skeletons guarding two things confused the user, and it removed the early-phylactery tension they like (Nov 29).
- **The Lich absorbing skeletons:** repeats the Shambling Mass's rule and only works on the Lich path.
- **Skeletons worth no points:** the user doesn't want minions that do and don't score shown differently.

## Gotchas

- **Faster possessions (Nov 29):** identical minions share one chip and open graves one card in `Board` (a tap aims at the next one in the stack, or unpicks the last when a multi-target move is full). Each saved play's chip (builder and plan bar) shows its best target (`project()`, minions deduplicated) and what the scoreboard would show for it (`simulateBuild`); tapping loads it aimed, ready to Run.
- **The play log** (`src/log.ts`) keeps one entry per possession (its frames, score and stats) and writes it two ways: the **Recap** (▶ your play, ◀ the horde's turn, score by quarter, scoring by source at halftime and the final, stops against expected) and **Every beat** (the old format plus a Playbook line). The user pastes Every beat for playtests. The recap reads the frames' text with regexes, so if you reword a frame (a strike, the ritual, a stop, a takedown), check the recap still labels it.

- **Edits:** Prettier reflows long lines, so scripted find/replace edits must match the formatted text. Read the lines first.
- **The roll:** the seed comes from the week index, encounter and difficulty, XORed with a per-game salt the app picks at tip-off (`newGame(tuning, difficulty, salt)`), so each game rolls its own dice and a timeout replays the same roll. The simulators pass no salt, so their numbers stay comparable run to run. Before Nov 28 every Hard sample-week game rolled the same dice (low on P2–P5), which made two playtests look lucky. Only `finishLive(l, defense, { preview: true })` and `runPossession(..., { preview: true })` skip it. The builder's horde preview must pass `preview: true`, or it would reveal the roll.
- **Browser checks** (Playwright, `executablePath: '/opt/pw-browsers/chromium'`, 390×844):
  - The Plan screen's objectives sit under its **Horde** tab.
  - A finisher with Split asks for extra targets and needs **Done**.
  - The warded Necromancer's card is disabled while aiming.
- **Effects:** `useEffect(() => { … })` with braces (`CLAUDE.md`). The Wraith (`kind: 'wraith'`) is created at runtime by `takedown()` and doesn't exist until then.

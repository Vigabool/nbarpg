# Play-calling prototype: handoff notes

For a new thread picking up the game (`prototypes/play-calling/`). **The play-calling version is now the game** (since Nov 28, 2026): it began as a prototype, and the original turn-based app in `src/ui/` is the frozen legacy app. See `CLAUDE.md`. The design history and every tuning result are in `docs/concept-play-calling.md`; open ideas are in `docs/backlog.md` ("Play-calling prototype: ideas to come back to"). This file holds what those don't: how the user likes to work, where things live, how the numbers are made, and what's unresolved. Current as of Dec 5, 2026.

**Keep this file current.** When work on the prototype changes something recorded here (a link, a convention, the tuning targets or method, the state of play, an open decision, or a rejected option), update this file in the same commit. Change the "Current as of" date when you do.

## Where things live

| What | Where | Notes |
| --- | --- | --- |
| The game (the playable page) | https://claude.ai/artifact/MMemEKiBujoQHu4G9GaSbF | Republish to this URL after every change: `node prototypes/play-calling/build.mjs`, then publish `prototypes/play-calling/dist/page.html`. Never make a new artifact. |
| Strategy tracker | https://claude.ai/artifact/Edp1qkTxp68y8mNRUidMYH | A Data (dashboard) artifact. See "Updating the tracker" below. |
| Powers List | https://claude.ai/artifact/PKpiBcAw2HuMB9Q29HdAWr | A Claude Docs doc (project id `PKpiBcAw2HuMB9Q29HdAWr`, body node `3ac78ecb-926e`). Every move, effect, defense, special and the Crypt's rules. The user asked for direct edits, not suggestions. Keep it in step when moves or rules change. |
| Friends' playtest site | https://vigabool.github.io/nbarpg/ | Built from the `playtest` branch by `.github/workflows/pages.yml`: the game since Dec 4 (it was the legacy app before). Ship from `main` with a merge that keeps `main`'s files (`playtest` has its own merge history, so a plain push is refused; the steps are in `CLAUDE.md`), only when the user says to; it doesn't follow the Monday data job, so ship again for a newer week. |
| Legacy app's test artifact | https://claude.ai/artifact/2C61RY3DSCSKkhJZ4JKLoN | The frozen turn-based app in `src/ui/` (see `CLAUDE.md`); the game doesn't touch it. |
| Setup screens | `prototypes/play-calling/src/setup/Setup.tsx` | Roster, Encounter, Heroes, Games. A sticky step strip (done steps tappable); Find on a hero signs best fits one slot after another; auto-draft up front on an empty roster; Heroes is skipped when every hero plays; Pick games opens with Smart picks applied (`withSmartPicks`). |
| Season data | `virtual:seasons` (the plugin in `prototypes/play-calling/vite.config.ts`), from `public/data/` | The page bundles the newest season (2026–27, live: the Monday **Refresh season data** job adds the week just played) and 2025–26 (the sample week's season, playable as a replay). `build.mjs` runs `npm run data:build` first, so every republish has the latest week. A new run starts on the live season's newest week; the Roster screen's Season picker switches seasons (and clears the roster). Saves from before seasons load as 2025–26. |
| Monday republish | Claude scheduled task "Republish the game with the new week" (`trig_013F2Tikm1UKoS296ateZKzA`), Mondays 13:41 UTC | About 2½ hours after the data job: checks that the job succeeded, type-checks, pulls, runs `build.mjs` and republishes the game's artifact. It changes no code. It stores no claude.ai connectors and needs none: the artifact tools come with the session. First run Dec 7; if it can't publish, read its report. |
| Branches | `main` | Commit, `git pull --rebase origin main`, push. A major feature gets its own branch off `main`, merged back when done. The Monday data job commits to `main`. `possession-prototype` is retired (Dec 4). Never push `playtest` unless told. |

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
- **More difficulty must leave an average night recoverable** (Dec 3): prefer flat pressure, or pressure that scales with your best hero (the hunt), over anything one hero is the answer to.
- **The Goblin Chieftain holds the army together** (Dec 3): his fall ends the siege. Holding the gate should be rare; the gate falling is a change of phase, not a loss.
- **Offense is the fun part.** Defense should be situational and simple. "Simpler is better": they rejected per-hero defensive effects as one more thing to track.
- **Don't nerf the star.** "Fireball is the three, SGA carrying is right." Support other strategies instead of weakening the strong one.
- **Don't fix difficulty with enemy HP.** Making takedowns slower is less fun. Prefer horde-side scoring (objective pace, hit points on Hard). Lower enemy HP where possible. The Lich is the one accepted exception: the boss fight should take a few plays.
- **Obscure rules get cut.** The halftime double-team was removed because a shot turned over with nothing on screen explaining why. Anything that can cancel a player's action needs a visible reason in the builder or Horde calls.
- They liked these and want to keep them: the Crypt's story (the Necromancer becoming a Lich, the halftime transformation, the phylactery), the Wraith's Wail, Horde calls, and the stop chance badge.

## Tuning method

**Targets (since Nov 29):** the smart bot, playing an encounter's suggested playbook on the 32 built rosters, should land near **+16 on Normal and +6 on Hard**. They were +12 / +2 with the old, weaker bots; when the bots learned to see the horde's turn, the user kept the game as it was and moved the targets (Goblin Horde default +18.1 / +3.4, Face the Lich +16.2 / +8.3). Expect heavy tuning once different players play the full game with real weeks; until then, don't re-tune difficulty from bot margins alone. The expert bot should still win most games. Also watch the share of close games (within 8 points; 20–45% is healthy) and whether each plan stays viable.

**Bots.** The *smart* bot plays a four-play book with automatic defense and an Iso when the book runs dry. The *expert* bot plays every saved play plus Isos. Since defense became a count, the expert's defense search has nothing to choose, and it now scores worse than the smart bot on some plans. **Treat the smart bot as the reference.**

**The builder bot** (Dec 5, `buildCall` in the engine; the user's idea: "I create plays on the fly in every game"). It designs each possession's play from the heroes' moves instead of picking from a book: a beam search that starts from every finisher alone and every library play on every target, then adds one enabler at a time at any place before the finisher, keeping the best `BOT.builderBeam` (12) at each length, up to four steps. Each step costs `BOT.touchCost` (1) × possessions left ÷ the hero's touches left, so it saves a scarce hero; at 0 it burns touches early and does worse in the Lair. It uses the same one-turn scoring as the smart bot (`project`), any path, and the specials a hero has. About 3 seconds a game (the smart bot is about 0.15). Run it with `BUILDER=1` in `books.ts` (the book only feeds the halftime adjustment) or the `builder` line in `sim.ts`.
- **Smart bot (suggested book) → builder, 32 built rosters, Normal / Hard (close games):** Goblin Siege +4.9 / −6.8 → **+42.4 / +36.8** (11%); Crypt +15.5 / +8.3 → **+52.7 / +44.3** (2%); Lair +14.3 / −0.5 → **+27.6 / +15.1** (6%; 2.3 chests and 57 gold kept, it woke the dragon in every game at about P9).
- **Sample week, Hard, builder (cold Wizard):** Goblin 79–27 (79–31), Crypt 81–54 (81–54), Lair 76–63 (72–47). The user's Hard playtests: Goblin +8 to +44, Crypt +20 to +38, Lair +1 to +29. So the builder plays at about the user's level in the Crypt and the Lair, and well above it in the Goblin Siege: it clears the Sapper, Shaman, Hexer and Sharpshooter by P5 (with Shadowstep and Last Stand), never routs the army, and the horde scores about 1 a possession after that (the "free window" below, played to the end).
- **It is not the tuning reference** (the user, Dec 5: "not all players will play optimally", so don't crank the difficulty to it). The targets stay on the smart bot and the suggested book; read the builder as roughly a skilled player.
- **The game's ✨ Suggest uses it** (Dec 5): it builds the possession's play from the heroes' moves, seeded with the player's library, and fills in the builder; a play that matches a saved one lights up its chip. It took 0.7 to 0.9 seconds a tap in headless Chromium, so the button reads "Thinking…" while it runs. Before, Suggest picked the best play from the four-play book (an Iso when the book ran dry). The Guide's "A possession" entry says so.

**Bot paths in the Crypt.** Each Crypt plan in `PLANS` can carry a `path` (`BotPath` in `content.ts`), passed to `bestCall`/`project`:
- `'break'` (and no path): the original scoring. The guard, graves and breaking the ritual count; the phylactery only when it breaks.
- `'lich'`: preparing for the Lich. Phylactery damage counts 6 ÷ its HP per point; the guard counts only as takedown points (graves count when the loose dead are on).
- `'moon'`: phylactery damage before halftime counts 8 ÷ its HP per point, and taking the Necromancer only counts once the phylactery is gone.
- `'takedown'`: the ritual and graves don't count; taking out the horde's current hitter counts 5 instead of 3.
- With the loose dead on, every path values clearing skeletons that would score.
- `sim.ts` uses the plan's path; `books.ts` takes `BOTPATH=break|lich`. The game's Suggest uses no path.
- **The bots are weaker than the user**, who beats them by 10–30 on Hard, and they don't reproduce a skilled player's lines (the phylactery-then-Necromancer break; leaving skeletons standing and farming them late). Read bot margins as a floor, and check exploit fixes by replaying the user's log by hand (see "How the Crypt was tuned").
- **Reference plans:** `cr-user-break` and `cr-user-lich` are the user's own book: Critical Taunt, Kick Out, Twin Smite, Spread the Floor (Double Trouble until Nov 29, kept in `REFERENCE_PLAYS`; `planPlay(id)` finds either).

**Scripts** (run from the repo root with `npx tsx`):

- `prototypes/play-calling/scripts/books.ts`: the smart bot on the sample week, then the best books on the 32 built rosters. Prints margins, stops, takedown points, close %, and how often the ritual broke.
  - `ENC=crypt`
  - `BOOKS="a,b,c,d;e,f,g,h"` scores given books (ids from the library or `REFERENCE_PLAYS`)
  - otherwise it searches every four-play book that uses all five heroes (`TOP=60`, `EXCLUDE=critical-taunt`, `BENCH=warrior,rogue`)
  - `TUNE='{"key":value}'` overrides tuning
- `prototypes/play-calling/scripts/trace.ts`: one sample-week game, possession by possession (the smart bot's call and the floor after). `ENC`, `STRATEGY`, `HARD=1`, `TUNE`.
- In the Dragon's Lair, `books.ts` also reports how often the dragon woke (and by ambush), was slain (and when), chests opened and gold kept, and the Gorger: its HP on rising, how often and when it went down, and swallows, lunges broken and cut-outs per game. `BOTPATH=heist|grab|slayer`. The user's book is `dl-user` (`BOOKS="critical-taunt,provocative,kick-out,split-crit-shot" BOTPATH=grab`).
- `prototypes/play-calling/scripts/sim.ts`: the sample week, both bots.
  - `ENC=crypt`
  - `STRATEGY=<plan id>` (from `PLANS` in `content.ts`), or `PLAYBOOK=a,b,c,d`
  - `ROSTERS=8 MODES=balance,offense,defense,flexibility` for the built rosters
  - `OFFNIGHT=wizard` for a cold-shooter night
  - `TUNE=…`, `DEBUG=1`, `VERBOSE=1`
- `prototypes/play-calling/scripts/stops.ts`: how often horde hits are stopped, by source. It was written for the per-hero defense; it still runs, but most of its categories no longer apply.
- `prototypes/play-calling/tools/plans.sh`: every plan, both bots, sample week and built rosters, for both encounters (about 15 minutes; run it in the background). Writes to stdout. Its output is the tracker's `plans2.txt`.
- `books.ts` runs take 5–15 seconds each, so sweep a grid in parallel: a jobs file of `setting|book|…` lines through `xargs -d '\n' -P 4` (plain `xargs` strips the quotes from JSON in `TUNE` and `BOT`).
- `prototypes/play-calling/tools/tune.sh "<label>" '<tuning JSON>'`: one-line smart-bot check of the Goblin Siege's suggested book (Hold the Gate path) and the Crypt's suggested book. Good for sweeping a grid in parallel.
- For one-off questions (score by half, a traced game, a reproduction), write a throwaway script in `prototypes/play-calling/scripts/tmp-*.ts`, run it and delete it. Imports need the repo-relative paths those scripts use.

**Tuning knobs** are `DEFAULT_TUNING` in `prototypes/play-calling/src/engine.ts`. Bump `TUNING_VERSION` in `App.tsx` whenever defaults change, or players' saved tuning overrides them. Most knobs are global across encounters (Champion HP, stop chance). Per-encounter levers:
- Goblin Siege: `ramPer`, `pushPoints`, `gateHp`, `ramCap`, `goblinHp`, `sappers`, `sapperHp`, `sapperPoints`, `chargeGate`, `chargeHp`, `sapperReplant`, `boltCharge`, `boltGate`, `trollHp`, `tollMult`, `tollOnTroll`, `tollEnablers`, `rampageMult`, `rallyGoblins`, `pillageCap`, `bossPoints`, `boltBreak`, `sharpQ`, `chiefStrikes`, `chiefBonus`, `berserkImmune`, `routGoblins`, `trollSure`, and the Wolf Riders: `wolfRiders`, `wolfQ`, `wolfHp`, `wolfGate`, `wolfRaid`, `wolfPoints`, `wolfQuick`, the Chieftain out of reach `chiefAloof`, the Bugbear Brute `brute`, `bruteQ`, `bruteHp`, `bruteArmor`, `bruteEarly`, the hunt `huntStar` and `huntBonus`, the Firebomber `firebomber`, `fbHp`, `fbSplash`, and `breachBonus` (each minion type has its own HP: the user asked for that).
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
   - pin every write with `if_version`: each store write bumps it, and after the last update (Dec 5) `plans` was at 20 and `ideas` at 24
5. Delete the previous two blobs (`Artifact` delete with `path` = the asset id). Two old blobs are left because their deletes were refused (`1fa6e839f1a7c2c9a93fea536003e6be` and `60a041e251d6b59dbbe46918c605a24c`, old plans.json files); they're harmless.

Status words: Works (ahead on Normal and Hard, Hard ≥ about +6), Thin on Hard, Not working, Expert only, Baseline, Reference.

## State of play (Dec 4)

**Both encounters** use defense by count:
- Each hero off the ball adds 12% × defensive tier to the chance of stopping the horde's called play, capped at 60%, in one seeded roll per possession. Previews show the play "if it lands".
- A stop gives the next finisher Crit (the fast break).
- The objective (the siege on the gate, the ritual), the Troll's toll and Rampage, the Death Bolt and the Wail can't be stopped.
- Protect, Ward, Close Out, the Steal, Strip the Ball, Triage and Manual defense are gone.
- **Hits are sized to score, not to kill:** horde damage is ×0.75 (`hordeDamage`), so a landed hit takes a hero down about 25–40% of the time instead of 40–57%. The user wants takedowns to be a threat, not an every-turn event: the tension is the score.

**The Goblin Horde is the Goblin Siege** (built Nov 30 from [`concept-goblin-siege.md`](concept-goblin-siege.md); its "As built" section has the tuning path):
- **One gate** (70 HP), hit three ways, none stoppable by defense: the ram (each pushing goblin a quarter of its hit), Sappers' charges (planted the turn after a Sapper arrives and every 2 turns after; a charge blows next turn for 12 × tier unless its 6 HP are taken first: a splash won't) and the Shaman's Lightning Bolt (every other turn, 10 × tier; a hit of 6 or more breaks it on the turn it's about to strike). 1 point per 3 gate damage (`ramPer` 3 since the first playtest), +5 when it falls (`breachBonus`); then each goblin pillages for 1 a turn, at most 4.
- **The Chieftain** is there from tip-off (worth 8, Armor 2): Rally (1 goblin to the ram) and Command (+3 to the horde's play) on alternate turns, and he strikes (+3) when no other Champion can, so the horde always has a play to call. **Out of reach** (Dec 1, `chiefAloof`, the user's design): nothing touches him (hits, splash, Split, picks; his card is disabled while aiming) until the horde calls him as its finisher, which shows in Horde calls a possession before he strikes (`callHorde` clears `aloof`); he stays in reach after that. He never strikes from out of reach: a mid-turn switch (`chooseCall(g, true)`, when the party's play took out the last hitter) can't make him the finisher, so the horde has no play that turn and calls him at its end. Nor is he called while a hitter is still due to arrive (`HITTERS` in the engine: the Brute in Q2), so all three hitters fall first; clearing the Hexer and Sharpshooter before Q2 leaves the horde with no play until the Brute arrives (Dec 3, after two playtests had him in reach at P3). The point: no rout before the hitters are cleared, so the rout lands around P9 instead of P5–P6.
- **The Bugbear Brute** (Dec 1, `brute`): arrives in Q2 with Taunt (the old Ogre rule: single-target hits must go to it unless Guided, wider ones must include it) and Armor 1, 0.8× the average of the Hexer's, Sharpshooter's and Shaman's HP, no player of its own; it strikes in the horde's plays after the Sharpshooter. The third hitter to clear before the Chieftain steps in.
- **The hunt** (Dec 3, `huntStar`, `huntBonus` 3): in the second half Storm the Walls aims at the top scorer (`huntStarOf`) instead of the lowest-HP hero, and a called strike on them scores +3 ("top scorer +3" in the frame). Hunting alone made the game easier (fewer takedowns than hitting the most hurt hero); the bounty is what makes it pressure. It's meant to tax a hot night and leave a cold hero alone.
- **The Goblin Firebomber** (Dec 3, `firebomber`, `fbSplash` 3, `fbHp` 0.7; the user's idea): arrives with the Brute (`bruteQ`) behind its Taunt, no player of its own. Its **Firepot** is an optional setup step in all three siege plays (Command → Firepot → strike): 3 to every hero (Armor counts, Quick doesn't dodge it or get spent, untargetable heroes skipped), scoring only takedowns (`firepot()` in the engine). A stop cancels it. The Defense summary gives it a card with a row per hero hit.
- **The early Brute** (`bruteEarly`, off): the Brute arrives the turn after the last hitter falls. Measured and left off: it cost a cold-Ranger night the most (Hold the Gate 65–53 → 64–72 on the sample week) and Street Fight 10 on built rosters.
- **The breach scores +5** (`breachBonus`, was +10): the user wants the gate to fall in most games, as a change of phase rather than a loss.
- **The Troll** (the rebounder's role, 1.5× HP) never joins the horde's plays. **The toll:** every finisher that damages the Chieftain or the Troll is hit back once (a horde hit). Disabled → no toll; Taunted → it hits the Warrior. Quick can't dodge the toll or the Rampage (`trollSure`, Nov 30): Spacing's Quick had made beheading nearly free.
- **The rout:** the Chieftain down → the goblins (unless the gate has fallen: then they keep pillaging), the Sappers and the Shaman flee, and no more goblins come; the Wolf Riders still ride in at halftime, so the game ends when the berserk Troll, the riders and any Champions left are beaten. The user wants the Chieftain to hold the army together: the ram stops at the rout. A standing Troll goes **berserk** (it can't be Taunted or Disabled): a Rampage every turn (¾ of its hit, ignoring Armor) on the hero who felled him, then whoever hit it last.
- **The Wolf Riders** (Dec 1, the user's idea): 3 outriders arrive at halftime (Q3) on every path, 12 HP, Quick, worth 2 each. They answer to no one, so the rout doesn't send them home, and the horde can't be destroyed before they're beaten. While the gate stands and the army holds, each torches the gate for 1 a turn (scores like the ram); after a breach or a rout, each raids for 1 a turn. Sanctuary holds them back. They make the second half matter after an early rout: the Behead line used to end around P8–P9 with a +7 bonus.
- Three Sappers (one a quarter, 20 HP, worth 2). The Hexer and the Sharpshooter (both Q1; the Sharpshooter is Quick), then the Bugbear Brute and the Firebomber (Q2), run the horde's plays: Hunt the Disruptor, Cut Off the Healer, Storm the Walls (each: an optional Command or Hex, an optional Firepot, then the strike).
- Gone: the Barrier, War Drum, Call the Pack, Block, the Ogre and Goblin Toss, the Shaman bounty, the loot wagon. (Taunt is back, on the Bugbear Brute.)
- **Suggested plays** (`GOBLIN_PLAYBOOK`, Dec 5): Critical Taunt, Kick Out, Split Crit Shot, Provocative. See "Suggested plays" below.

**The Dragon's Lair** (built Dec 4 on branch `claude/tender-turing-od928j` from [`concept-dragons-lair.md`](concept-dragons-lair.md); its "As built" section has the rules and numbers) is a heist: rob a sleeping dragon's hoard.
- **Noise** fills the sleep meter (30): a chest opened 3, a kobold 1, a guardian 2, an area move 2, the Scale Priest's chant 4. The **sleeping breath** scores 1 a turn, +1 per 8 noise (+1 on Hard, `hardSnore`); it can't be stopped. When the meter fills, or the party hits the sleeping dragon (an **ambush**, ×1.5), it wakes: **Fire Breath** hits every hero every turn (0.35 × its hit, +1 per 25 gold held, counted live).
- **Chests** (4: two at tip-off, one in Q2, one in Q3) are locked while their kobold guards stand (2 each, `chestGuards`; a finisher on a locked chest is a turnover). Open one for 2 points and 25 gold. One is a **Mimic** (no tell): the first real hit reveals it, it bites, and it joins the horde's hitters.
- **The getaway:** gold is a tally (the final screen and the log show it), kept only on a win or a slain dragon (then +50, the hoard). Nothing spends it yet.
- **Guardians:** the Kobold Firecaller (top scorer) leads the horde's three called plays; the Magma Drake (rebounder, Armor 1); the Scale Priest (assists; its chant, broken by any damage on the turn it would finish; awake, it heals the dragon); the Kobold Trapper (second scorer, Q2; a snare every 2 turns on the hero who finished the last play, disarmed by a hit); the Wyrmling (steals, Quick; **Shiny Thief** takes 25 gold, and any hit before the next enemy turn makes it drop it). Two **fire vents** erupt every 3 turns on the last finisher until blocked. Dragonkin take half from fire.
- **Slaying the dragon** (2.25× the boss's HP, worth 20) ends the game and always wins: +max(destroy bonus, enough to win).
- **After the first playtests (Dec 4, second pass):** awake, the dragon strikes first in the horde's called plays (`dragonCalls` 2), so waking costs more than the snore it ends and defense has a job in the second half. Loose kobolds roam: each enemy turn one moves to a chest short of guards (`koboldRoam` 1), and can lock an opened one again (the user's call). After every play a "Noise +N (Spacing 2, a kobold 1, …)" line says where the noise came from; the sleep meter opens "What wakes the Dragon" (the rules and this game's tally); the builder's note and Horde calls show the play's noise by source. Fire Breath's line names Armor's cut; Sanctuary's Lair wording says what it holds back.
- **Third pass (Dec 5): the Gorger and live fury.** At halftime the Gorger (🪱) rises (+5 noise), sized by the first half's takedowns (40 HP, +3 a meal, at most 80). Each enemy turn it rears at the biggest meal (the most HP, or a Taunter) and swallows them next turn unless one hit of 12+ or a Disable breaks the lunge. A swallowed hero sits out and is digested each turn (+2); 15 damage of any kind on the Gorger cuts them out (+2). Fire Breath's fury is now live (gold held now, not at the wake). See the concept doc's "Third pass".
- **Gold (Dec 5):** chests pay 25 (a full heist, three real chests, 75), the hoard 50, the Wyrmling steals up to 25, Fire Breath +1 per 25 held. A clean heist outpays a slay; both is the jackpot.
- **Status (Dec 5): the user calls the Lair "a pretty good place."** The settled numbers, the simulator's Gorger report and the levers for later are in the concept doc's "Settled" section.
- **Suggested plays** (`LAIR_PLAYBOOK`, Dec 5): Critical Taunt, Kick Out, Shut It Down, Split Crit Shot: **+14.3 / −0.5**, 45% close. The old book (Critical Taunt, Marked Man, Shut It Down, Twin Smite) was +18.0 / +3.2, 41% close (+13.8 / −0.8 before the Gorger). The user's book (`dl-user`): +12.7 / −1.9; the user beat it on Hard by 1 to 29.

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
- **Suggested plays** (`CRYPT_PLAYBOOK`, Dec 5): the user's own Crypt book, Critical Taunt, Kick Out, Split Crit Shot, Twin Smite (holy damage for the graves). See "Suggested plays" below.

**Plans** (`PLANS` in `content.ts`; latest margins are in the tracker):
- Goblin Siege (Dec 4: Wolf Riders, out-of-reach Chieftain, Brute, +5 breach, the hunt, the Firebomber), each on its own bot path: Hold the Gate (`gate`, suggested) +5.4 / −6.8, Behead the Horde (`behead`) +1.8 / −8.3, Street Fight (`street`) +6.2 / −11.8, Troll First (`troll`) −1.8 / −12.1, the user's book (`gh-user`) −0.2 / −8.3, and the user's playtest book on the Behead path (Critical Taunt, Kick Out, Double Trouble, Spread the Floor standing in for their Quick Clear and Stab) +3.8 / −7.2. Smart bot, 32 built rosters; the tracker has these (Dec 4). Every plan is below the +16 / +6 targets on purpose: the user asked for a harder siege and beats the bots by 15–25 on Hard. The bots never get Troll First's rout: they don't plan the Troll, then the hitters, then the Chieftain.
- Dragon's Lair (Dec 4, second pass), smart bot, 32 built rosters: Clean heist (`dl-heist`, path `heist`) +15.0 / −1.7, 0.8 chests, 7.5 gold kept (2.1 chests and 22 gold without roaming kobolds); Smash and grab (`dl-grab`, `grab`) +16.7 / +0.4, 2.1 chests; Dragonslayer (`dl-slayer`, `slayer`) −7.1 / −21.6 but wins 26 of 32 on Normal: it slays the dragon in 73% of Normal and 66% of Hard games (about P9) and loses big otherwise. Read the slayer's margin with its win rate: a slay wins by as little as 1.
- Crypt (the user's four strategies, Nov 29): Face the Lich (`lich`), Face a Wraith (`break`), Stop the Ritual, i.e. shooting the moon (`moon`), and a Takedown race (`takedown`, now with Spread the Floor), plus the user's own book on two paths. Fire Volume was dropped from the list.

## Suggested plays (Dec 5)

**Each encounter starts on its own suggested book**, so a player can tip off without building one. The plan screen says whether the book is the suggested one; change a play there and that encounter keeps the player's book (`books` in the save, per encounter); **Suggest plays** goes back to the suggested four and forgets it. A halftime swap lasts for that game only. The Guide has a "Your playbook" entry. Before this, the book carried over from game to game and started on `DEFAULT_PLAYBOOK` (Frost Bolt, Spread the Floor), which no encounter suggests.

The books come from how the user plays (their books in the reference plans): Critical Taunt and Kick Out are in every one, Twin Smite in the Crypt, and two plays of their own, **Split Crit Shot** (Spacing → Empower → Aimed Shot, the same steps as Double Trouble) and **Provocative** (Provoke → Empower → Spacing → Backstab), which moved from `REFERENCE_PLAYS` into the library (`TEMPLATES`) so they can be suggested. A player who saved their own copies sees them twice in the library. Each book is the user's core (Critical Taunt, Kick Out, Split Crit Shot) plus one play for the encounter. **Twin Smite belongs to the Crypt alone** (the user, Dec 5: its point is holy damage); the bots did better with it in the Siege and the Lair (below), and the user chose Split Crit Shot there anyway. The bots are weak with Split Crit Shot (it spends the Ranger's few touches), so read these as a floor. Picked from `books.ts` runs over the user's plays plus each library play as the fourth, then a full search (`EXCLUDE=double-trouble TOP=24`; its sample-week first pass misses good books, so read it as a check). Smart bot, 32 built rosters, no path, Normal / Hard:

| Encounter | Suggested book | Margins (close) | It replaced | Best alternatives |
| --- | --- | --- | --- | --- |
| Goblin Siege | Critical Taunt, Kick Out, Split Crit Shot, Provocative | +4.9 / −6.8 (20%) | Critical Taunt, Spread the Floor, Twin Smite, Kick Out: +5.4 / −6.8 (42%) | Kick Out, Crack the Shell, Spread the Floor, Double Team +13.5 / −2.0 (none of the user's plays but Kick Out); Kick Out, Double Team, Twin Smite, Provocative +7.0 / −1.3; with Twin Smite for Split Crit Shot +9.3 / −3.5 |
| The Crypt | Critical Taunt, Kick Out, Split Crit Shot, Twin Smite | +15.5 / +8.3 (39%) | Critical Taunt, Kick Out, Shut It Down, Twin Smite: +12.8 / +7.9 (36%) | Provocative, Kick Out, Split Crit Shot, Twin Smite +21.0 / +13.8 (25%) and Spread the Floor, Twin Smite, Split Crit Shot, Provocative +22.4 / +17.7 (20%): stronger, but well over the targets and fewer close games |
| Dragon's Lair | Critical Taunt, Kick Out, Shut It Down, Split Crit Shot | +14.3 / −0.5 (45%) | Critical Taunt, Marked Man, Shut It Down, Twin Smite: +18.0 / +3.2 (41%) | with Twin Smite for Split Crit Shot +22.7 / +7.4; Critical Taunt, Kick Out, Split Crit Shot, Spread the Floor +15.5 / −0.7; with Double Team +15.5 / −0.3 |

- The Lair book is loud (Fireball, Spacing): the dragon wakes in 94% of games at about P9; 0.7 chests and 9 gold kept (the old book: 22%, 0.3 chests, 5.5 gold).
- Sample week, smart bot (measured on the first pass, with Twin Smite in the Siege and Lair books), old → new, Normal / Hard: Goblin 70–75 / 72–54 → 75–73 / 75–77; Crypt 58–54 / 58–79 → 64–48 / 66–72; Lair 63–42 / 56–47 → 68–47 / 64–58. Cold Wizard: Goblin 68–95 / 70–77 → 73–78 / 73–78; Crypt 55–51 / 62–64 → 66–46 / 62–67; Lair 55–42 / 56–47 → 60–45 / 61–53. One game each, so noisy; the built rosters are the reference.
- **The tuning targets (+16 / +6) are read on the suggested book**, so the bot baseline moved: the Crypt is on them; the Siege is about where it was and the Lair a little under, both below the targets. The plans in `PLANS` keep their own books, so the tracker's numbers don't move.



- **The Goblin Siege after 11 Hard playtests** (Nov 30 to Dec 4; the user won all of them, by 8 to 44):
  - **Split Crit Shot** (Spacing → Empower → Aimed Shot with Split) takes out two Champions a possession; it costs the Ranger touches (the user ran out in two games). Halving Split on single-target finishers was proposed and held.
  - **The Wizard is the linchpin:** Spacing splashes, passes Split and Quick, and strips enemy Quick. A cold Wizard loses the sample week on Hard (65–78); a cold Ranger wins (64–56). New pressure must leave an off night recoverable (see the design principles).
  - **A free window:** clearing the Hexer and Sharpshooter by P2 leaves the horde with no play until the Brute arrives at P4. `bruteEarly` closes it but was left off.
  - **The reference games** (80–72 on Dec 3, 85–72 on Dec 4, both called good by the user): the gate fell before the rout, so the pillagers stayed and the second half was a race to the end. The Dec 4 game went all 12 possessions and ran the user out of touches.
  - The Firebomber hasn't thrown a firepot in a playtest yet (the one game it appeared in, it fell the possession after arriving).
  - The name on screen is still "Goblin Horde"; "Goblin Siege" is an open choice (keep the `goblin-horde` id).
  - The setup's Smart pick still weighs the old roles' threat (`PICK_WEIGHTS.threat` in `setup/picks.ts`), and knows nothing of the Brute, the Firebomber or the riders.
- **Live-season weeks play harder than 2025–26.** Players are rated on their last 15 games (form), not whole-season averages. The suggested Goblin book on built rosters: 2026–27 weeks 1–6 −0.3 / −14.6, 2025–26 weeks 1–6 +5.6 / −10.3 (Dec 4). Tuning stays on 2025–26; run `books.ts`/`sim.ts` with `SEASON=2026-27` to check live weeks, and don't re-tune from them until people have played real weeks.
- **Horde halftime adjustments** (backlog item 11). After the double-team was cut, only "Protect the lead", "Dig in" (Champions Armor +1) and the Goblin Horde's "All hands on the ram" remain.
- **Lockdown** is −0.2 / −16.2 with the new bots (Nov 29). It's still not viable; the user is fine with situational defense over a pure defense plan.
- **Critical Taunt** (Provoke → Empower → Backstab ×2.5) is in most strong books. Flagged and not acted on. Backstab ×2 is the candidate fix.
- **Destroy the horde** (Nov 29, replaces the mercy rule; the word "mercy" is not used in the game): clearing the board ends the game with +2 for each possession left, at least +2 (`clearBonus`). The objectives panel advertises it at 2 enemies left; the builder's notes say when a play would do it. The user chose this over a second-half floor and wants to watch it in week-over-week testing with real results: the sample week's high touches and the user's skill make clears common (4 of 6 games), but most players may not see the same lines.
- **Timeouts reveal the stop roll** (a retake replays it). The user is fine with it: timeouts are for undoing a bad decision. Recorded in the tracker.
- **Stop the Ritual is a gamble:** the bots pull off the moon in 25% of Hard games, and a failed one is costly on the sample week (60–85).
- **The Death Bolt and the Wail** now cause most Crypt takedowns (about 35% of them take a hero down): both aim at the lowest-HP hero every turn. If playtests still feel like "protect the Wizard", aim them elsewhere (the last scorer?).
- **The Mass's spill** (a weapon kill spills its absorbed skeletons as bone piles, rebuilding the guard) was proposed as a second step and not built.
- **The bots see the horde's turn (Nov 29, `BOT` in the engine).** `project()` plays out the enemy turn after the party's play (no stop roll) and counts the horde's hits, hero takedowns, Death Bolt and Wail at half weight (`hordeWeight` 0.5), plus the destroy-the-horde bonus. The ram, the ritual and the loose dead stay with the multi-turn objective terms: one turn ahead, Call the Pack refills the ram, so clearing the crew looked worthless and the gate fell. At full weight the one-turn view also outweighed the Goblin Shaman (its value is long-term) and Clear the Ram fell to −11 on Hard. Minions count by the kill (`killCount`, a flat 1, not by HP), and taking the Shambling Mass down before halftime costs the skeletons it would eat (`massCredit`). Scripts can switch any of it off: `BOT='{"seeHorde":false,"killCount":false,"massCredit":false}'` is the old bot.
- **A hardening phylactery** (backlog item 12): starts around 25 HP, +3 at each enemy turn to 40 at halftime. The 40-HP phylactery had one playtest; the user then set it back to 30 to try four graves alone.
- **Fire Volume** (no holy damage) fell to +5.3 / −8.2 with the 4th grave and lower with the loose dead (it can't close graves), and was dropped from the Crypt's plans on Nov 29. Bring it back only with a way past the graves.
- **The user's book** (Critical Taunt, Kick Out, Twin Smite, Double Trouble) is in the simulator as `cr-user-break` and `cr-user-lich`. The user beats the bots by 10–30 points on Hard; read bot margins as a floor.
- **Possession time:** Crypt playtests ran 42–76 seconds a possession on Nov 29, then 26 in the last game (after stacked minions, play chips and the tuckable plan bar). The user isn't sure 20 is the right goal; keep cutting UI steps and things to track (backlog item 7).
- **Possession time, Goblin Siege:** 104–140 seconds in the first siege games, 39–51 by Dec 3.
- **The Crypt is called good pending more testing** (Nov 30). The last playtest, a strong Face the Lich line that left skeletons standing, lost 73–75: the horde scored 31 from the ritual, 12 from hits and 32 from the loose dead (8 a turn for four turns, from 22 standing), and the user spent a lot of touches. Watch whether 8 a turn is too punishing for casual players, and whether Q4 needs a hitter (backlog item 13).

- **The Dragon's Lair, the third four Hard playtests (Dec 5, the Gorger's first; played on the build before the gold rebalance): 70–69, 70–65, 76–64, and a slay on the last possession 88–59.** The user: the Gorger "did its job… I stopped it from triggering, but it really slowed down other angles." It never swallowed anyone: a Split finisher's second target broke its lunge each turn, and it fell at P9–P10 (+6). Margins were the closest yet (they were +9 to +28 the round before); possessions slowed to 38–53 seconds. Fixed: Flurry's leftover hits could land on the sleeping dragon and wake it (game 3, P5).
- **The Dragon's Lair, the second four Hard playtests (Dec 5; 69–53, 81–72, 79–51, 68–46):** chests after the wake were free (now live fury) and the second half funneled into slaying the dragon (now the Gorger). Gold rebalanced at the user's word (Dec 5): chests 25 (a full heist, three real chests, is 75), the hoard 50, the Wyrmling steals 25, fury +1 per 25 held (one chest), `BOT.heistGold` 0.18 (the same weight per chest). A clean heist now outpays a slay; both is the jackpot (125). Watch whether the Gorger feels like a threat.
- **The Dragon's Lair, the first four Hard playtests (Dec 4; the user won all four, 70–48, 69–60, 64–59 and a slay 87–48, "fairly difficult"):**
  - Waking the dragon used to cut the horde's scoring: the snore was +5 a turn on Hard near a full meter, Fire Breath a flat +3, and the guardians were down by P5–P6, so the second half had no called play. Hence `dragonCalls`. Watch whether the second half now feels like a fight.
  - The user's Spacing → Split Aimed Shot took a Champion down on P1 in three of four games; Spacing's splash also found the Mimic and wore chests open by accident (one reason for roaming kobolds).
  - The vents hit for 3 a few times and were blocked by stray splash: cheap pressure, not a decision yet.
  - Roaming kobolds stop the bots' chests almost entirely (0.8 a game on the heist); a player has to clear the loose ones (area moves are loud). Watch whether chests still feel worth it.
- **The Dragon's Lair, first pass (Dec 4):**
  - The bots open few chests (1–2 of 4): they clear the Champions first, then the chests, because a chest doesn't score against them. The heist path weighs gold at 0.3 a gold (`BOT.heistGold`) and gives partial credit for guards down and chest damage (`BOT.guardShare`). A player who wants gold will open more; watch how much it costs them.
  - The bots ambush the dragon in their last possession or two (the wake rarely comes from noise: 61 of 64 wakes on the suggested book were ambushes). Harmless to the score, but it means the noise meter rarely fills for them.
  - The Mimic has no tell (the user's choice); add one if it feels unfair.
  - The fixed vents are an experiment (the user's call): adjust or remove them if they don't work.
  - Smart pick's threat weights know nothing of the Lair's roles.

## How the Crypt was tuned (a template for the Goblin Horde)

Nov 29–30, from about a dozen Hard playtests on the sample week. The loop:

1. **Read the log by possession** and split the horde's points by source (the recap's FINAL lines give hits, ritual or ram, loose dead or pillage). Find what made the game easy or hard: a farm, a free stretch of possessions, a rule that did nothing.
2. **Add a setting, off by default** (`DEFAULT_TUNING`, `BOT` for bot behavior), so before and after can be measured with `TUNE=`/`BOT=`.
3. **Sweep every plan with `books.ts`** (seconds each, 32 built rosters, both difficulties) and, for the tracker, `plans.sh`. Note close-game share and plan viability, not just the margin.
4. **Replay the user's log by hand under the change.** The bots don't play like the user: they never left skeletons standing, never stacked Spacing chip damage, and missed the phylactery-first line. Several fixes (graves sinking, the loose-dead cap, reknit) moved the bots by less than a point and the user's game by 10–30.
5. **The user decides**, often between two options with numbers. Then: default on, bump `TUNING_VERSION`, and update every explainer (board line, builder note, Horde calls, a tappable term, the Guide, the scoring rules), the Powers List, the tracker, this file and the design history.

**What worked best:** fixes aimed at one exploit that leave normal play alone, checked by the bots *not* moving: the graves sink at halftime (late grave farming), the loose dead up to 8 (ignoring skeletons), reknit (chip damage stacking into a wipe), destroy the horde (a clear board ends the game with a bonus). Each has a visible line on the board.

**What didn't:** caps the player has to remember (a per-possession cap on skeleton points: "hard to explain"); +1 HP (four Spacings still deal 8, and it broke Spread the Floor); counting the horde's objective in a one-turn bot preview (Call the Pack refills the ram, so clearing the crew looked worthless).

**Bot changes that matter for the Goblin Horde:** the bots now see the horde's turn at half weight. At full weight they stopped killing the Goblin Shaman (its value is long-term: War Drum, Call the Pack), the gate fell in 17 of 32 Hard games, and pillage snowballed into −60 to −100 losses. If Goblin Horde plays feel off, check the Shaman and the ram's crew first.

**How the Goblin Siege was tuned** (Nov 30 to Dec 4, 11 Hard playtests): the same loop, with a second test beside the bots: the off night (`OFFNIGHT=ranger` / `wizard` on the sample week). The rout kept coming too early (P5) and emptying the second half, so the fixes moved the boss out of reach rather than propping up the board after him: the Wolf Riders (halftime, survive the rout), the Chieftain out of reach until he's the called finisher, the Bugbear Brute and the Firebomber in Q2, the hunt in the second half. Gate levers alone (lower HP, more goblins, stronger fuses) hurt the bots and casual players far more than the user, who kills the Shaman early. The full path is in the design doc's "As built" sections.

## Rejected options (don't re-propose without new evidence)

- **The ram keeps pushing after the rout** (Dec 3): the Chieftain holding the army together is the design.
- **Gate HP alone for difficulty** (Dec 1–3): 45–55 HP cost the bots 5–12 on Hard but barely touched the user, who kills the Shaman early and defuses charges.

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
- **A cap on skeleton points per possession** (Nov 29): hard to explain, and scoring more than 3 at once already takes tactical play. Measured at 0, 1, 2 and 3: 0 and 1 cost every plan 5–15 on Hard.
- **+1 skeleton HP against Spacing:** four Spacings still kill an 8-HP skeleton, and Spacing → Flurry stops clearing fresh ones (2 + 5 = 7).
- **Bone piles (Restless Dead):** removed Nov 29; they only mattered to weapon-kill books and the user never saw one. `restless` 1 and 2 remain only for measuring.

## Gotchas

- **Faster possessions (Nov 29):** identical minions share one chip ("💀 7 HP ×12") and open graves one card in `Board` (a tap aims at the next one in the stack, or unpicks the last when a multi-target move is full). Each saved play's chip (builder and plan bar) shows "+you / +horde" on its best target (`project()` finds the target, minions deduplicated; `simulateBuild` gives the numbers, as the scoreboard would). Tapping a chip loads the play and asks for a target (the user turned auto-targeting off). The plan bar tucks into a round PLAN button in the corner (`planTucked`, remembered).
- **The builder** (Nov 30) is two steps, `MovePicker` and `PlayStrip` in `App.tsx`: tap-to-add enabler cards (one row per hero, same-size cards three across; used heroes show only their move, the finisher's hero is hidden), then finisher cards (heroes not passing). Enablers fill `slots[0..2]` in tap order and close the gap on removal; the finisher is `slots[3]`. Under its top bar, `CallLine` (the called play's target hero, striker, stop chance and points) and `HordeStrip` (enemy HP mini cards) keep the board's key facts in view. The play designer uses the same `PlayStrip` and `MovePicker` (`PickerHeroes` tells the picker who can play: the game's heroes, or every hero in the designer).
- **Horde calls follow a switch (Nov 30):** when the play you're building takes out one of the called play's actors, the horde switches (`chooseCall` in `enemyTurn`), and the preview's switch frame carries the new call (`Frame.call`). `simulateBuild` puts it on `Sim['horde'].call` (null when no one is left to run a play), and Horde calls, the builder's call line, the 🎯 on hero cards and the 1/2 badges on enemy cards all read it. The row's detail says who was taken out and what the horde runs instead.
- **The builder's tabs:** once a finisher is chosen (and aimed), the builder goes back to **1 · Enablers**.
- **The possession summary** (`src/summary.tsx`, Nov 30) replaced the step-by-step replay: after Run, an Offense page and a Defense page, built by diffing the frames' board snapshots (damage, HP, statuses, points) and reading `Frame.stop` for the stop roll. Points labels come from the ko frames (takedown value, then any bonus); other horde actions become rows of boxes in `hordeRow` (regexes over the frame text: reword a horde frame and check its row; unknown text falls back to a `hordeLabel` note box). The Next button lives in the summary's sticky header. The hero detail pop-up reuses the same boxes: `moveRows` turns a move's data into its Does and Pass rows; add a new effect there. Split and arc targets come from `Frame.roles`, set in the engine's step where the targets are chosen and in Smite's arc loop. If a new effect (a status, a hero buff) should show as a box, add it to the diff in `stepSummary`.
- **The play log** (`src/log.ts`) keeps one entry per possession (its frames, score and stats) and writes it two ways: the **Recap** (▶ your play, ◀ the horde's turn, score by quarter, scoring by source at halftime and the final, stops against expected) and **Every beat** (the old format plus a Playbook line). The user pastes Every beat for playtests. The recap reads the frames' text with regexes, so if you reword a frame (a strike, the ritual, a stop, a takedown), check the recap still labels it.

- **Halftime play stats** (Dec 5): a built possession whose steps match a saved play in the playbook counts as that play (`beginLive(game, playId)` in `runBuild`), so halftime's "calls, pts" and its suggested swap (it swaps the play with the fewest points) see it. Before, every possession went to `live` and every play showed 0 calls. A Suggest play that isn't in the book still counts for none.
- **Enemies without a player** (the Wolf Riders, the Gorger) have no `tier`: guard any `tierLabel(e.tier)`. The Plan screen's Horde tab crashed on them in the Goblin Siege and the Lair until Dec 5.
- **Status chips on cards wrap** (`.chips .chip`): a long one (the Gorger rearing) used to widen the whole page on a phone.
- **The Barrier and the Block are gone from the rules**, and since Dec 5 from the play blurbs, tags, the Sure term and the Guide. The engine still has their dead flags (`barrier`, `block`, `barrierUp`) and the builder's Barrier notes; nothing sets them.
- **Edits:** Prettier reflows long lines, so scripted find/replace edits must match the formatted text. Read the lines first.
- **The roll:** the seed comes from the week index, encounter and difficulty, XORed with a per-game salt the app picks at tip-off (`newGame(tuning, difficulty, salt)`), so each game rolls its own dice and a timeout replays the same roll. The simulators pass no salt, so their numbers stay comparable run to run. Before Nov 28 every Hard sample-week game rolled the same dice (low on P2–P5), which made two playtests look lucky. Only `finishLive(l, defense, { preview: true })` and `runPossession(..., { preview: true })` skip it. The builder's horde preview must pass `preview: true`, or it would reveal the roll.
- **Browser checks** (Playwright, `executablePath: '/opt/pw-browsers/chromium'`, 390×844):
  - The Plan screen's objectives sit under its **Horde** tab.
  - A finisher with Split asks for extra targets and needs **Done**.
  - The warded Necromancer's card is disabled while aiming.
- **Effects:** `useEffect(() => { … })` with braces (`CLAUDE.md`). The Wraith (`kind: 'wraith'`) is created at runtime by `takedown()` and doesn't exist until then.

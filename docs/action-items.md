# Action Items

**The one list of things to build, check, test or decide later, and the ideas to try.** If you note something to come back to, it goes here, not in the handoff, the backlog or a concept doc. Those docs explain *why* (the design, the numbers, the history); this file says *what's left to do*. Current as of Dec 6, 2026.

- **Adding an item:** put it under the right heading with what to do, where it came from (a doc section, a playtest, a date) and, if it isn't obvious, when it's done.
- **Finishing an item:** delete it here in the same commit as the work, and record the result where it belongs (the handoff's state of play, the design history, the tracker).
- **Ideas** the user hasn't decided to build go under "Ideas to try" at the end; move one up when the user says to build or test it.
- **The legacy app** (`src/ui/`, frozen) has no items here. Its plans stay in `docs/backlog.md` until the user asks for legacy work.

## 1. The encounter refactor: what's left

Steps 0–2 (the reference run, event tags, one definition per encounter) were merged to `main` on Dec 6 (merge `db24c10`). The plan and the method are in the handoff's "The reference run and the encounter refactor". Every piece below must leave play unchanged: run the checks under "After each step" (type-check, `format:check`, `check:game`, the Practice walkthrough at 390×844), plus the 160-game random-play hash and a seeded game per encounter compared on the built page.

- [ ] **Rebuild the refactor's scratch checks.** The random-play hash and the built-page comparison were scratch scripts, never committed. Rebuild them and add them to `prototypes/play-calling/scripts/` with the first piece of step 3 or 4, so later pieces don't have to.
- [ ] **Step 3: shared building blocks.** Only while building the next new encounter, and only for a piece three encounters would use. Nothing is pulled out ahead of time. Candidates:
  - fuses and countdowns (the Raid's Sapper charges and Earthquake, the Lair's snore and traps, the Crypt's ritual clock);
  - waves and arrivals (`quarters`, `bossQuarter`, `beforeArrivals`, `addEnemies`);
  - the horde's step kinds, still a `switch` in the engine's called play (`callPack`, `warDrum`, `firepot`, `command`, `hex`, `enervate`, `hit`, `toss`): an encounter can't add its own yet.
- [ ] **Step 4a: the compact summary reads tags.** `hordeLabel` and `shortLabel` in `src/summary.tsx` still label horde actions with regexes on their words (the compact summary came from `main` after step 2). Switch them to the tags, like the Detailed pages and the Recap. Until then, rewording a horde frame means checking the compact summary by hand.
- [ ] **Step 4b: move the last per-encounter pieces into the folders:** the encounter picked from the week in `newGame` (`engine.ts`), the title tiles and the Quick-game picker (`App.tsx`, `Setup.tsx`), the Guide's list (`GUIDE_ENCOUNTERS`), and the first-sight cards (`firsts.ts`, which still test `g.siege` and `g.lair`).
- [ ] **Step 4c: dead code.** Remove it, or the user decides it comes back:
  - the loot wagon: `wagon` (never made), the wagon branches in `App.tsx` and `summary.tsx`, and the "gold from the loot wagon" line on the final screen (`g.gold` itself is live: the Lair sets it);
  - the Barrier: `Enemy.barrier` is never set, so the Shaman's Barrier row and chip, `warDrum`, `shamanCast`, `barrierUp`, the builder's Barrier notes (`barrierOnFinisher`, `barrierBrokenBefore`) and the `barrier` and `war-drum` tags never happen;
  - the Block's dead `block` flag.
- [ ] **Step 4d: tidy-ups.** The `short` name helper is copied in each encounter's `play.ts`; the Goblin Raid's cast doubles as the shared default (`ENEMY_INFO`); `Game.gate` is on every game though only the Raid uses it (the Crypt's and the Lair's objective points still count as `stats.horde.gate`).
- [ ] **Step 4e: new encounters get their own tuning group and enemy types.** The existing `DEFAULT_TUNING` stays one flat list (agreed Dec 6). This lands with the first new encounter.

## 2. Due soon

- [ ] **Mon Dec 7: check the first Monday republish.** The scheduled task "Republish the game with the new week" (`trig_013F2Tikm1UKoS296ateZKzA`, 13:41 UTC) runs for the first time. Check that the Refresh season data job succeeded, that the task republished the game's artifact, and read its report if it didn't.
- [ ] **Recalibrate tiers on 2026–27.** The backlog's live-season plan says to run `npm run data:calibrate` on 2026–27 after 6–8 weeks and adopt the result at a chapter boundary if the tier mix moved. The live season is about seven weeks in. (Shared code: the legacy checks apply, and the game's reference run will move if tiers change.)
- [ ] **Refresh the tracker's plan rows after Armor joined the stop** (Dec 6, `armorStop`). They need a `plans.sh` run (about 15 minutes alone), then the steps in the handoff's "Updating the tracker".

## 3. Build: small fixes

- [ ] **Smart pick weights know the old horde.** `PICK_WEIGHTS.threat` (`prototypes/play-calling/src/setup/picks.ts`) weighs the old roles. It knows nothing of the Goblin Raid's Brute, Firebomber or Wolf Riders, or the Dragon's Lair's roles.
- [ ] **The Powers List and the Lair.** The Dragon's Lair concept doc lists the Powers List as still open for the Lair's rules: check the doc covers them and fill the gaps.
- [ ] **`scripts/stops.ts` is out of date.** It was written for per-hero defense, and most of its categories no longer apply. Update it to defense by count (and Armor's share) or delete it.
- [ ] **Committed leftovers.** `prototypes/play-calling/scripts/tmp-outcomes.ts` (throwaway scripts are meant to be deleted), `vite.log` and `shots2/` at the repo root were committed with the playtest-site switch (`55cc663`). Delete them, or keep anything still used.

## 4. Test with new players

- [ ] **Watch someone who has never played** (all three teaching phases are built; see the handoff's "Teaching new players"). Note where they stall in the first two possessions, whether they finish game one, and whether they Build by game two. Seconds per possession too. If they still stall, the next things to try are: Horde calls above the objective panel, a lighter objective panel, encounter complexity labels (ordering encounters by how many rules they add), and a shorter Practice game (the length is hardcoded at 12).

## 5. Watch in playtests

Questions the next playtests should answer. Note the answer here (or move the item to Build) when a log settles it.

**Every encounter**
- [ ] **Possession time.** The old goal of about 20 seconds may not be right; recent games ran 26–53. Keep cutting UI steps and things to track.
- [ ] **Do the defense dice feel fair?** One seeded roll per possession, now with Armor counting toward the stop.
- [ ] **Destroy the horde** (`clearBonus`): how often do players clear the board on real weeks? The sample week's high touches make clears common (4 of 6 games); most players may not see them.
- [ ] **Split Crit Shot** takes out two Champions a possession. Held because it burns the Ranger's touches. If it still dominates, halve Split's second target on single-target finishers (a global rule: it moves the Crypt too).
- [ ] **Critical Taunt** (Backstab ×2.5 on a Taunted target) is in most strong books. Flagged, not acted on; ×2 is the candidate fix.

**The Goblin Raid**
- [ ] **The Firebomber** hasn't thrown a Firepot in a playtest yet. Watch whether Firepot plus a strike makes the Wizard (22 HP) a takedown too often, and whether Screen (Armor +2 to all) starts earning a slot.
- [ ] **The hunt:** does the second half going after your top scorer (+3 a hit) feel fair and readable?
- [ ] **The free window:** clearing the Hexer and Sharpshooter by P2 leaves the horde with no play until the Brute arrives at P4. `bruteEarly` closes it but cost an average Ranger night the most.
- [ ] **Behead and Troll First** are thin for the bots, which never complete Troll First's rout. Does a player who plans it (Troll, hitters, Chieftain) do better?
- [ ] **The Chieftain stepping in:** does it feel like a payoff? And does the Brute's Taunt read clearly (the builder warns when it redirects your finisher)?
- [ ] **The Wolf Riders and the berserk Troll** together after an early rout: too much? Do the riders' Dodges read clearly?

**The Crypt** (called good on Nov 30, pending more testing)
- [ ] **The loose dead at 8 a turn:** a fair clock, or too punishing for casual players? The last playtest lost 73–75 with 32 loose-dead points.
- [ ] **Reknit:** does "wounded skeletons heal at the end of each possession" read clearly?
- [ ] **Q4:** do the free possessions after the Lich and the Death Knight fall feel empty? If so, try the Q4 hitter (Ideas to try).
- [ ] **The Death Bolt and the Wail** cause most Crypt takedowns, both aimed at the lowest-HP hero. If it feels like "protect the Wizard", aim them elsewhere (the last scorer?).

**The Dragon's Lair** (called "a pretty good place" on Dec 5)
- [ ] **The Gorger:** does it stay a threat once familiar? (Levers: `cutPoints`, `cutOut`, `gorgerCap`; see the concept doc's "Settled".)
- [ ] **Chests:** worth it at 25 gold with live fury and roaming kobolds?
- [ ] **The Mimic:** does it need a tell? (It took the Wizard down twice in late Spacing reveals.)
- [ ] **The fire vents:** do they earn their place?
- [ ] **The sleep meter:** should it drain on a quiet possession?

## 6. Check later, on live data

- [ ] **Live weeks play harder than 2025–26** (Dec 4: the suggested Goblin book −0.3 / −14.6 on 2026–27 weeks 1–6 against +5.6 / −10.3 on 2025–26). Tuning stays on 2025–26. Once people have played real weeks, check with `SEASON=2026-27` on `books.ts`/`sim.ts` and decide whether to re-tune.
- [ ] **Re-tune difficulty after real players play full games** with real weeks. Until then, don't re-tune from bot margins alone (the handoff's "Tuning method").

## 7. Waiting on a decision from the user

- [ ] **The horde's halftime adjustment:** what should it be, and how does the player see it coming? Only "Protect the lead", "Dig in" and the Raid's "All hands on the ram" remain.
- [ ] **What gold buys.** The Lair's gold is a tally; nothing spends it yet.
- [ ] **How the weekly data reaches the friends' link.** `playtest` doesn't follow the Monday job; today it's a manual ship.
- [ ] **The next encounter to build.** Ten concept docs are written (the handoff's "Proposed encounters"); step 3 of the refactor waits on it.

## 8. Ideas to try

Not decided. Each says what it is and when to try it.

- [ ] **A Q4 hitter in the Crypt** (the user's idea, Nov 29): a new scoring threat in Q4 for the free possessions once the Lich and the Death Knight are down, possibly only once the Lich has fallen. Try it if reknit and the loose dead at 8 still leave Q4 empty.
- [ ] **A phylactery that hardens before halftime** (the user's idea, Nov 28): it starts around 25 HP and gains 3 max HP each enemy turn to 40 at halftime (damage stays), so early focus is cheap and waiting moves it out of easy Smite range. Variant: it starts at 40 and heals 3–4 each enemy turn until halftime. The bots never go for the phylactery before halftime, so only playtests can judge it. The 40-HP phylactery had one playtest; the user set it back to 30 to try four graves alone.
- [ ] **The Mass's spill:** a weapon kill on the Shambling Mass spills its absorbed skeletons as bone piles, rebuilding the guard. Proposed as a second step after the Mass and not built.
- [ ] **Full-court press:** run a possession with all five heroes and no defenders for big offense and an unopposed horde turn. Sanctuary is the safe version.
- [ ] **Specials as plans:** each double-double or triple-double special unlocks a plan, not just a bigger hit (Volley as the Ranger's own crew clear, Chain Lightning Exposing every Champion…).
- [ ] **The Giant's Hall's Hearth:** an objective for the Giant's Hall (designed in `concept-play-calling.md`, not built), a tug-of-war that scores at the end of each quarter.

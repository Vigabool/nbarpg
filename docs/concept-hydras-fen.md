# The Hydra's Fen: cut, then burn

An encounter for the game (`box-score-heroes/`), from the Dec 6, 2026 brainstorm. **Built Dec 11, 2026** on the branch `claude/project-thread-i7ozu9`, merged to `main` the same day; see "As built" at the end for what changed from this design. The user asked for it as **a more advanced encounter**: it asks the player to plan two steps ahead (a cut now, a sear before the next enemy turn) and to build a playbook around one buff. All numbers are placeholders for the simulator to tune.

## The story

A many-headed Hydra lairs in a drowned temple at the heart of a fen. Cut off a head and two grow back from the stump, unless the wound is seared. Lizardfolk worship it and tend its wounds. Everything serves that picture:

- **The heads** are the horde's hitters, and each head standing drips venom into the fen (the clock).
- **A severed head leaves a stump** that regrows two heads unless fire or a Piercing hit sears it first.
- **Lizardfolk tenders** tear seared stumps open again.
- **The Heart** sits in the Hydra's body under heavy scales. Each seared stump strips a scale away.
- At halftime the Hydra **rises from the water**, and its tail joins the fight.

The fantasy is the oldest boss fight there is (Heracles and the Lernaean Hydra, a staple of D&D and Zelda), and the lesson is the one the myth teaches: hacking alone makes it worse.

## Why it's advanced

- **The order of a play matters more than anywhere else.** The expert line cuts a head with an enabler and sears the stump with the finisher in the same possession (Frost's Pierce into Aimed Shot, or a Lightning Bolt then a Fireball).
- **Careless scoring feeds the horde.** A head taken down and left unseared adds a head and a point of venom a turn.
- **One buff carries the encounter:** fire or Pierce. A playbook with neither will struggle, and the scouting report should say so plainly.

It should unlock after the Goblin Raid and the Caravan Run, or be labelled "Advanced" on the Encounter screen.

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Cut and burn** (`sear`) | Heads, seared at once | Head takedowns, venom kept low, the Heart's scales stripped for a late kill | Needs fire or Pierce on most possessions |
| **Pierce the Heart** (`heart`) | The Heart, through its scales | Buckets on the boss every possession, and the slay | The heads run free and the venom climbs; a race |
| **Let them grow** (`grow`) | Heads, unseared, for takedown points | Lots of takedowns | The venom and the extra hitters can outscore it; the most fragile plan |

The encounter must be winnable without slaying the Hydra, and the slay must not be automatic.

## The horde's scoring

The pattern from the Crypt and the Goblin Raid: something defense can't stop, telegraphed threats offense can cut short, and called plays that defense stops.

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | **Venom:** each head standing drips 1 a turn (+1 on Hard). Second half: the **Tail Sweep** | Fewer heads. Only seared heads stay gone |
| **Telegraphed** (fully preventable) | **Stumps** regrowing; **tenders** reopening a seared stump | **Offense:** sear the stump, kill the tender |
| **Called plays** | The heads' strikes on heroes, and takedowns | **Defense**, as everywhere |

**Venom** is the central rule. It scores for each head standing, so the board itself shows the horde's pace: three heads, 3 a turn; five heads, 5 a turn. It's the Crypt's loose dead turned into the main clock.

## The heads and the stumps

- **Three heads at tip-off**, a fourth grows at Q2 (the second scorer). Each is a Champion card with modest HP (about 0.6× a Champion's), worth 4 when taken down.
- **A head taken down leaves a stump** (a card: 🩸 Stump, "regrows 2 heads after the next enemy turn"). It's a fuse, shown in Horde calls.
- **Searing:** any **fire** damage (Fireball, Meteor) or any **Piercing** hit (Smite, Aimed Shot, Deadeye, or a finisher that Read or Frost passed Pierce to) on a stump seals it for good. A hit without fire or Pierce does nothing to a stump; the builder must say so before the play runs ("needs fire or Pierce to sear").
- **An unseared stump regrows two heads** at the end of the next enemy turn, so the party always has one possession to answer. Regrown heads have half a head's HP and are worth 2 (not 4), so farming them never pays as well as the venom costs (watch this in the simulator: `regrowPoints`).
- **The Hydra has at most nine heads** (`maxHeads`). At nine it bellows: the horde's called play gains +3 (Command) every turn until a head falls.
- **Each seared stump strips one scale** from the Heart (Armor −1, see below). Searing is how the Cut and burn plan opens the kill.

### The heads (box-score roles)

| Role (box score) | Head | Its job |
| --- | --- | --- |
| Top scorer | **Venom Head** | Leads the horde's called plays: **Venom Spit** on the hero who last took down a head |
| Second scorer | **Fang Head** (grows at Q2) | The second striker in the called plays |
| Assists leader | **Mesmer Head** | **Hypnotic Gaze:** the setup step of the called plays; Exposes the target (+3 from the strike) |
| Steals leader | **Snatcher Head** (Quick) | **Snatch:** a strike on the hero who finished the last play; Quick, so the first hit on it misses |
| Leading rebounder | **The Tail** (rises at halftime) | **Tail Sweep:** see Halftime |
| Best opposing performance | **The Heart** | The boss (below) |
| Minions (opposing points) | **Lizardfolk tenders** | See below |

Regrown heads are plain heads with no role: they join the called plays as extra strikers, so every unseared stump makes the horde's offense deeper as well as its venom.

## The tenders (the minions)

- Lizardfolk wade in each quarter (9 HP, worth 1, like goblins).
- **Each enemy turn, one tender tears a seared stump open again** (it becomes a fresh stump, regrowing after the next enemy turn unless seared again). The tender doing it is marked in Horde calls, so the player sees which one to hit.
- Tenders give area damage its job: a Fireball clears tenders and sears stumps in the same move.
- With no seared stumps to tear open, tenders crowd the heads: while 3 or more tenders stand, the Heart is out of reach (the Necromancer's ward, made of lizardfolk). Open: whether this is one rule too many for this encounter.

## The Heart (the boss)

- **The Heart** is in the body, on the floor from tip-off. It takes 2.25× the boss's HP (as the dragon does) and has **Armor 4**, one point per scale.
- **Each seared stump strips one scale** (down to Armor 0). Pierce ignores the scales outright, which is what makes the Pierce the Heart plan possible.
- A hit on the Heart scores a bucket (2), as on any Champion.
- **Slaying the Hydra ends the game** with the destroy-the-horde bonus or enough to win, whichever is more (the dragon's rule). Open: whether that's right here, or the score should still decide.

## Halftime: the Hydra rises

The fen drains and the Hydra heaves its body out of the water.

- **The Tail** (the rebounder's role, 1.5× a Champion's HP, Armor 1) joins. **Tail Sweep** hits every hero every other turn for half its hit (Armor counts). It can't be stopped: it's the Wail's role, and it keeps the horde scoring if the party has cut and seared every head.
- **Every unseared stump left at halftime regrows at once**, so the second half opens on the first half's mistakes.
- A new wave of tenders arrives.

**If every head is down and seared,** the Hydra thrashes: the Tail Sweeps every turn instead of every other (the linchpin lesson: cutting the last head must not end the horde's offense).

## Lessons carried over

- **Every cancellation needs a visible reason.** A hit on a stump that doesn't sear, a tender reopening a stump, a regrowth: each gets a line in the builder's note or Horde calls before it happens.
- **Don't nerf the star.** A Fireball night is meant to be great here; support the Pierce lines instead of weakening fire.
- **Don't fix difficulty with enemy HP.** Venom per head and the regrowth count are the levers.
- **The bots need to see stumps coming.** `project()` must count a stump's regrowth and a tender's reopening, or the bots will cut heads and drown in venom.

## Simulator and bots

- Bot paths for the three plans. A new report: heads standing per possession, stumps seared vs regrown, and the share of venom in the horde's points.
- The advanced encounter can sit a little below the usual targets (the smart bot near +12 on Normal, +3 on Hard), but every plan should still win on Normal.
- Check a night with **no fire and no Pierce** in the lineup: it should be hard, not hopeless.

## Tuning knobs (new, placeholders)

`hydraHeads` (3), `headHp` (0.6), `headPoints` (4), `regrowCount` (2), `regrowHp` (0.5), `regrowPoints` (2), `maxHeads` (9), `venomPer` (1), `hardVenom` (1), `heartHp` (2.25), `heartArmor` (4), `tailHp` (1.5), `tailSweep` (0.5), `tailEvery` (2), `tenderReopen` (1), `tenderWard` (3, or off).

## Open questions

1. **The Immortal Head:** in the myth, one head can't be killed, only cut off and buried. It could be the boss instead of the Heart: out of reach until every mortal head is seared, then a Warrior's Slam buries it. More mythic, one more rule.
2. Does a regrown head carry its parent's role (a second Venom Head), or is it always plain? Plain is simpler.
3. Should holy damage sear too, so the Cleric's Smite is a fire stand-in? (Smite already Pierces, so it sears either way.)
4. The tenders' ward on the Heart: in, or out for simplicity?

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide's Rules tab (a Hydra's Fen section), term pop-ups (Venom, Stump, Sear, Regrow, Scales, Tail Sweep), the scouting report (How they score: venom per head; How you stop it: sear with fire or Pierce; Watch for: tenders), the Encounter screen card, the Powers List doc.

## Decided (Dec 11, the user)

1. **The hybrid sear:** a head cut by fire or Pierce is seared at once; a head cut any other way leaves a stump that a later fire or Piercing hit sears (the design above had every cut leave a stump). As written, enablers rarely kill a head, so the cut-with-the-enabler, sear-with-the-finisher line almost never came up; the hybrid makes the finisher's damage type the choice that matters.
2. **Cut to keep it readable:** the tenders' ward on the Heart, the Immortal Head, regrown heads carrying their parent's role, and the bellow at the head cap.

## As built (Dec 11)

Folder `encounters/hydras-fen/`, settings `hydra…` (`tuning.ts`), `scripts/hydra-stats.ts` breaks a run down by source (venom, Tail Sweep, hits; heads cut and seared, stumps, the Heart). New enemy kinds: `hydraHeart` (the boss), `hydraHead` (a regrown head) and `stump` (an object). The role heads are the shared roles: Venom Head (top scorer, `hexer`), Mesmer Head (assists, `shaman`, Hypnotic Gaze as the `hex` step), Snatcher Head (steals, `cutthroat`, Dodge), Fang Head (second scorer, `sharpshooter`, Q2), the Tail (rebounder, `ogre`, Q3). It's listed after the Standing Stones, with "Advanced" on its title tile and in its Guide entry.

What the simulator moved (smart bot, the suggested book Critical Taunt, Kick Out, Split Crit Shot, Crack the Shell; 32 built rosters × 4 seeds):

- **The Hydra grows a head every enemy turn, two after halftime** (`hydraGrow` 1, `hydraGrowHalf` 2; new). Without it the party cut and seared the four role heads by P4, the horde had no striker and no venom, and the smart bot won by +50 on both difficulties (horde 7 points a game). Growth is the persistent threat the heads alone couldn't be: the party has to keep cutting just to hold the Hydra back, and every possession spent on the Heart lets it grow. At 2 a turn all game it was −11 on Normal.
- **The Heart has 2.25× the boss's HP** (the dragon's; the draft 1.5×): at 1.5 it was pierced in 31 of 32 games by P8; at 2.25 in about a quarter of Normal games, near the end.
- **A regrown head is worth 1** (the draft 2): the party farmed them (+50 in takedowns a game).
- **At most 7 heads** (the draft 9), and **Hard adds 1 venom a turn while any head stands** (`hydraHardFlat`; the draft +1 a head). Venom that scales with the heads snowballed: a cold Wizard lost by 35 on Hard.
- **Tail Sweep scores 3** (`hydraSweepPoints`).
- **A stump regrows at the end of the next enemy turn but one** (`hydraStumpFuse` 2): one more possession to sear it. A tender's torn-open stump regrows a turn sooner, so it has the same window.
- **Lizardfolk tear by count (Dec 11, the user's playtest):** the marked tender was invisible on the board, so now, while 3 or more Lizardfolk stand (`hydraLizardTear`; a Disabled one doesn't count), they tear one seared stump open each enemy turn. "Tenders" are just "Lizardfolk" now. At 3 it was too hard on Hard (+11.6 / −4.3), so Hard's flat venom is off (`hydraHardFlat` 0). At 2: +6.0 / −9.3; at 4: +17.2 / +3.3.
- **Halves evened out (Dec 11, the user's Hard playtests: 44–1 and 45–0 at the half, then lost the second half):** the body grows 2 heads a turn before halftime and 1 after (`hydraGrow` 2, `hydraGrowHalf` 1), so the Tail is the second-half threat; New and Regrown heads are smaller (`hydraRegrowHp` 0.4). Only a fire or Piercing hit's **main target** is seared at once: a head that dies to a spread or split hit leaves a stump (`hydraSplashSears` 0; fire still sears any stump it touches), so one Fireball no longer clears the board. The Lizardfolk tear **one stump for every 4 standing** (`hydraLizardTear` 4), and a torn stump seared again scores 0 (`hydraTornPoints`). Tuned to the skilled-player bot (the user plays like it): **+18.4 / +10.0** (`report.ts`, 4 seeds); halves (`hydra-stats.ts`, now printed) Normal 46–23 then 33–35, Hard 44–25 then 28–44. The smart bot falls to −6.6 / −10.0: it doesn't play the order of things well, so it's no longer the Fen's reference.
- **The Heart never strikes;** its hit in the content is the dragon's, for the shared checks.

Results (Dec 11, with the Lizardfolk count): smart bot **+11.6 ±2.4 / +5.5 ±2.6**, close 22%, Hard lost 29%; cold Wizard −7.9 / −11.9; player bot +36.5 / +35.5. Before the count: smart bot +14.9 ±3.5 / +2.6 ±2.4, close 32%, Hard lost 29%. Plans (Normal / Hard): Cut and burn +13.1 / +2.8, Pierce the Heart +14.4 / +4.9, Let them grow +15.6 / +4.0. Cold Wizard −4.0 / −15.3 (the Stones −9.4 / −12.1, the Raid −15.0 / −21.2); cold star +7.6 / −6.9. The player bot +40.2 / +31.8, a bigger edge over the smart bot than elsewhere: a skilled builder sears nearly everything. A book with no fire and no Pierce (Critical Taunt, Shut It Down, Marked Man, Spread the Floor) lost by about 50: heads regrow two for one and the Hydra fills up. The scouting report warns when the heroes can't sear; whether that night should be gentler is open.

Shared code: `Gaze` as a `hex` name, `sweep` and `tear` as Disabled reasons, Horde calls naming an encounter's own setup (the Lair's chain now says "Scorch +3", matching its setup line), the Fen's terms (venom, stump, sear, scales, Tail Sweep). TUNING_VERSION 38. The reference run is re-recorded: the new encounter's games, the tuning fingerprints and the Lair's Scorch wording; every other game plays exactly as before, and the Practice walkthrough too.

# The Hydra's Fen: cut, then burn

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** The user asked for it as **a more advanced encounter**: it asks the player to plan two steps ahead (a cut now, a sear before the next enemy turn) and to build a playbook around one buff. All numbers are placeholders for the simulator to tune.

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

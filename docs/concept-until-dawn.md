# Until Dawn: the Vampire's Keep

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** Its twist is that **the clock runs the party's way**: dawn comes at the final buzzer, and the night gets worse until it does. All numbers are placeholders for the simulator to tune.

## The story

The party is trapped overnight in the Count's keep, on the night of his masquerade ball. They have to survive until dawn, and end him if they can. His bites turn heroes into thralls, his bats feed all night, and he can't truly die while one of his coffins is intact. Everything serves that picture:

- **The masquerade:** in the first half the Count is hidden among three masked nobles.
- **Bites** fill a hero's **thrall** pips. Full, the hero is **charmed** and plays for the horde for a possession.
- **Bats** feed every turn (the clock).
- **Coffins:** while one stands, a beaten Count turns to mist and returns.
- **Midnight** (halftime) unmasks him. **Dawn** (the last possessions) burns everything left.

Its roots are Dracula, Castlevania and Ravenloft.

## Thralls and charm

- **Each hero has three thrall pips** (shown on the hero bar).
- **A landed bite** (a horde called play's strike with the Bite step) fills one pip on the hero it hits. Defense stops the bite, so stops keep heroes free.
- **Three pips: charmed.** The hero is charmed for the next possession: they can't be in a play, and on defense they count **against** the stop chance (−12% × their tier instead of +). The hero bar and the stop badge say so. Then the pips clear.
- **Holy clears a pip:** Smite, and any holy damage in a play, clears one pip from the most-bitten hero (the Crypt's holy damage has a second home). Empower's heal clears one too.

## The masquerade (first half)

- **Three masked nobles** stand on the floor (Champion cards, same HP, no tell). **One is the Count.** The other two are vampire spawn.
- **The first real hit on the Count unmasks him** (as the Lair's Mimic is revealed). Unmasked, he leads the horde's plays and can be fought.
- Unmasked or not, the Count is unmasked at midnight.

## The bats (the clock)

- **Bats** (the minions, 6 HP, worth 1) swarm in each quarter. **Each enemy turn, each bat standing bites the hero with the least HP for 1 and scores 1** (can't be stopped; Armor doesn't count). Area damage clears them.
- **The blood moon:** from halftime, each bat scores 2.

## The coffins

- **Three coffins** in the crypt below (Break targets, 15 HP, worth 2 each).
- **While any coffin stands,** a Count taken down turns to **mist** and re-forms at the start of the next possession at half HP (no takedown points; the mist is shown on his card).
- **All three coffins gone:** his next takedown is final (worth 8, the boss).

## Midnight and dawn

- **Midnight (halftime):** the Count unmasks if he hasn't, sprouts wings, and the blood moon rises (bats score 2). The **Werewolf** (his hound) is let loose.
- **Dawn (P11 and P12):** the sky lightens. Every vampire is **Exposed** (+3 from every hit) and the bats flee. At the final buzzer the sun rises: anything left standing burns, scoring nothing for either side.
- So the night ends on the party's terms: the last two possessions are the party's best, and surviving is a plan.

## The cast (box-score roles)

| Role (box score) | The Keep | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Bats** | Feed every turn (the clock) |
| Top scorer | **Vampire Bride** | Leads the horde's called plays: **Bite** on the hero with the most pips (to finish a charm) |
| Second scorer | **Vampire Spawn** (two of the masked nobles) | Strikers in the called plays |
| Assists leader | **The Thrall Butler** | The setup step: **Invitation** Exposes the target |
| Steals leader | **The Mistwalker** (Quick) | **Drain** (a fuse): next turn it takes a touch from a charmed or bitten hero, unless it's hit first |
| Leading rebounder | **The Werewolf** (midnight) | Taunt; **Howl:** every hero −1 Armor while it stands |
| Best opposing performance | **The Count** | The boss: hidden, then unmasked; mist while coffins stand |

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | Bats feeding (1, then 2 each) | Clear bats with area damage |
| **Telegraphed** | The Mistwalker's Drain; the Count's mist re-forming | Hit the Mistwalker; break the coffins |
| **Called plays** | Bites (pips), strikes; a charmed hero weakens defense | **Defense**; holy clears pips |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Stake the Count** (`stake`) | Coffins, then the Count | The boss takedown, his plays gone | Coffins are possessions not spent on bats |
| **Survive until dawn** (`dawn`) | Bats and the Bride; clear pips; big finish on the Exposed vampires at dawn | Few horde points; a strong last two possessions | Thin scoring in the middle; the Count's plays all game |
| **Feed on the feeders** (`fangs`) | A takedown race: spawn, Bride, Mistwalker, bats | Takedown points | Charmed heroes when bites land |

## Lessons carried over

- **Every cancellation needs a visible reason.** A charmed hero, the mist, the Drain: each on a card and in Horde calls.
- **More difficulty must leave an average night recoverable.** Charm takes a hero out for one possession, not longer.
- **The bots need pips in `project()`:** a hero at two pips is one bite from charm.

## Tuning knobs (new, placeholders)

`thrallPips` (3), `charmPenalty` (−0.12 × tier), `batHp` (6), `batBite` (1), `batPoints` (1), `bloodMoon` (2), `coffins` (3), `coffinHp` (15), `coffinPoints` (2), `mistHp` (0.5), `dawnPossessions` (2), `howlArmor` (1), `drainTouches` (1).

## Open questions

1. **The coffins and the Crypt's phylactery** are the same idea (an object that keeps the boss coming back). Keep both, or give the coffins a twist (one is a decoy)?
2. Is the hidden Count fun, or just a coin flip? A tell (one noble's card casts no reflection) would make it a puzzle.
3. Should dawn give a bonus for heroes still standing (the survivors' bonus)? It would make Survive until dawn pay more clearly.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (an Until Dawn section), term pop-ups (Thrall, Charmed, Bite, the masquerade, Mist, Coffins, Midnight, Dawn, the blood moon), the scouting report, the Encounter screen card, the Powers List doc.

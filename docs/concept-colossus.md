# The Colossus: take it apart

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** The user's direction: **target different areas of the Colossus, and tie each area to a way it scores**, so breaking a part cuts that part's scoring for good. All numbers are placeholders for the simulator to tune.

## The story

An ancient stone-and-bronze war construct has woken in the hills and is marching on the city. Cultist binders ride it and mend it as it walks. It's far too big to fight head-on; the party takes it apart piece by piece. Everything serves that picture:

- **The Colossus is the boss, in parts.** Each part is its own target, and each part is one of the ways it scores.
- **The legs** walk it toward the city: the clock.
- **The arms** strike the heroes and grab them.
- **The head** aims it and calls its plays.
- **The core** is its heart. Break it and the Colossus falls.
- **Binders** (the minions) mend damaged parts.

Its roots are Shadow of the Colossus, MMO raid bosses with breakable parts, and Zelda's glowing weak points. The legacy app's Giant's Hall had a Topple; it returns here.

## Each part is a way it scores

The organizing rule: **every part on the board is a scoring source, and breaking it removes that source.** The parts are the box score's stars: the opposing team's best players power its limbs.

| Part | Role (box score) | How it scores | Broken |
| --- | --- | --- | --- |
| **Left leg, right leg** | Leading rebounder (each leg 1× its HP, Armor 2) | **Stride:** every enemy turn it walks, trampling farms on the way to the city: 3 a stride, can't be stopped | One leg: a stride every other turn. Both: it **topples** (below) |
| **Hammer arm** | Top scorer | Leads the horde's called plays: **Hammer Blow**, the big hit on a hero | That play is gone; the called plays shrink to the Grasp and the core's |
| **Grasping arm** | Steals leader | **Grasp** (a fuse): seizes the hero who finished the last play; held, they sit out and are crushed each turn (scores like a hit) until the arm takes 12 in one possession or breaks | No more grabs, and a held hero drops free |
| **Head** | Assists leader | **The Eye:** the setup step of every called play. It Marks the target (Exposed, +3), and the horde's strikes ignore Taunt while it sees | Blind: the strikes lose the Mark and go to a random hero; Taunt works again |
| **Core** | Best opposing performance | Armored (4) and shielded by its bronze plate | The Colossus falls (below) |

- A hit on any part scores a bucket (2), as on a Champion. Breaking a limb or the head scores 4, like a Champion takedown.
- A broken part stays broken (but see the Artificer).
- The board draws the Colossus as one figure with five tappable parts, each with its HP bar and a one-line "what it does" (the "obscure rules get cut" rule: the player must see which part does what).

## The minions: binders

- Cultist binders (9 HP, worth 1) climb the Colossus each quarter.
- **Each binder standing mends a damaged part by 2 at the end of every enemy turn** (the most damaged unbroken part; broken parts can't be mended). So a part has to be broken across one or two possessions, not chipped over five. It's the Crypt's reknit, made visible.
- Area damage has a clear job: clear the binders, and the damage on the parts sticks.

## The Artificer

- The second scorer's role: a Champion on the floor from Q2 (Quick), the binders' master and the second striker in the called plays.
- **Rebuild** (a fuse): once a quarter, the turn after a part breaks, the Artificer starts rebuilding it; it returns next turn at half HP unless the Artificer takes damage first. Horde calls shows it ("Rebuilding the Hammer arm: hit the Artificer").

## The topple

- **Both legs broken:** the Colossus crashes to its knees. **The stride stops for good**, and it's **staggered for two possessions**: every part is Exposed (+3 from every hit) and the core's bronze plate is open (Armor 0).
- **After the stagger** it doesn't stand again. It **drags itself** toward the city on its arms: a stride every other turn while either arm stands. Breaking the arms after the legs stops it completely. (The linchpin lesson: taking out the clock must not end the horde's offense, so the arms take it over.)

## The core

- **The core** (the boss): 2× the boss's HP, Armor 4 behind its bronze plate. Pierce ignores the plate, as it ignores any Armor. The topple opens it.
- **Breaking the core** brings the Colossus down: every part still standing is destroyed with it (no points for them), and the party scores the core's takedown (8) plus the clear bonus for each possession left, as for destroying the horde. It doesn't end the game on its own: the binders and the Artificer can still be standing, and the score decides. (Unlike the dragon: a Colossus felled at P11 shouldn't steal a game the party was losing badly.)

## Halftime: at the walls

- The Colossus **reaches the city walls.** From Q3 a stride scores 5 instead of 3 (`wallStride`): it's smashing the walls now, not farms. A Colossus with both legs gone at halftime never gets there.
- **The core ignites:** while the core stands, **Furnace Vent** hits every hero every other turn for half the Hammer's hit (Armor counts, can't be stopped).
- A new wave of binders arrives.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | The stride (the legs, or the arms after the topple); from Q3 the Furnace Vent | Break the legs, then the arms; break the core |
| **Telegraphed** (fully preventable) | The Grasp; the Artificer's Rebuild; the binders' mending | **Offense:** break the grip, hit the Artificer, clear the binders |
| **Called plays** | The Hammer Blow (with the Eye's Mark), the Artificer's strike, the crushing grip | **Defense** (as everywhere), and breaking the parts that run them |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Cut the legs** (`topple`) | Both legs, then the core while it's staggered | The clock stopped early, a two-possession burst on an open core | The legs are armored; the arms hit hard the whole time |
| **Disarm it** (`disarm`) | The arms and the head | Heroes kept safe: no Hammer, no Grasp, no Mark | The stride keeps scoring, and from Q3 it's 5 a stride |
| **Pierce the core** (`core`) | The core, through the plate with Pierce (Read, Frost, Aimed Shot, Smite) | Buckets every possession and the big takedown | A race: every part is still scoring |

## Lessons carried over

- **Every cancellation needs a visible reason.** A grabbed hero, a rebuilt arm, a part that healed: each shows in Horde calls or the board before and after it happens.
- **Don't nerf the star.** A Fireball night is good here: it clears binders and hits three parts at once.
- **Don't fix difficulty with enemy HP.** The stride, the wall stride, the binders' mending and the Grasp are the levers. The core is the boss exception (it should take a few plays).
- **The bots need to see each part's next turn.** `project()` must count the stride, a pending Grasp and a pending Rebuild, so the bots learn which part to break first.

## Simulator and bots

- Bot paths for the three plans. A new report: the possession each part broke, toppled or not, and the horde's points by part (stride, Hammer, Grasp, Vent).
- Targets as usual: the smart bot near +16 on Normal and +6 on Hard, 20–45% close games, every plan viable.
- The question to answer: is any part always first? If the legs always go first, the stride is too expensive; if the legs never go first, the topple isn't worth it.

## Tuning knobs (new, placeholders)

`strideBase` (3), `wallStride` (5), `limbHp` (1), `legArmor` (2), `limbPoints` (4), `coreHp` (2), `coreArmor` (4), `staggerTurns` (2), `dragEvery` (2), `graspBreak` (12), `bindMend` (2), `rebuildHp` (0.5), `rebuildPerQ` (1), `ventMult` (0.5), `ventEvery` (2).

## Open questions

1. **The Grasp vs the Lair's Gorger** are close cousins (a hero taken out until enough damage frees them). An alternative for the Grasping arm: **Boulder Hurl**, a fuse that splashes the backline next turn unless the arm takes 8 first. Pick one; the Grasp fits "steals" better.
2. Should the Colossus be **out of reach anywhere** (the head too high to hit until a leg breaks)? It would make the topple more important, and add one more rule.
3. Does the core falling end the game (the dragon's rule) or only score the clear bonus? This doc picks the clear bonus.
4. Could each part's HP come straight from the opposing star's real line (points, rebounds, assists, steals), so a 40-point night builds a monstrous Hammer arm? It's the most box-score-native idea in the doc; check it doesn't make some weeks unwinnable.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Colossus section), term pop-ups (Parts, Stride, Topple, Stagger, Grasp, Binders, Rebuild, Furnace Vent), the scouting report (How they score: the stride and the Hammer; How you stop it: break the part; Watch for: the Grasp and the Artificer), the Encounter screen card, the Powers List doc.

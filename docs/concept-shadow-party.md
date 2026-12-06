# The Shadow Party: guarded by yourselves

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** It's the most basketball-native idea on the list: **man-to-man defense**, with each hero guarded by their own shadow. All numbers are placeholders for the simulator to tune.

## The story

The Mirror Queen's palace holds a looking-glass that steals reflections. When the party walks in, their shadows step out of the glass, one for each hero, and every shadow guards the hero it came from. Everything serves that picture:

- **Each hero has a shadow** that guards them: their shots are contested while it stands.
- **The shadows are the opposing team's starters.** Each one is powered by the opposing player at that hero's position in the box score.
- **The Mirror** re-forms fallen shadows until it's shattered.
- **At halftime the Mirror Queen** steps out of the glass and plays the party's own plays back at them.

Its roots are Dark Link, mirror matches in Final Fantasy, and every "fight your evil twin" story.

## The basketball tie: man-to-man

- **Contested and open looks.** While a hero's shadow stands, that hero is **guarded**: a finisher of theirs scores **1 instead of 2** for damaging a Champion (a contested shot). Takedown points are unchanged. With the shadow down, the hero is **open** and scores the full 2. This is the "open look" idea from the original concept doc, made literal.
- **Matchups.** The shadows are built from the opposing team's box score, one role per class:

| Hero | Guarded by the shadow of | What the shadow does |
| --- | --- | --- |
| Warrior | The leading rebounder | **Box Out:** most HP, Armor 1; never joins the called plays |
| Cleric | The assists leader | **Dark Mending:** the setup step of the called plays; heals the most hurt shadow 6 |
| Rogue | The steals leader (Quick) | **Pick Pocket:** strikes the hero who finished the last play |
| Wizard | The top scorer | Leads the horde's called plays: **Shadow Bolt** |
| Ranger | The second scorer | The second striker |

- **Switching.** Any hero can attack any shadow. Taking down another hero's shadow is a switch: it frees that hero, not the attacker. The builder shows who a takedown frees ("Frees the Wizard: open looks").
- **Hunting a mismatch.** A cold opposing top scorer makes a weak Wizard-shadow. The scouting report names the weakest matchup.

## The Mirror (the clock)

- **Doubt** (can't be stopped): at the end of every enemy turn, **each shadow standing scores 1** for the horde. Five shadows, 5 a turn; the board shows the pace.
- **The Mirror re-forms a fallen shadow** every 3 enemy turns (the most recently fallen first, at half HP), announced a turn ahead in Horde calls ("The Wizard's shadow re-forms next turn").
- **The Mirror** is a Break target (40 HP, worth 4). **Mirror shards** (the minions, 9 HP, worth 1) surround it: while 3 or more stand, the Mirror can't be hit (the Necromancer's ward). Shards arrive each quarter.
- **Shattering the Mirror** stops the re-forming for good. Every shadow already down stays down.

## Halftime: the Mirror Queen

- **The Mirror Queen** (the boss, best opposing performance) steps out of the glass. If the Mirror was shattered, she steps out of the shards, weaker (−25% HP), and angry.
- **Reflection:** her called play is **the party's last play, reflected**: the same enablers' buffs, aimed back at the finisher who ran it. A Crit Aimed Shot comes back as a Crit strike on the Ranger. It's a called play, so defense can stop it, and Horde calls shows it in full. The player chooses what to show her.
- **Doubt doubles** in the second half: 2 for each shadow standing.
- Taking her down ends the reflections and stops Doubt; the shadows still standing keep fighting (and keep contesting) until they fall. The game goes on to the buzzer.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | Doubt, 1 (then 2) per shadow standing | Take shadows down; shatter the Mirror so they stay down |
| **Telegraphed** (fully preventable) | A shadow re-forming | Shatter the Mirror first, or take the shadow down again |
| **Called plays** | The Wizard-shadow's plays; the Queen's Reflection | **Defense** |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Shatter the Mirror** (`mirror`) | Shards, then the Mirror, then shadows one by one | Shadows stay down; the second half is open looks | Doubt runs at 5 a turn while you break the ward |
| **Free your star** (`star`) | Your best hero's shadow, then feed that hero | Full buckets from your best hero every possession | The other four are contested; the shadow re-forms |
| **Switch everything** (`switch`) | The weakest shadows first (the mismatches), as a takedown race | Quick takedowns, Doubt cut fast | Re-forming shadows; no shattered Mirror |

## Lessons carried over

- **Every cancellation needs a visible reason.** A contested shot shows "Guarded by the shadow: 1 point" in the builder before the play runs.
- **More difficulty must leave an average night recoverable.** The shadows mirror the opposing team, not the hero, so a hero's hot night isn't punished by a stronger twin (rejected: shadows that copy the hero's tier).
- **Don't nerf the star.** Freeing the best hero is meant to be a good plan.

## Tuning knobs (new, placeholders)

`contestedPoints` (1), `doubtPer` (1), `doubtHalf2` (2), `reformEvery` (3), `reformHp` (0.5), `mirrorHp` (40), `mirrorPoints` (4), `shardWard` (3), `queenHp`, `queenShattered` (0.75), `reflectMult` (1).

## Open questions

1. Should a guarded hero also be a weaker enabler, or only a contested finisher? Only the finisher keeps it simple.
2. The Reflection may be too clever: if playtests find it confusing, the Queen leads ordinary plays and the reflection is cut.
3. A hero who sits out (no game this week): does their shadow still come out? (Probably not: no matchup, no shadow.)

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Shadow Party section), term pop-ups (Guarded, Open, Shadow, Doubt, Re-form, the Mirror, Reflection), the scouting report (the matchup table, the weakest shadow), the Encounter screen card, the Powers List doc.

# The Goblin Siege: reworking the Goblin Horde

A design for rebuilding the Goblin Horde encounter (`prototypes/play-calling/`) almost from scratch, the way the Crypt was rebuilt around the Necromancer's transformation. Agreed with the user on Nov 30, 2026, and **built the same day** (see "As built" at the end, which wins where it differs from the design above it). The encounter keeps its `goblin-horde` id and its "Goblin Horde" name on screen.

## The story

A goblin army storms a walled town. It takes a great many goblins to do it, and only a strong Chieftain holds them together. Everything in the encounter serves that picture:

- The goblins attack **the gate** in several ways at once: the ram, sappers with explosives, a Shaman's lightning.
- The **Chieftain** is the linchpin. He's on the floor from tip-off, guarded by a **Troll**, not by a crowd of goblins.
- If the gate falls, the goblins pour into the town and **pillage**.
- If the Chieftain falls, the army **routs**, and the Troll, with no master left to guard, **goes berserk**.

## What we learned from the Crypt

- **Two sources of horde points every possession:** one that's hard to stop, and one that the player's actions can cut down. In the Crypt the hard one is the ritual in the first half and the Lich's Death Bolt or the Wraith's Wail in the second. The other is the called play, plus the loose dead.
- **Taking out the linchpin must not end the horde's offense.** When breaking the ritual took away nearly all the horde's scoring, a playtest coasted 59–25 until the Wail was added. Here, the berserk Troll is the Wail.
- **Every cancellation needs a visible reason** ("obscure rules get cut").
- **The bots need to see the threat coming,** or their margins understate the encounter.

## The three kinds of horde scoring

| Kind | Sources | The player's answer |
| --- | --- | --- |
| **The clock** (hard to stop) | The ram on the gate; after a breach, pillaging | Only slowed: clearing crew trims the ram, clearing goblins trims the pillage |
| **Fuses** (telegraphed, fully preventable) | Sapper charges, the Shaman's lightning | **Offense:** kill or interrupt before the fuse runs out |
| **Called plays and the toll** | Hits on heroes and takedowns; the Troll's toll | **Defense** (heroes off the ball) stops called plays. The toll can't be stopped, only avoided or paid |

The organizing rule: **defense stops the horde's attacks, and offense stops the siege.** The siege (the ram, the fuses, the pillage) ignores the stop roll. Every finisher's target is either points now or points saved on the next horde turn, so the chaos pulls the player's attention in several directions without a new system to learn.

## The gate

- **One defense, the gate.** There are no other walls or targets on the defenses.
- Every siege source damages it, and the horde scores **1 point per 2 gate damage** (`ramPer`, as now), with **+10 when it falls**.
- The gate shows its HP, and the Horde calls panel lists each source that will hit it next turn.
- Unopposed, the gate should fall around halftime, as today (`gateHp` 70 to start).

### The breach: the pillage becomes the clock

Once the gate falls, the goblins are in the town:
- The ram, the sappers and the Shaman's lightning stop mattering.
- At the end of every enemy turn, each goblin on the field scores 1 for pillaging (not goblins summoned that turn), as today.
- Pillage replaces the ram as the hard-to-stop source, and every goblin left standing matters. That pushes the party to clear the board, like the Crypt's loose dead.
- Open: a cap on pillage a turn (like `deadLoose`) if a big wave makes it run away.

The breach is the encounter's second-half turn, timed by how well the gate is held, the way halftime decides the Lich in the Crypt.

## The siege engines

### The ram (the clock)

It works as it does now:
- Goblins push it, each of the first four adding a quarter of its hit (extras +1, up to `ramCap`).
- The opposing teams' FG% sets its damage (`ramDamageFromFg`).
- Clearing crew slows it. Goblins keep arriving, so it's rarely stopped.
- Waves still arrive in Q2 and Q3, and arriving goblins fill the ram first.

### Goblin Sappers (fuses, from the steals leader)

Sappers are sneaky specialists. Their slot is the Cutthroat's old one, and the steals leader's numbers set their charge.

- **HP:** between a goblin and a Champion (to tune: about 2× a goblin).
- **Plant:** on the enemy turn after it arrives, the sapper plants a charge at the gate.
- **The charge:** a small object on the field (shown as "💣 1"). **Any damaging hit defuses it.** On the next enemy turn it blows: gate damage (to tune: about 12, so about +6).
- **The loop:** a sapper that planted goes back for another and plants again two enemy turns later. Killing the sapper ends the threat. Defusing a charge only buys time.
- **How many:** about one per wave (Q1, Q2, Q3), so at most one or two charges are live at once.
- **The two answers:**
  - Kill the sapper while it carries the charge (it takes more than a stray hit).
  - Or defuse the charge on the possession before it blows (cheap, but the sapper comes back).

### The Goblin Shaman (a fuse, from the assists leader)

- **Lightning Bolt at the gate:** the Shaman charges it over two enemy turns ("⚡ 2", then "⚡ 1"), then strikes the gate (to tune: about 10 damage, so +5) and starts charging again.
- **Concentration:** any damage to the Shaman resets the charge to the start. The Horde calls row and the Shaman's card say so.
- The assists leader's numbers set the bolt's damage.
- Killing the Shaman ends the bolts for good, and it's worth a Champion's takedown.
- The Shaman no longer raises the Barrier or calls the pack (see "What goes").

### Keeping the fuses readable

- **One visual grammar for every fuse:** a countdown on the card (💣 for a charge, ⚡ for the bolt), and a row in Horde calls with its points: "💣 Charge blows: +6 next turn."
- **One rule each for stopping them:** any hit defuses a charge, and any damage interrupts the Shaman.
- **At most two or three live fuses** at once.
- The builder preview shows when the play being built defuses or interrupts one, the way it shows a ward opening in the Crypt.

## The Chieftain and the Troll

### The Chieftain (the linchpin, from the best opposing performance)

- **On the floor from tip-off** (he arrives in Q3 today).
- **Rally:** he holds the army together. Every other enemy turn, two goblins join the ram (today's Call the Pack, now his).
- **Command:** he can still pass the horde's called plays a buff (+3), as now.
- He doesn't fight in the horde's plays. The Troll does his fighting for him.
- No Block. No goblins guard him: the Troll does.
- Worth a boss takedown (to tune: about 8), plus the rout.

### The Troll (the guard, from the leading rebounder)

The Troll replaces the Ogre. It guards the Chieftain and **doesn't attack in the horde's turn.**

- **The toll:** every finisher that damages the Chieftain is hit back by the Troll once that possession, as a horde hit on a hero: modest damage, it scores like any hit (2, or 3 on Hard), and it can take a hero down.
  - **Every finisher pays,** ranged or not.
  - **Enablers don't pay, for now.** Making enablers that touch the Chieftain pay too is kept as a tuning option (`tollEnablers`) if the encounter is too easy.
  - The toll can't be stopped by defense. It's predictable, and the builder preview shows it: "🧌 Troll hits the Rogue: −9, +2 horde."
  - A Disable or Slow on the Troll, or a Taunt that pulls its attention, could stop the toll for that possession. To decide in the build, and only with a visible reason.
- **It taxes the strongest combo without nerfing it:** Critical Taunt's Backstab on the Chieftain costs the Rogue a Troll hit.

### The Troll is targetable, like the phylactery

The Troll can be attacked directly, the way the Crypt's phylactery can.
- **The reward:** with the Troll down, the Chieftain has no guard (no toll), and there's no berserk Troll when he falls.
- **The downside:** it's big (to tune: about 2× a Champion's HP), and every possession spent on it is a possession not spent defusing charges, interrupting the Shaman or clearing crew, so the gate takes the full siege.
- **Does it hit back when it's attacked itself?** The default is yes: the toll is "the Troll hits every finisher who damages the Chieftain or the Troll". Dropping that is a tuning lever if the Troll path is too costly.
- **Regeneration** (heals each enemy turn unless burned) is a tuning option if chipping the Troll turns out to be too cheap. It's off to start, since it's one more rule.
- Taking the Troll first, then the Chieftain, is this encounter's "shooting the moon," like the phylactery then the Necromancer in the Crypt: no berserk Troll, at a heavy cost to the gate.

### The rout: when the Chieftain falls

The army loses the one who held it together:
- The ram is abandoned, so the clock stops (if the gate still stands).
- Sappers and the Shaman flee, along with their live fuses. Live charges are defused.
- **No more waves arrive.**
- Goblins already on the field stay. If the gate has fallen, they keep pillaging, so clearing them still matters.
- The Champions (the Hexer and the Sharpshooter) keep running the horde's called plays.

### The berserk Troll (the Wraith's role)

If the Troll is standing when the Chieftain falls, it goes berserk:
- **Rampage:** every enemy turn it hits a hero, can't be stopped and ignores Armor. This is the hard-to-stop source after the rout, like the Wail.
- **Its target:** the hero who took down the Chieftain (vengeance), then whoever hits it. That's readable and different from the Crypt's "lowest-HP hero" (an open problem there).
- It's worth a takedown, and it ends the horde's last hard-to-stop source.

## The cast and the box scores

| Role (box score) | Today | The siege |
| --- | --- | --- |
| Minions (opposing points) | Goblins | Goblins: push the ram, pillage after a breach |
| Assists leader | Shaman (War Drum, Barrier, Call the Pack) | Shaman: Lightning Bolt at the gate, interrupted by damage |
| Top scorer | Hexer | Hexer: Hex sets up the called play, as now |
| Second scorer | Sharpshooter | Sharpshooter: the called play's main hitter |
| Steals leader | Cutthroat | Sapper: charges at the gate |
| Leading rebounder | Ogre (Goblin Toss, Taunt) | Troll: the toll, targetable, berserk after the rout |
| Best opposing performance | Chieftain (Q3, Block, Command) | Chieftain: from tip-off, Rally, Command, the linchpin |
| Opposing FG% | The ram's damage | The same |

The horde's called plays shrink to the Hexer and Sharpshooter's attacks, with the Chieftain's Command as an optional pass. "Hunt the Disruptor" might stay, aimed at whoever defused or interrupted the most last possession.

## What goes

- **The Barrier:** a second "can't be touched" rule would compete with the Troll's toll, and it was why one play dominated.
- **The Chieftain's Block.**
- **The Ogre and Goblin Toss** (the Troll replaces it).
- **The Shaman bounty:** interrupting the Shaman is now the reason to hit it.
- **The loot wagon.**
- **War Drum.**

## The strategies it should support

Each needs a bot path (`BotPath`) and a book from the search, as in the Crypt:

1. **Hold the gate:** defuse charges, interrupt the Shaman, clear crew. Keep the breach away, and take the Chieftain late.
2. **Behead the horde:** pay the toll early and take the Chieftain for the rout, then handle the berserk Troll.
3. **Take the Troll first** (shooting the moon): no toll and no berserker, while the gate takes the full siege.
4. **Street fight:** let the gate fall, race for takedowns and clear the pillagers.

## Rough point budget (placeholders)

About 12 possessions. A horde total near today's (about 50–60 against the smart bot):

| Source | If ignored | Answered well |
| --- | --- | --- |
| The ram | 2–3 a turn, about 25–30 before a breach | about 15–20 |
| Sapper charges | about 6 a blast, three sappers ≈ 18 | 0–6 |
| Shaman lightning | about 5 a strike, 3–4 strikes | 0–5 |
| The gate falling | +10 | 0 |
| Pillage (after a breach) | 3–6 a turn | 1–2 a turn |
| Troll toll | about 2 a finisher on the Chieftain (or the Troll) | depends on the path |
| Berserk Troll | about 3 a turn after the rout | 0 if the Troll falls first |
| Called plays | as now | as now (stops) |

## Simulator and bots

- **Fuse lookahead:** a fuse resolves next turn, so `project()` can value "defuse a charge worth 6" or "reset a bolt worth 5" with one step of lookahead. Without that the bots will ignore the fuses.
- **The toll in the bots' math:** a finisher on the Chieftain or the Troll subtracts the toll's points and takedown risk.
- **Bot paths** for the four strategies above.
- **Targets:** the same as every encounter: +12 on Normal and +2 on Hard for the smart bot, 20–45% close games, every plan viable, and a check of the sample week and the cold-Wizard off night.

## Tuning knobs (new, to add to `DEFAULT_TUNING`)

- Sapper HP, the charge's damage, the replant delay (`sapperHp`, `chargeDamage`, `sapperReplant`)
- The bolt's charge time and damage (`boltCharge`, `boltGate`)
- Troll HP, the toll's damage and points, whether hits on the Troll pay (`trollHp`, `tollMult`, `tollOnTroll`), and `tollEnablers`
- The rampage's damage (`rampageMult`)
- Rally's goblins and period
- The pillage cap
- The existing `gateHp`, `ramPer`, `ramCap`, `goblinHp`, `pushPoints`

## Teaching material to update when it's built

- The title screen's encounter blurb
- The Guide
- Terms (fuse, charge, the toll, the rout, berserk)
- Horde calls rows (charge, bolt, toll, rampage, Rally)
- The scoring explainer
- The scouting report
- The Powers List doc
- The tracker's plans

## Open for the build

- Whether a Disable, Slow or Taunt on the Troll stops the toll.
- Whether the Troll hits back when it's attacked itself (default yes).
- Whether enablers pay the toll (default no; `tollEnablers`).
- The pillage cap.
- What happens to the gate's HP and the clock if the Chieftain falls after a breach (the plan above: the pillage continues).
- The encounter's name on screen ("Goblin Siege"?), keeping the `goblin-horde` id so saves and links don't break.

## As built (Nov 30, 2026)

Built as designed, with these changes found while tuning (smart bot, 32 built rosters):

- **The Chieftain alternates:** he Rallies on one enemy turn and Commands the horde's play (+3) on the next. Command no longer boosts the ram. With both every turn from tip-off, the horde's hits took a hero down almost every possession (the default book went +0.5 / −20.9).
- **Rally brings 1 goblin** (`rallyGoblins`), not 2. With 2 from tip-off, about 12 extra goblins piled up and books without Fireball fell far behind.
- **Pillage is capped at 4 a turn** (`pillageCap`). Without the cap a late breach ran away (+20 a turn on the sample week).
- **A charge has 6 HP** (`chargeHp`): a real hit defuses it, a splash (Spacing's 2 to all) doesn't. At 1 HP every Spacing defused every charge for free and the fuses scored nothing.
- **Sappers have 20 HP** (`sapperHp`). It's a cliff: at 16 a Backstab one-shots them and the fuses vanish (+21.9 / +11.3).
- **Charges deal 12 and the Lightning Bolt 10** to the gate (× the caster's tier; `chargeGate`, `boltGate`). At 10 and 8 the suggested book was +17.9 / +7.7; at 14 and 12, +12.3 / +3.2. The fuses score about 5 a game.
- **The Shaman's bolt** strikes every other enemy turn. Damage only breaks it on the turn it's about to strike (⚡ 1), since resetting a 2-turn countdown that's already at 2 changes nothing.
- **The Troll has 1.5× its Champion's HP** (`trollHp`) and the berserk **Rampage is ¾ of its hit** (`rampageMult`, like the Crypt's Wail). At full strength the Rampage took a hero down nearly every turn.
- **The toll:** a Disabled Troll takes no toll; a Taunted one hits the Warrior instead (the horde's usual Taunt rule). A Quick hero dodges it (and the Rampage), as with every horde hit. Enablers don't pay (`tollEnablers` 0); finishers on the Troll do (`tollOnTroll` 1).
- **Extra Sappers** (Q2 and Q3) are copies of the steals leader's, with no player of their own.
- **Gone:** the Barrier, War Drum, Call the Pack, the Chieftain's Block, the Ogre's Taunt and Goblin Toss, the Shaman bounty and the loot wagon. The horde's plays are Hunt the Disruptor (a hero cleared 2+ of the siege: crew, a Sapper, a charge, the bolt), Cut Off the Healer, and Storm the Walls.
- **Bot paths** (`GoblinPath` in `content.ts`, `siegeValue` in the engine): `gate`, `behead`, `troll`, `street`. A fuse one turn ahead counts in full; a Sapper or the Shaman taken out counts its next few blasts; the rout counts the ram turns saved, less the Rampage to come.

**Results** (smart bot, 32 built rosters, Normal / Hard):

| Plan | Book | Margin | Close | Routed | Gate fell |
| --- | --- | --- | --- | --- | --- |
| Hold the Gate (suggested) | Critical Taunt, Spread the Floor, Twin Smite, Kick Out | +14.5 / +5.6 | 36% | 13% | 9% |
| Street Fight | Critical Taunt, Kick Out, Shut It Down, Twin Smite | +14.4 / +5.0 | 22% | 14% | 16% |
| Troll First | the suggested book | +2.3 / −8.7 | 28% | 45% | 19% |
| Behead the Horde | the suggested book | +1.4 / −8.9 | 36% | 75% | 3% |
| Your book | Critical Taunt, Kick Out, Twin Smite, Double Trouble | +25.7 / +19.3 | 22% | 59% | 11% |

Targets (since Nov 29): +16 / +6 for the suggested book. Where the horde's points come from (Hold the Gate, a game): the gate 25.0 (fuses 4.6 of it), hits 13.9 (the toll 3.9 of it), takedowns 7.4, pillage 0.8.

Sample week (smart bot, Hold the Gate): 62–57 on Normal, 61–55 on Hard. With a cold Wizard: 60–70 and 55–56.

**Still open:**
- Behead and Troll First are thin for the bots. The bots chip the Chieftain over several possessions and pay the toll each time; a player who takes him in two big hits (or makes the finisher Quick) should do much better. Watch it in playtests.
- Double Trouble books are far ahead (+19 on Hard): its Quick dodges both the toll and the Rampage.
- The name on screen ("Goblin Siege"?).

### After the first playtest (Nov 30)

The user won a Hard game 69–25 with the old default book. The horde's called plays scored nothing: four of four were stopped (34–52% each, every stop a Crit fast break), then the Hexer (P3) and the Sharpshooter (P6) were down and the horde had no one left to run a play. Its 25 points were the ram (13), the toll (6) and the Rampage (6). The berserk Troll died in two possessions to Provoke → Backstab (×2.5 on a Taunted target), and Spacing's splash broke the Shaman's spell. Three changes, at the user's request:

- **The Chieftain fights:** when no other Champion can strike, he does, +3 (`chiefStrikes`, `chiefBonus`). The Sharpshooter arrives in Q1 (`sharpQ`).
- **The berserk Troll can't be Taunted or Disabled** (`berserkImmune`).
- **A hit of 6 or more breaks the Shaman's spell** (`boltBreak`), the same number as a charge's HP; a splash won't.
- **To keep the target, the gate scores 1 per 3 damage** (`ramPer` 3, was 2). The Chieftain's strikes alone cost the suggested book 8.0 / 7.5 points; the Q1 Sharpshooter 2.4 / 0; the other two don't move the bots.

Smart bot, 32 built rosters, Normal / Hard, before → after:

| Plan | Before | After |
| --- | --- | --- |
| Hold the Gate (suggested) | +14.5 / +5.6 | +15.5 / +6.7 |
| Street Fight | +14.4 / +5.0 | +15.5 / −3.6 |
| Troll First | +2.3 / −8.7 | +12.3 / +4.8 |
| Behead the Horde | +1.4 / −8.9 | +5.7 / −3.5 |
| The user's book (Double Trouble) | +25.7 / +19.3 | +19.9 / +5.6 |
| The old default book (the playtest's) | +6.9 / −8.8 | +13.1 / −1.9 |

Turns with no play to call (Hard, second half): 45% → 2%. Hits on heroes 13.9 → 18.3 a game; the gate's points 25.0 → 15.8. Sample week (Hold the Gate): 62–56 and 62–44. Cold Wizard: 63–37 and 54–75.

### After the second playtest (Nov 30)

A Hard win 57–40, tied or within a few points through P7 (the horde led 40–39). The horde scored with every source: called plays 9 (the Chieftain stepped in once), the ram 8, the Lightning Bolt 5, and the berserk Troll's toll and Rampage 18 over three possessions after an early rout (P5). Its one flaw: once the Troll fell (P8), the goblins left on the field couldn't score (no ram, no breach), and P9–P11 were Fireballs into them until the horde was destroyed.

- **The rout sends the goblins running too** (`routGoblins`), unless the gate has fallen: inside the town they keep pillaging. After a rout before a breach, the berserk Troll (and any Champions still up) are all that's left, and beating them ends the game with the destroy-the-horde bonus.
- Smart bot, 32 built rosters, before → after: Hold the Gate +15.5 / +6.7 → +15.4 / +6.7; Troll First +12.3 / +4.8 → +11.8 / +4.8; Behead the Horde +5.7 / −3.5 → +4.3 / −8.8 (its bots had been farming the stranded goblins for takedowns).

### After the third and fourth playtests (Nov 30)

Two Hard wins, 56–37 and 59–42, both hunting the horde's strikers and then beheading: the Chieftain fell at P5 and P6, the berserk Troll one or two possessions later, and the horde was destroyed after P7 and P8 (+10 and +8). Halftime was 40–37 and 43–36. The horde scored from hits (9, 12), the toll (6, 9), the Rampage (10, 6), the gate (12, 15). Spacing's Quick dodged the toll four times (12 points).

- **Quick can't dodge the Troll** (`trollSure` 1): the toll and the Rampage are Sure. A Quick hero keeps Quick for the horde's next hit. `TUNING_VERSION` 23.
- Smart bot, 32 built rosters, Normal / Hard, before → after: Hold the Gate +15.4 / +6.7 → +14.8 / +4.4; Troll First +11.8 / +4.8 → +12.3 / +3.3; Street Fight unchanged (+15.7 / −3.6); Behead (suggested book) +4.3 / −8.8 → +3.1 / −12.9; the user's playtest book on the Behead path +24.5 / +13.2 → +19.3 / +5.6 (it routs before halftime in 88–97% of games and destroys the horde around P8–P9); the user's book (`gh-user`) +19.6 / +5.9 → +18.9 / +4.4.
- **Open:** the second half is empty after an early rout. Next: more pressure on the gate (see the handoff).

### The Wolf Riders (Dec 1)

The user wanted more difficulty and a second half that matters. Gate levers alone (gate 50 HP, 1 point per 2 gate damage, Rally 2, stronger fuses, a 4th Sapper) cost Hold the Gate, Street Fight and Troll First 4–9 points on Hard and Behead at most 2: once the Chieftain falls the ram is abandoned, so the gate stops mattering. The fix had to arrive at halftime and survive the rout, like the Crypt's Death Knight.

- **3 Wolf Riders** (`wolfRiders`) arrive in Q3 (`wolfQ`) on every path, 12 HP (`wolfHp`), Quick (`wolfQuick`), worth 2 (`wolfPoints`). The rout doesn't stop them coming or send them home, so the horde isn't destroyed before they fall.
- While the gate stands and the army holds, each torches the gate for 1 a turn (`wolfGate`, scored like the ram); after a breach or a rout each raids the town for 1 a turn (`wolfRaid`). Sanctuary holds them back. Defense can't stop them.
- The bots value a rider down as its next few turns of gate damage or raids (`siegeValue`). `TUNING_VERSION` 24.

Smart bot, 32 built rosters, Normal / Hard (Hard games destroyed early, at which possession):

| Plan | Before | Riders: 12 HP, gate 1 (default) | 9 HP, gate 1 | 9 HP, gate 2 | 12 HP, gate 3 |
| --- | --- | --- | --- | --- | --- |
| Hold the Gate | +14.8 / +4.4 (9%, P11.0) | +13.2 / +3.3 (0%) | +15.8 / +5.3 | +11.0 / +0.7 | +2.6 / −6.0 |
| User's book, Behead path | +19.3 / +5.6 (81%, P9.1) | +6.9 / −9.3 (47%, P10.7) | +7.7 / −8.2 | +7.5 / −8.3 | +6.5 / −9.8 |
| Street Fight | +15.7 / −3.6 | +11.4 / −8.6 | +11.9 / −7.0 | +7.4 / −13.1 | +6.4 / −15.3 |
| Troll First | +12.3 / +3.3 | +7.9 / −1.0 | +9.1 / +0.5 | +4.8 / −3.1 | −3.4 / −9.4 |
| `gh-user` (Double Trouble) | +18.9 / +4.4 | +10.0 / −3.4 | +10.7 / −2.4 | | |
| Behead (suggested book) | +3.1 / −12.9 | +1.6 / −15.6 | | | |

- With no gate torch at all (riders only raid), Hold the Gate gains (+18.1 / +9.1: more takedowns) and Behead still drops to −7.9: the raids and the lost early finish are what hit Behead; the torch is the dial for everyone else. Without Quick (9 HP, gate 2) Behead is −0.5 instead of −8.3: Quick is most of the riders' bite for books that don't splash first.
- Sample week (Hold the Gate): 62–54 and 62–44, unchanged on Hard. Cold Wizard: 65–55 and 59–78 (was 63–37 and 54–75).
- **Watch in playtests:** whether the riders and the berserk Troll together are too much after an early rout (the bots spend P8–P10 on the riders while the Rampage lands every turn), and whether Quick riders read clearly (the summary doesn't show a rider evading).

### The Chieftain out of reach, the Bugbear Brute and a smaller breach (Dec 1)

Three Hard playtests (58–43, 70–53, 64–38) all ended early: the Chieftain fell to two Taunted Backstabs at P5, P7 and P5, then the berserk Troll and the Wolf Riders were mopped up (the riders raided 1–4 and gave up 6 in takedowns each game). The halves were close at halftime every time (36–33, 34–40, 42–36). The user's diagnosis: the boss is too easy to reach; keep the pressure on the gate longer, and let the gate fall more often as a change of phase, not a loss.

- **Out of reach** (`chiefAloof`): the Chieftain still Rallies and Commands from tip-off but nothing touches him until the horde calls him as its finisher (no other Champion can strike), shown in Horde calls a possession before he strikes; he stays in reach after that.
- **The Bugbear Brute** (`brute`): a Q2 hitter with Taunt and Armor 1, 0.8× the average Hexer/Sharpshooter/Shaman HP (`bruteHp`, `bruteArmor`, `bruteQ`). The game's only enemy Taunt since the Ogre left; it shields whoever's left, Sappers and the Shaman included.
- **The breach scores +5** (`breachBonus`, was 10). `TUNING_VERSION` 25.
- **Bots:** with the Chieftain out of reach, the Behead and Troll First paths value each striker down as a step toward him (8 × the share of strikers down); the other paths don't (at 3–5 the gate-path bots chased the Quick Sharpshooter and lost the gate).
- The rout line no longer reads "The army routs: and no more goblins…" when nothing is left to flee.

Smart bot, 32 built rosters, Normal / Hard (gate falls; Hard rout possession):

| Plan | Before | Out of reach | + breach 5 | + Brute (0.8 HP, Armor 1), breach 5 (default) | Brute at 1.2 HP, Armor 2, breach 5 |
| --- | --- | --- | --- | --- | --- |
| Hold the Gate | +13.2 / +3.3 (14%) | +14.0 / +3.8 (14%) | +14.3 / +4.9 | +11.0 / −3.6 (45%) | +0.7 / −7.0 (61%) |
| User's book, Behead path | +6.9 / −9.3 (rout P6.5, 47% destroyed early) | +7.8 / −9.8 (rout P9.0, 16%) | +8.6 / −8.8 | −3.5 / −18.2 (rout P10.3, 0%) | −7.8 / −19.7 |
| Behead (suggested book) | +1.6 / −15.6 | +5.9 / −2.9 | +8.3 / −0.9 | +5.5 / −7.3 | −3.6 / −15.4 |
| Street Fight | +11.4 / −8.6 | +11.3 / −9.0 | +12.7 / −6.7 | +10.8 / −4.3 | −0.3 / −11.7 |
| Troll First | +7.9 / −1.0 | +2.7 / −7.2 | +4.9 / −5.0 | +2.5 / −10.6 | −6.2 / −18.5 |

- Sample week (Hold the Gate): 67–66 and 68–49. Cold Wizard: 63–85 and 65–78.
- **Watch:** whether the Brute's Taunt reads clearly (the builder warns when it redirects your finisher), whether the Chieftain stepping in feels like a payoff, and Troll First (the bots never reach the rout on it).
- **He never strikes from out of reach** (Dec 1, the user's call): in the first build, a play that took out the last hitter made the horde switch mid-turn, and the Chieftain struck with no warning. Now a mid-turn switch can't make an out-of-reach Chieftain the finisher: the horde has no play that turn and calls him at its end. Smart bot, Hard: Hold the Gate −3.6 → −3.4, Street Fight −4.3 → −2.4, Troll First −10.6 → −10.3, Behead −7.3 → −6.7, the user's Behead book −18.2 → −11.8 (it clears the last hitter in its own play most often). Sample week unchanged (67–66, 68–49).

### Three more Hard playtests (Dec 3)

68–40, 80–72 and 71–46. Spacing → Empower → Aimed Shot with Split (the user's "Split Crit Shot") took out two Champions a possession six times; the Hexer and Sharpshooter were down by P2 in two games, so the Chieftain was called at P3, before the Brute (Q2) arrived, and stayed in reach. The 80–72 game was the first pillage: the gate fell at P6, before the rout at P7, so the pillagers stayed and the score was within a point from P8 to P10. The other two routed first (P5, P7) and the second halves went 22–2 and 30–12. Possessions averaged 39–51 seconds.

- **The Chieftain isn't called while a hitter is still due** (the user's three threats): the Brute has to arrive and fall too. By hand it moves the first two games' Chieftain from P3 to P5. Bots: Hold the Gate +11.2 / −3.4, the user's Behead book +2.1 / −11.4, Street Fight +11.0 / −2.4, Troll First +2.7 / −10.3 (unchanged within 0.4: the bots rarely clear the hitters before Q2).
- **Not done:** keeping the ram going after the rout (the user: the Chieftain holding the army together is the design), and halving Split on single-target finishers (Split Crit Shot costs the Ranger touches; the user ran out in two games).
- **Off nights, sample week, Hold the Gate, Hard:** normal 68–49; cold Ranger 65–53; cold Wizard 65–78. The user's Behead book: 67–72, cold Ranger 67–56, cold Wizard 65–80.

### Difficulty that spares an off night (Dec 3)

The user wants more difficulty without making an average night for one hero unrecoverable. The rule we used: flat pressure, or pressure that scales with your best hero, not your worst. Off-night check: the sample week with one hero Cold (60% of the usage), single games, smart bot, Hard.

| Setting | Built rosters, Hard: Hold the Gate · Behead (user's book) · Street Fight · Troll First | Sample week: normal · cold Ranger · cold Wizard (Hold the Gate) | Same, user's Behead book |
| --- | --- | --- | --- |
| Neither | −3.4 · −11.4 · −2.4 · −10.3 | 68–49 · 65–53 · 65–78 | 67–72 · 67–56 · 65–80 |
| The Brute comes when the hitters fall (`bruteEarly`) | −2.2 · −12.9 · −13.0 · −9.7 | 68–54 · 64–72 · 64–63 | 73–75 · 67–71 · 65–80 |
| Hunt the top scorer, no bounty | +0.3 · −4.2 · −2.7 · −4.8 | | |
| **Hunt the top scorer, +3 a hit (on)** | −4.5 · −7.3 · −6.1 · −10.9 | 68–52 · 64–56 · 65–78 | 69–74 · 67–59 · 65–77 |
| Both, +3 | −5.5 · −6.3 · −16.6 · −13.3 | 68–57 · 62–64 · 67–59 | 78–73 · 67–74 · 65–77 |

- Hunting the top scorer alone eases every plan: the horde used to hit the most hurt hero and take them down (+4); the bounty turns it into pressure. Close games rise for Hold the Gate (28% → 38%) and Street Fight (30% → 36%).
- The early Brute hits the cold-Ranger night hardest and Street Fight by 10: left off (`bruteEarly` in the drawer). The free window it was meant to close (no horde play between the hitters falling and the Brute arriving in Q2) only opens for a player who clears both hitters by P2.

### The Goblin Firebomber (Dec 3)

The user's idea: a splash enemy, the horde's Spacing, arriving with the Brute to hide behind its Taunt and add takedown pressure. Its Firepot is a setup step in the horde's play (a stop cancels it): 3 to every hero before the strike, scoring only the takedowns it causes. It has 0.7× the average Champion HP and is worth a Champion's points.

| Setting | Built rosters, Hard: Hold the Gate · Behead (user's book) · Street Fight · Troll First | Sample week: normal · cold Ranger · cold Wizard (Hold the Gate) | Same, user's Behead book |
| --- | --- | --- | --- |
| No Firebomber | −4.5 · −7.3 · −6.1 · −10.9 | 68–52 · 64–56 · 65–78 | 69–74 · 67–59 · 65–77 |
| Firepot 2 | −4.5 · −6.3 · −10.2 · −11.6 | 72–54 · 64–56 · 70–77 | 73–73 · 73–68 · 71–73 |
| **Firepot 3 (on)** | −6.8 · −7.2 · −11.8 · −12.1 | 72–54 · 64–56 · 70–77 | 73–73 · 73–68 · 71–73 |

- The sample week is the same at 2 and 3 (single games; no takedown changed hands) and the party gains the Firebomber's takedown points. Off nights don't get worse.
- Street Fight takes the most (−6 on Hard): its book leaves the Firebomber standing longest.
- **Watch:** whether firepot plus strike makes the Wizard (22 HP) a takedown every landed play, and whether Screen (Armor +2 to all) starts earning a slot.

### The reference game (Dec 4)

An 85–72 Hard win, all 12 possessions, within two points from P7 to P10; the user ran out of touches and called it the feel to aim for. The Chieftain came into reach after the Brute fell (P5) and took two Backstabs (P6, P7); the gate fell at P6, before the rout at P7, so 15 goblins kept pillaging (18 points over P7–P11) while the Troll and the Wolf Riders were dealt with. The horde's 72: the gate 32 (ram 18, a charge 5, the bolt 4, the breach 5), pillage 18, strikes 12, the toll and Rampage 12, riders 5. Not tested: the Firebomber (killed the possession after it arrived, before throwing a firepot). The free window showed: no horde play at P3 (hitters down at P2, the Brute not yet here) or P4 (the Brute fell the possession it arrived).

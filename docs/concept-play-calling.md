# Concept: Play Calling

Nov 7, 2026 · @Nick

**Status: exploration only.** This is a possible pivot for the battle system, written down so it can be judged and prototyped. Nothing here is built, and nothing in [design-doc.md](design-doc.md) changes because of it. If it goes ahead, it gets prototyped on paper and in a standalone simulator first (see How to test it).

## Why

**The goal is a game that NBA fans who don't play RPGs can pick up, without watering it down for the tactical players who do.** Today's battle is a standard tactics RPG: five heroes, energy pools, one attack each plus any number of utilities. The premise (real box scores power the heroes) is native to basketball, but the battle isn't, and its vocabulary (taunt, energy, specials, traits) is the main barrier for a basketball fan.

**Play Calling makes the battle feel like a basketball game.** The battle is a game with a scoreboard and quarters. The party's turn is offense and the horde's turn is defense. Before the game, the player draws up a playbook of set plays: short chains of hero moves where each hero passes a bonus to the next. During the game, the player calls a play, taps a target and watches it run.

**The depth lives in preparation, so the game itself stays quick.**
- **Tactical players** design their own plays, as deep as they like.
- **NBA fans** tap **Suggest Plays**, get a strong playbook, and still make the satisfying call: the right play at the right moment.

Final Fantasy XII's gambits are the nearest precedent (program behavior, watch it run, step in when needed), and Persona 5's Baton Pass shows how much players enjoy passing a turn along with a bonus. As far as we know, no game builds its whole battle around both, with real box scores dealing the hand.

## Design pillars

**Kept from the current game:**
- **Stats deal the hand, the user plays it.** The box score still sets how strong each hero is this week.
- **Bad nights are tough, not fatal.** Every class keeps a basic move that's always available.
- **Highlight moments.** Double-doubles and triple-doubles unlock signature and legendary finishers.
- **No randomness in combat.** The real games supply the variance.

**New:**
- **Quick, fun, action-packed.** A possession takes about 20 seconds or less. A battle is a fixed length and fits in a few minutes.
- **Read the game, don't solve it.** A good-enough play should be easy to find, and the best play only a little better. The skill is reading the situation (score, clock, what the horde is about to do), not finding the one correct combo.
- **Every action does something cool.** No filler turns: each step sets up a big hit, lands one, or shuts down a dangerous foe.

## The battle is a game

**Decided: a fixed length of four quarters with a scoreboard, replacing "clear every wave".** Each quarter has 3 party possessions, 12 in all, and each party possession is followed by an enemy turn.

**About 6–7 minutes a game.** A party possession (call, target, run) takes about 15–20 seconds, and an enemy turn (animation plus the defensive choice) about 5–10. Twelve pairs plus halftime comes to about 6–7 minutes, which suits a game played once a week. The enemy turn should be short, with a speed setting, so it never feels like waiting.

- **The party scores with shots, takedowns and objectives** (see Scoring: the open look).
- **The horde scores the same way** on the party. Defense means keeping it off the board.
- **A fallen hero sits out a possession or two,** like foul trouble, rather than leaving the battle.
- **Waves become quarters.** The boss checks in later in the game, as a wave does today.
- **Halftime** is the break where plays can change (see Halftime).
- **The result can be read against the real game:** "You beat the real Celtics' 118 by winning 34–29."

**Why a scoreboard.** It's the strongest protection against a single correct chain. The right play depends on the score and the clock:
- Up by 6 with one possession left, run a safe play and defend.
- Down by 3, you need a big finisher.
- A goblin about to score an objective can matter more than the full-strength boss.

NBA fans understand these situations without a tutorial. The format also gives comebacks, close finishes and a tense last possession. Victory points can come from more than one source (see Encounters), so there's more than one way to win.

## Scoring: the open look

**Decided: plays can fail without randomness, because shots can be contested.** Combat has no accuracy, so a finisher that always scored would make points trivial.

- **Every target is either open or contested,** shown on its card. Enemies contest each other (a Brute guarding the Shaman beside it, goblins crowding the boss), and some traits contest on their own (✋ Swat).
- **A finisher on an open target scores.** On a contested target it deals half damage and scores nothing.
- **Setup moves open targets:** Screen, Strip, Gravity, Drive, Read. Plays revolve around opening an enemy for a finisher, ideally one that also takes it down.
- **It's a read, not a gamble.** Open and contested are visible before a play is called, so a play fails only when it's called into the wrong defense.

**Points come from three sources:**
- **Shots:** a finisher on an open target scores 2. Wizard and Ranger long-range finishers score 3, and an and-one (a finisher that also disables) adds 1.
- **Takedowns:** each enemy shows a point value (to tune: goblin 1, Champion 4, Elite +2, boss 8), scored when it goes down. Takedowns also stop that enemy scoring, so damage still matters.
- **Objectives,** which vary by encounter (see Encounters).

The sources pull against each other: take the open 2 now, or keep working on the Ogre for its 4 and to stop it scoring?

**Disables do two jobs.** A Stripped or Down enemy is open, and it also drops out of the horde's next play, breaking the chain it was part of. One move helps the offense and the defense at once.

**The horde scores the same way:** open hits on heroes, hero takedowns, and progress on its own objective (see Encounters). Its finishers on heroes score unless an off-ball defender contests them. One rule works on both ends of the floor. The simulator's final scores decide whether points are multiplied up to NBA-looking totals.

## Moves, finishers and plays

**Each hero has moves and finishers.**
- **A move has two parts, like a Gloomhaven card:**
  - **The action** does something right away: damage, a disable, a taunt, armor, a heal, or making an enemy vulnerable.
  - **The enabler** is the pass: it buffs the next ally in the play (more damage, a heal, armor, an extra target, ignoring armor, reaching the back line).
- **A finisher** is a big hit with no enabler. It ends the play.

**A play is a short chain of moves ending in a finisher, drawn up before the game.** Each step is one hero, and each enabler goes to the hero who acts next.

**Example: Critical Taunt** (three steps)

| Step | Hero | Action | Enabler (to the next hero) |
| --- | --- | --- | --- |
| 1 | Warrior | **Provoke:** damage, and the target is taunted | **Shield:** +armor to the Cleric |
| 2 | Cleric | **Heal** the Warrior | **Empower:** +damage to the Rogue |
| 3 | Rogue | **Backstab** (finisher): huge damage, boosted by both the taunt and Empower | — |

Five effects in three steps, nothing wasted, and it reads like a real set play.

### Terms

**Statuses on enemies:**
- **Open / contested:** a finisher on an open target scores and deals full damage; on a contested one it deals half damage and scores nothing. Contests only affect finishers, never the moves before them.
- **Taunted:** open for the rest of this possession, and on the horde's next turn it must attack the Warrior.
- **Exposed:** takes +3 from every hit for the rest of this possession.
- **Disabled:** open, and it drops out of the horde's next play.
- **Pinned** (minions only): off the objective for the next enemy turn. It still counts as crew, so the horde doesn't react as if it had fallen.

**Enablers (what a move passes to the next hero):**
- **+damage:** the next hero's hit deals more.
- **Crit:** the next hero's hit deals double damage.
- **Open:** the next hero's target counts as open, even if it's contested.
- **Split:** the next hero's move or finisher hits one more enemy of the player's choice, at full damage. A single-target finisher hits two enemies; Fireball hits four.
- **Heal:** the next hero heals.
- **Armor:** the next hero takes less damage from each hit until the end of the enemy turn.
- **Putback:** if the next hero's finisher doesn't take its target down, the hero who passed it follows up with a free hit on the same target for half the finisher's damage. It doesn't use a touch, and it scores like a finisher: shot points if the target is open, and takedown points if it finishes it. (The basketball version: the shot rims out and the big tips it in.)

**Scoring a multi-target finisher:** one shot is scored, from the play's primary target; each enemy taken down scores its takedown points.

### Class kits (first draft)

Each class has a basic move (always available), three moves, two finishers, a signature finisher (double-double) and a legendary finisher (triple-double). Numbers are at Average tier; the class rating's tier scales them each week. An enabler always goes to the next hero in the play, and an enabler with no next hero, or one the next step can't use, is wasted (the play designer flags it).

**Warrior: the big.** Opens targets with taunts, protects teammates, gives second chances.
- **Chop** (basic). Action: 4 damage. Enabler: +2.
- **Provoke.** Action: 3 damage, and taunts the enemy. Enabler: armor +3. *Opens a contested target, pulls a dangerous hit off a teammate, and shields whoever acts next.*
- **Shield Wall.** Action: every hero gains armor +2 until the end of the enemy turn. Enabler: armor +3. *The defensive play, when the horde's call is aimed at the party.*
- **Box Out.** Action: 4 damage. Enabler: putback. *Insurance on a finisher that might fall short.*
- **Slam** (finisher). 14 damage to one enemy.
- **Cleave** (finisher). 8 damage to each of two enemies.
- **Bulwark** (signature). 10 damage, and every enemy is taunted through the next enemy turn.
- **Last Stand** (legendary). 16 damage, and the Warrior can't fall for the rest of the game.

**Cleric: the point guard.** The best enablers; a weak finisher by design.
- **Mace** (basic). Action: 3 damage. Enabler: heal 4.
- **Empower.** Action: heals an ally 6. Enabler: the next hero's hit +50%. *The core assist.*
- **Read.** Action: Exposes an enemy. Enabler: open. *Sets up the shot two ways at once.*
- **Bless.** Action: heals every hero 3. Enabler: doubles the next hero's enabler (+2 becomes +4, armor +3 becomes +6; open and split stay the same). *The hockey assist: it rewards longer plays.*
- **Guide.** Enabler: Guided, the finisher ignores Taunt. *The Cleric's answer to an enemy big.*
- **Smite** (finisher, the Cleric's only one). 9 damage that Pierces, and the most injured hero heals 5. With Split it hits a second enemy and heals a second hero.
- **Sanctuary** (signature). 6 damage, and every hero heals 15.
- **Divine Intervention** (legendary). 8 damage, and fallen heroes return at full HP.

**Rogue: the pest.** Shuts down Champions, punishes disabled targets.
- **Dagger** (basic). Action: 4 damage. Enabler: +2.
- **Strip.** Action: Disables a Champion (on the boss, it Exposes instead). Enabler: crit on that enemy. *Two jobs: opens the target and breaks the horde's next play.*
- **Poison Blade.** Action: 3 damage now and 3 more at the end of the enemy turn. Enabler: the next hero's hit +3 on a poisoned enemy.
- **Feint.** Action: Exposes an enemy. Enabler: split.
- **Backstab** (finisher). 10 damage to one enemy, doubled if it's Taunted or Disabled.
- **Flurry** (finisher). 4 damage to each of three enemies.
- **Shadowstep** (signature). A Backstab that always crits, and the Rogue can't be targeted on the next enemy turn.
- **Assassinate** (legendary). Takes down any enemy except the boss.

**Wizard: the shooter.** Area damage, 3-point finishers, and gravity that opens teammates.
- **Magic Missile** (basic). Action: 4 damage that ignores armor. Enabler: the next hero's hit ignores armor.
- **Gravity.** Action: 3 damage. Enabler: open. *The defense chases the shooter, and the next hero gets the open look.*
- **Spacing.** Action: 2 damage to every enemy. Enabler: split.
- **Frost.** Action: 5 damage, and the target's next hit deals half. Enabler: +3. *Offense that also defends.*
- **Fireball** (finisher, 3-pointer). 8 damage to each of up to three enemies.
- **Lightning Bolt** (finisher, 3-pointer). 14 damage to one enemy.
- **Chain Lightning** (signature). 10 damage to every enemy.
- **Meteor** (legendary). 20 damage to every enemy.

**Ranger: the wing scorer.** Reliable damage, tough shots, and control of minions.
- **Longbow** (basic). Action: 4 damage. Enabler: +2.
- **Mark.** Action: Exposes an enemy, and the Mark lasts through the next possession too. Enabler: the next hero's hit on the marked enemy +3. *Sets up this play and the next one.*
- **Drive.** Action: 5 damage. Enabler: open.
- **Pin.** Action: Pins a minion. Enabler: +2. *Stalls an objective without drawing the horde's reaction.*
- **Aimed Shot** (finisher). 12 damage that ignores armor, and it scores even when contested. *The tough-shot maker.*
- **Double Strike** (finisher). Two hits of 6, on the same enemy or two.
- **Volley** (signature). 6 damage to every enemy.
- **Deadeye** (legendary). Three Aimed Shots at three different enemies.

**What each class opens with:** Warrior Provoke, Cleric Read, Rogue Strip, Wizard Gravity, Ranger Drive.

**Combos that should feel great:**
- *Provoke → Empower → Backstab* (Critical Taunt): 10, doubled for the taunt, +50%: 30.
- *Spacing → Fireball:* four crew goblins in one shot.
- *Box Out → Slam:* the Slam leaves the Ogre standing, and the Warrior tips in 7 more.
- *Bless → Mark → Backstab:* the hockey assist. Bless doubles Mark's +3 to +6, and the Exposed target takes +3 more: 19.

A class's place in a play is its identity. The Cleric is the point guard because that's where it's strongest, not because it's labelled one.

**A hero can appear twice in a play, but never on back-to-back steps** (the enabler always goes to the next ally, so a hero can't pass to themselves). A star-heavy play alternates: Star → Cleric → Star (finisher). This makes building around a star a real roster choice. Three things keep it from becoming the one dominant strategy: it spends the star's touches faster (see What the box score does), a star who's always on the ball never defends, and the star's mirror Champion is already a scaled threat.

**Play length is a choice made while designing.** A short play (two steps) leaves more heroes off the ball to defend. A long play (four steps) builds a bigger finisher but leaves the party exposed. The risk and reward are set in the playbook, so nobody has to calculate them mid-game.

**Targeting takes one or two taps.** Each play has one primary target, chosen when it's called. Every other step targets relative to that: the primary target, the most injured ally, the next hero.

## The playbook

**Before each game, the player prepares a playbook of four plays.** Gold buys a fifth and a sixth slot over the season (the playbook belongs to the team, and gold is the team's currency), with six as the cap, pending testing. A larger playbook stays readable on a phone, and the cap stops a late-season playbook from covering every situation. Plays are built from hero classes, not NBA players, so they carry over when a different player powers a hero next week.

**Decided: one active playbook and a library.** Players can draw up as many plays as they like; the library keeps them all, and four to six are active in a game. (Named sets, like a goblin playbook and a crypt playbook, can come later if players want them.)

### The Game plan screen (pre-game)

**Where it sits:** Encounter → Assign heroes → Pick games → **Game plan** → Tip-off. It comes after picking games because the picks build the horde. **Back to picks** keeps the playbook intact, so changing a pick to dodge a nasty Champion costs nothing.

**The top half is the scouting report:**
- **Their roster:** each Champion's tier, traits, and the real player it mirrors ("Goblin Cutthroat · Elite · mirrors Shai's 4 steals").
- **Decided: their full playbook, with triggers.** "They call Reinforce when the ram's crew drops below 4." In the game only the call is shown, but players who study the report can work out what the horde will switch to. Scouting rewards homework without requiring it.
- **Objectives:** theirs (the ram, the gate's HP, the ram's damage this week from the opponents' FG%) and the party's (the Shaman Bounty and its deadline, the loot wagon), with point values.
- **Quarter script:** who arrives when.
- **The party's week:** each hero's offensive tier, defensive tier, touches (from true usage), and any signature or legendary finisher unlocked.

**The bottom half is the playbook:**
- **Four active slots** (up to six with gold), filled from the library.
- **Suggest Plays** fills the whole book, and each slot has its own suggestion button. Each suggested play comes with a one-line explanation.
- **Each play shows** its chain as hero icons, its situation tags (*vs a big*, *vs a swarm*, *stop the objective*, *need a bucket*, *protect the lead*; suggested automatically), its form this week (🔥 or ❄️, with the reason: "your Rogue's player had 4 steals", "cold Cleric") and the touches it costs each hero.
- **Decided: a touch budget that warns, never blocks:** "Your plays use the Wizard in 3 of 4 plays. She has 6 touches; about 2 calls each." Building around a star is allowed and is a real choice; the player just sees the cost. In the game, a play a hero can no longer join shows as unavailable.
- **Shareable playbooks** (later): a code friends can trade.

**The play designer** (from any slot or the library):
- **2–4 step slots.** For each step, pick a hero, then one of their moves; the move shows its action and enabler in one line each.
- **The rules are enforced as the play is built:** the last step must be a finisher; no hero on back-to-back steps; at most twice per hero in a play; objective finishers (Claim, Smash) appear only when the encounter has those objectives.
- **Each pass is checked:** the enabler arrow between steps shows **✓ boosts** or **– wasted** ("Provoke's armor → the Cleric ✓", "Read's open → Empower – wasted").
- **The preview uses this week's real numbers** against an enemy chosen from this week's horde: "vs Ogre: open ✓, 30 damage, takedown, 2 + 4 points."
- **Name it and save it** to the library.

**Fast paths for casual players:**
- **Decided: the first game's playbook arrives filled by Suggest Plays,** with one line explaining each play and an invitation to draw up their own. A new player can tip off in seconds.
- **Every later week, Run it back** keeps last week's playbook, and Suggest Plays flags any play that got much weaker ("❄️ your Rogue is cold this week; consider swapping Critical Taunt").
- **Target time:** about 10 seconds for a casual player; as long as they like for a strategic one.

## During the game

**A possession is: see the horde's call, call your play, tap a target, watch it run.**

1. **The horde calls its play.** Today's telegraphs become the opponent's call: "Ogre: Ground Slam incoming." The read is basketball: they're running X, so I call Y.
2. **Call a play.** A play that fits the moment can glow softly (the bot can judge this). The player always decides.
3. **Tap the primary target.** The play runs, with each pass and the finisher shown clearly and the points floating up onto the scoreboard.
4. **Defense.** Heroes who didn't touch the ball each take their class's defensive action for the horde's turn (see Defense). Sensible defaults are set; one tap accepts them or a drag changes one.

**Timeouts replace free undo.** Today's ↶ Undo invites trial and error until a round is solved by hand. Instead, a single step can be previewed before committing, and each game has a couple of timeouts that take back a possession.

**The defense scouts repeated plays.** Calling the same play back to back makes it weaker (for example, its enablers lose their bonuses), and halftime clears this. Variety pays off without being forced.

**Optional shot clock.** A visible 24-second clock per possession could be the most action-packed touch in the game, but it's stressful and an accessibility problem. If it exists, it's an option or a small bonus ("quick possession: +1"), never a penalty.

## Defense

**Much of the defense is inside the plays.** Taunts, armor that lasts through the enemy turn, Disable, Frost and Pin all blunt the horde's next turn, so calling a play with defensive parts is part of defending.

**Decided: each off-ball hero has one defensive action, its class's specialty.** One tap each, with sensible defaults (protect what the horde's call is aimed at).
- **Protect (Warrior).** Choose an ally or objective: every enemy finisher aimed at it is contested (half damage, no points). At Elite, the first one is blocked entirely.
- **Triage (Cleric).** After the enemy turn, heals the most injured hero.
- **Strip the Ball (Rogue).** Each enemy turn, the Rogue knocks the ball loose from one minion working the horde's objective: one fewer goblin on the ram that turn, one fewer coin carried to the Dragon, one less bone pile feeding the ritual. At Elite, two workers. It's automatic, can't be wasted by the party's own play, and gives the Rogue a defensive job nobody else has: the others defend heroes or keep them standing, the Rogue slows the objective. Chosen to test. (It replaced **Jump the Lane**, choosing one pass in the horde's play to cancel: too much to read, and wasted whenever the party's play made the horde switch calls.)
- **Close Out (Ranger).** Choose an enemy: its finisher is contested wherever it's aimed. At Elite, its other hits deal half damage too.
- **Ward (Wizard).** Armor on one ally until the end of the enemy turn. A deliberately weak defender.

**Defense may go fully automatic** (decide in playtests). The player's defensive decision then becomes who sits out of the play, which calling plays already includes. Each action needs a fixed target rule so they don't pile onto one threat:
- **Protect:** the hero the horde's finisher is aimed at.
- **Close Out:** the horde's ranged enemy, or the second most dangerous Champion if the first is covered.
- **Triage:** the most injured hero.
- **Ward:** the most injured hero not already Protected.
- **Strip the Ball:** a worker on the objective (already automatic).

The game screen shows each defender's target as a small line or icon before the possession ends.

**Decided: a defensive rating sets how well each specialty works,** in the same style as the class rating: **3 × STL + 3 × BLK + DREB**, giving a tier from Cold to Elite. The tier scales the numbers (heals, armor), and Great and Elite add the extra effects above. A hero now has two ratings from the same box score, offense from the class rating and defense from the defensive rating, and can't use both on the same possession: a hero on the ball isn't defending.

## Halftime

**Decided: halftime is when the player gets information and adjusts,** the way a coach does. It comes after the 6th party possession and its enemy turn, takes about 30–60 seconds, and **Keep the game plan** skips straight through.

**1. The first-half box score.** The game's own box score, in basketball terms:
- **Score and scoring by source:** the party's shots, takedowns and objectives against the horde's open hits, hero takedowns and objective progress ("Ram: 14 points, gate at 12 HP").
- **Each hero's line:** points; assists (enablers that led to a score); stops (Protect contests, workers knocked loose by Strip the Ball); touches used and left.
- **Each play's line:** times called and points per call ("Critical Taunt: 2 calls, 22 points").

Sports fans read box scores without thinking, so the recap teaches without a tutorial.

**2. The horde's adjustment** (on Normal and Hard; milder on Normal). The horde makes one change from a short list, picked by a fixed rule from the first half, and it's shown before the player adjusts:

| If the first half went like this | The horde adjusts | What it does |
| --- | --- | --- |
| One hero scored most of the points | **Double the star** | That hero's targets are contested unless a move or status opens them |
| One play did most of the damage | **Scout the play** | That play starts the second half already scouted |
| The horde's objective is behind schedule | **All hands on the objective** | Q3's arrivals go straight to the objective |
| The horde is ahead | **Protect the lead** | Free minions crowd more: Champions stay contested with fewer goblins around |

The horde only adjusts at halftime for now (no timeouts after big runs).

**3. The player's adjustments: change up to two plays, however they like.** Plays can be drawn up in any number before the game (the library); four to six are active. At halftime the player can change up to two of the active plays:
- **Run it back:** change nothing.
- **Take a suggestion:** Suggest Plays offers swaps based on the box score and the horde's adjustment ("They're doubling your Wizard. Try Gravity → Drive → Aimed Shot, which doesn't need the Wizard to score").
- **Swap in a play from the library.**
- **Edit a play or draw up a new one** in the play designer.

Casual players run it back or take a suggestion in a tap; strategic players get real tweaks. Two changes keeps halftime short and keeps the first-half game plan meaningful.

**4. Locker room:**
- Fallen heroes return at half HP, and every other hero heals 25% of their max HP.
- Scouted plays reset, except one the horde's adjustment marks.
- **Touches don't reset:** usage is per game, so a star used up in the first half stays used up.

**5. Second-half preview:** what arrives in the third quarter (the Chieftain and the strongest Champions), where each objective stands, and the Bounty deadline if one is still live.

## What the box score does

**Energy goes away, so real stats need new jobs.** The options, which can be combined:
- **Decided: usage becomes touches.** Each hero can be used a set number of times per game, from the player's **true usage**: possessions used plus assists, **FGA + 0.44 × FTA + TOV + AST**. It combines how much a player has the ball with how long they play, and counting assists means a pass-first point guard, the natural Cleric, has the ball a lot. The data has every input (and every player's line, so team context is available too). **The arithmetic:** 12 possessions of about three steps is about 36 touches a game for five heroes, so the total is divided by a constant to land there (to tune). Spending a star's touches early or saving them for the fourth quarter becomes a coaching decision. Players see it as "usage".
- **Class stats scale the moves,** as tiers do today. Points power the Ranger's finishers and assists power the Cleric's enablers.
- **Defensive stats scale the defensive action** through the defensive rating (see Defense).
- **Big nights unlock signature and legendary finishers,** as now.
- **Opponent turnovers give fast breaks.** Each 💫 Fumble adds a bonus possession or step. A 🫳 Pickpocket Champion does the reverse and steals one from you.
- **The horde's scoring** can scale with the opponents' real points.
- **The literal version** (the box score generates the moves: a Wizard shot for each made three, an enabler charge for each assist) is very on-theme but may swing too much from night to night. It's worth trying on paper.

## Encounters

**Decided: each encounter has one or two objectives plus the horde's own objective.** Objectives come from a standard set (Hold, Break, Bounty), and every encounter gives the horde an objective with its own fantasy flavor. Four types to start; Carry and Loose ball (below) are parked.

**An objective is just another target.** It can be open or contested, enemies guard it, and setup moves open it, so objectives use the rule players already know.

**Plays can be built for objectives.** In an encounter with objectives, every class can use the **objective finishers** that encounter needs:
- **Claim** works on a Hold.
- **Smash** works on a Break.

These deal little damage to enemies and work on the objective instead. A play like *Screen → Read → Smash* is a set play for the objective rather than for a takedown. The playbook is drawn up after the scouting report, so the objectives are known, and spending one of four slots on an objective play is a real choice.

### Objective types

**Hold: a spot that takes several possessions to win.**
- **Starts contested in more than one way:** a guard standing on it and a ward, for example, each opened by a different kind of setup. It's hard to open and win in a single possession.
- **A shared control meter:** damage dealt to the spot while it's open fills the meter, from either side.
- **Whoever fills it claims it:** the finisher that fills the meter claims the spot for its side, which scores at once and again at the end of each of that side's possessions while it holds it. The meter then resets, and the other side can win it back.
- **The risk:** progress belongs to no one. You can start the work and let the opponent finish it, so timing the claim matters as much as the damage.

**Break: a structure worth points when destroyed.**
- It has HP, its guards contest it, and taking it down scores.
- **Treasure chests** are a Break variant worth fewer points but also some **gold** (the team's currency), so a chest trades points now for the season later.

**Bounty: a marked enemy worth bonus points before a deadline.** For example, "take down the Goblin Shaman before the end of the first quarter: +6." Bounties reward burst damage and timing, and they point the player at a matchup.

**The horde's objective: one per encounter.**
- **The horde's turn is its offense.** It moves its objective forward and tries to keep the heroes from interfering.
- **It scores the way the party does:** open hits on heroes, hero takedowns, and progress on its objective. The goblins' ram scores for every bit of damage it does to the city gate, and much more for breaking it.
- **Going after heroes is part of the plan:** the horde targets whoever threatens its objective, such as the Cleric keeping the party up or the Wizard and Rogue who can clear the workers.
- **Decided: minions work the objective automatically.** It's why they're there, and they aren't tied to an opposing basketball player. If enough workers are in place, the objective moves forward every enemy turn.
- **Champions and the boss run the horde's called play:** one telegraphed chain per enemy turn, aimed at whatever protects the objective (the hero threatening the workers, the healer, an open hero). So every enemy turn threatens two things, the objective and a hero, and the party usually can't answer both in one possession.
- **The heroes interfere** by taking down or disabling the enemies doing the work. **The horde reacts:** it calls reinforcements to pick the work back up, or goes after the hero who disrupted it.
- **The horde chooses by fixed rules in priority order,** like today's monster behaviors: deterministic, readable, and learnable ("they always go after whoever stalled the ram"). Difficulty can become how smart the horde calls: fixed priorities on Normal; on Hard it also counters the party's last play and makes halftime adjustments.
- **Decided: show only the horde's call, not its fallback.** If the call breaks during the party's possession (its crew falls, its finisher is Stripped), the horde switches to another play without warning. **Watch this in playtests:** if switches feel unfair, show the fallback too (*"If the crew falls: Call the Pack"*).
- Most of each encounter's fantasy flavor lives here, and it's why the horde's plays have to present a real challenge (see Open questions).

**Pricing (to tune):** most objectives are worth about what a good possession earns (4–6), and a few are big swings worth two possessions (8–10), so chasing one is a real choice rather than automatically right or wrong.

**Rules that keep objectives honest:**
- **The horde goes after objectives too:** enemy plays can claim a Hold, guard a Break or push their own objective, so ignoring an objective costs points.
- **An objective play can't ignore the enemies.** If a playbook could win without fighting, enemies must score enough on their own to punish it.
- **At most two standard objectives plus the horde's objective,** so the scouting report stays readable.

### By encounter (first draft)

| Encounter | Horde objective | Objectives |
| --- | --- | --- |
| **Goblin Horde** | **Storm the Gate:** a battering ram needs a crew of 4 goblins. Each enemy turn it's crewed, it hits the city gate, scoring for the damage and much more for breaking the gate. A Fireball on the crew stalls it; the horde answers by calling reinforcements to pick it up, or by going after the Wizard | **Bounty:** the Goblin Shaman before the end of Q1 (today's "break the pack before the War Drum"). **Break:** a goblin loot wagon (a treasure chest: points and gold) |
| **The Crypt** | **The Rising:** the Necromancer channels a ritual, which bone piles feed. If it completes, a Bone Giant rises and the horde scores big. Strip or Down the channeler, or burn the bone piles with fire and holy damage | **Break:** the ⚱️ Phylactery (big points, and the Lich stops halving damage) |
| **Dragon's Lair** | **The Hoard Tithe:** kobolds carry coins to the sleeping Dragon. At the threshold the Dragon wakes enraged and the horde scores big. Take down the carriers to slow it; waking the Dragon early (the ambush) seals the hoard | **Break:** hoard chests (points and gold). **Bounty:** the Wyrmling, the thief, before halftime |
| **Giant's Hall** | **The Skald's Saga:** the Skald's war song builds each enemy turn. When it finishes, the Giant Lord's Avalanche falls and the horde scores big. Topple a giant or Strip the Skald to stop the verse | **Hold:** the giant's high seat (the hearth), contested by a giant and a frost ward. **Bounty:** the first topple of the Giant Lord |

The encounters' existing twists become scoring rules rather than special cases. The boss changes from a wall to grind down into a threat to answer: a team can win without killing it, by outscoring it.

### Worked example: Goblin Horde (first draft)

> **Being replaced (Nov 30, 2026):** the Goblin Horde is being rebuilt as a siege of a town, with the Chieftain as its linchpin. See [`concept-goblin-siege.md`](concept-goblin-siege.md).

Goblins besiege a city. Their ram works on the gate while the Champions keep the heroes busy. All numbers are placeholders for the simulator to tune.

**The cast** (the same roles and mirrors as today):

| Enemy | Mirrors | Job in Play Calling |
| --- | --- | --- |
| **Goblins** (minions, 8 HP) | Opposing teams' points (1 per 40, as now) | Crew the ram automatically. Goblins not on the ram crowd the Champions: while 2 or more free goblins stand, every Champion is contested |
| **Goblin Shaman** | Assists leader | Playmaker: War Drum (enabler: every goblin and the ram +damage this turn), **Call the Pack** (2 goblins join and go straight to the ram), small heals |
| **Goblin Hexer** | Top scorer | Setup: Hex Exposes a hero for the finisher after it |
| **Goblin Sharpshooter** | Second scorer | Ranged finisher: Dirty Arrows on the lowest-armor hero (poisons) |
| **Goblin Cutthroat** | Steals leader | Finisher on an Exposed or low-HP hero |
| **Ogre** (hired muscle) | Leading rebounder | **Goblin Toss:** throws a goblin onto the ram (fills the crew) or at the lowest-HP hero (a finisher). Ground Slam when no goblins are left |
| **Goblin Chieftain** (boss) | The best opposing performance | **Chieftain's Command** (enabler: the next step and the ram +damage). Its own Call the Pack every other enemy turn |

**Storm the Gate (the horde's objective):**
- **The gate** has 40 HP.
- **The ram** needs a crew of 4. Each enemy turn it's crewed, it hits the gate for 6, +1 for each extra goblin on it (up to 8). **The opposing teams' FG% scales the ram's damage** (an efficient offense hits harder), as it sets goblin accuracy today. Goblins fill the ram first and crowd the Champions with the rest.
- **The horde scores** 1 point per 2 gate damage, and **+10 when the gate falls**.
- **Unopposed, the gate falls around halftime** (6 damage × 7 turns), so ignoring the ram loses.
- **Once the gate is down, the goblins enter the city.** At the end of every enemy turn, each goblin on the field scores 1 for pillaging, except goblins summoned that turn. The ram no longer matters, but every goblin left standing does, which pushes the party to clear enemies fast.

**The horde's playbook,** called in this priority order:

| Play | Called when | Chain |
| --- | --- | --- |
| **Reinforce** | The ram has fewer than 4 crew (and the gate stands) | Shaman or Chieftain: Call the Pack, 2 goblins to the ram / +damage → Sharpshooter: Dirty Arrows on the hero who took down the most crew |
| **Hunt the Disruptor** | A hero took down 2+ crew in the party's last possession | Hexer: Hex that hero (Exposed) → Cutthroat: finisher on them |
| **Cut Off the Healer** | The Cleric healed 10+ in the party's last possession | Hexer: Hex the Cleric → Sharpshooter: Dirty Arrows on the Cleric |
| **Toss** | A hero is below a third of their HP | Shaman: War Drum → Ogre: Goblin Toss at that hero |
| **Pound the Gate** (default) | Otherwise | Chieftain's Command or War Drum: the ram +3 this turn → Ogre or Cutthroat: finisher on the most open hero |

**The party's objectives:**
- **Bounty: the Goblin Shaman before the end of Q1, +6.** It's behind the pack, so the free goblins contest it. Opening it takes a Screen, Gravity or Drive. Taking it early also stops its reinforcements.
- **Break: the goblin loot wagon** (a treasure chest) arrives in Q2: 15 HP, guarded by the Cutthroat. Worth 3 points and some gold.

**The quarters** (today's waves):
- **Q1:** the Shaman, the Hexer and 30% of the goblins, with the ram crewed from the first turn.
- **Q2:** the weaker Champions, 35% of the goblins and the loot wagon.
- **Halftime.**
- **Q3:** the Chieftain, the strongest Champions and the last 35% of the goblins.
- **Q4:** no new arrivals except Call the Pack. Crunch time.

**Scoring at a glance:**

| Party | Horde |
| --- | --- |
| Open shot: 2 (3 for long-range finishers), +1 and-one | Open hit on a hero: 2 |
| Takedown: goblin 1, Champion 4, Elite +2, Chieftain 8 | Hero takedown: 4 (the hero sits out like foul trouble) |
| Shaman Bounty: 6 · Loot wagon: 3 + gold | Gate damage: 1 per 2 · Gate falls: +10 · Pillage: 1 per goblin per enemy turn |

**What the encounter tests:**
- **Area damage against the crew,** and whether it's worth drawing the hunt that follows.
- **Opening the Shaman early,** which stops reinforcements at the source.
- **Protecting the gate** with defenders versus protecting the Wizard.
- **Clearing fast once the gate falls.**

### Parked objective types

- **Carry:** an item (treasure, relic, captive) passed along a play like an enabler and turned in with a Deliver finisher. An enemy steal knocks it loose. A literal second ball; it may return for a new encounter.
- **Loose ball:** takedowns drop orbs for a later step or a 🏀 board token to collect.

Traits already read like defense: ✋ Swat blocks the first shot, 🫳 Pickpocket intercepts a pass, and 📣 Floor General could shrink the party's enablers while it lives.

## Progression

**The playbook is the progression.** Gold buys playbook slots (see The playbook). PP buys new moves and finishers rather than weapon levels, so a hero's growth shows up as new options when drawing up plays. Respec stays free, so experimenting costs nothing.

## What carries over

Most of the game outside the battle stays as it is:
- The data layer and the live season, form and salaries.
- The roster, the cap, gold and ten-day contracts.
- Picking games, and the mirror horde with Champions, traits and Fumbles.
- Encounters as themes, and the simulators.

**What gets replaced:**
- The combat engine and the bots, plus every encounter's tuning and the golden baseline.
- The battle screen.
- Progression: the Armory becomes moves.
- The save format, which needs a migration.
- All the teaching material: How to play, Sample turn, coach tips, the Glossary.

It is effectively a second game built on the same foundation.

## Risks

- **One play is always right.** Combat is deterministic, so a bot can test every play every possession. That's great for simulation, but the system fails if one play wins most of the time. The fixes are the scoreboard and clock, the horde's visible call, encounter scoring and scouted repeats. This is the first thing to test.
- **Watching instead of playing.** Presentation carries the excitement: the ball moving between heroes, the finisher landing, the scoreboard ticking. Plus one quick defensive choice per possession.
- **One dominant playbook spreads among friends.** The weekly horde, the scouting report and scouted repeats push against one playbook ruling. Shareable codes are worth having anyway.
- **The play designer on a phone.** It has to be easy: three or four step slots, then pick a hero and a move for each, with a check on each pass.
- **Ignoring enemies to chase objectives.** Enemies must score enough that leaving them alone loses games.
- **Blowouts.** A run of good possessions could decide a game early. Possible fixes: momentum that briefly strengthens the trailing side, or the horde calling its own timeout to buff itself after a big run.
- **Sitting out stings.** Leaving out the hero powered by a favorite player hurts. Off-ball defense has to matter enough that it doesn't feel like a punishment.
- **Difficulty becomes the margin, not survival.** This probably helps: Normal can be a forgiving spread rather than a weaker horde.

## How to test it

1. **Paper prototype.** Index cards for about three moves and one finisher per class, plus a goblin pack and one Champion. Draw up three plays and run a few possessions. An hour shows whether calling plays is fun or a chore.
2. **A standalone simulator,** separate from the game's engine. Measure:
   - **Best-play advantage:** how much better the best play is than an average sensible one. Small is good.
   - **How often the best play changes,** between possessions and with the score. Often is good.
   - **Close finishes:** the share of games decided by 5 points or less in the fourth quarter. This is the "action-packed" number.
   - **Every scoring route can win:** a bot that chases only one source of points should win a fair share somewhere.
   - **Suggest Plays versus the best playbook:** the suggested book should be close.
3. **A Goblin Horde test artifact ✅ Built:** https://claude.ai/artifact/MMemEKiBujoQHu4G9GaSbF, separate from the game and its test artifact. Source in `prototypes/play-calling/` (its own Vite build: `node prototypes/play-calling/build.mjs`, then publish `prototypes/play-calling/dist/page.html` to that URL).
   - **The week:** 2025–26 week 1, every hero Good or better: Jokić (Warrior, triple-double), Dončić (Cleric), Antetokounmpo (Rogue), Gilgeous-Alexander (Wizard), Brown (Ranger). `prototypes/play-calling/scripts/pick-week.ts` picks it and builds the horde with the game's own mirror rules.
   - **What it includes:** the Game plan (scouting report, Suggest Plays, library, play designer with pass checks and a preview), the game screen (scoreboard, objectives, the horde's call, open and contested targets, touches, the playbook dock with a glow on the best call, an always-available **Iso** of one hero and one finisher, timeouts), automatic or manual defense, halftime (box score, horde adjustment, two changes, locker room) and a final box score with a copyable play log and seconds per possession.
   - **Testing aids:** a tuning drawer in the menu, and `npx tsx prototypes/play-calling/scripts/sim.ts`, which plays it with a greedy bot (the glow) and a random caller.
   - **Prototype tuning (differs from the draft numbers above):** gate 50 HP, goblins 9 HP, Champion HP ×1.25, horde open hits score 3, touches = true usage ÷ 4.7, Normal at full strength and Hard ×1.12. Following the glow: Normal 62–48, Hard 60–55; random calling loses most games. The best call changes on 56–67% of possessions. Goblin HP is a cliff: at 8 a single Fireball clears the crew (Normal 64–26), at 10 the gate falls and pillage snowballs.
   - **Left out:** traits, Fumbles, Smash and Claim finishers, signature and legendary finishers for bots, the Hoops view.
   - **Live moves (Nov 11):** an Offense option on the title screen. **Live moves** (the default) builds each possession one action at a time: pick a hero, a move and a target, with the ball (the last pass) and a 4-action shot clock shown; the 4th action must be a finisher, and a finisher ends the half. **Called plays** keeps the drawn-up playbook. Being explored because auto-run plays left the player disconnected from the possession.
   - **Watch:** in a scripted test, a one-action possession every time (a lone finisher) won Normal 68–12. Short possessions leave four heroes on defense, which shuts the horde down; live play may need a cost for short possessions or a cap on defenders.
   - **Finisher scoring and defenses (Nov 12):** replaces open and contested, following the [Powers List](https://claude.ai/artifact/PKpiBcAw2HuMB9Q29HdAWr) doc. Only finishers score: 2 for a finisher that damages a Champion or the boss after defenses, plus takedowns; the horde scores 2 for a finisher that damages a hero, 4 for a takedown. Defenses: Taunt and Armor 3 (Ogre), Quick (Cutthroat, Sharpshooter), Barrier +2 on the other Champions (Shaman), Block and Armor 2 (Chieftain). Each hero has two enablers and two finishers (passes: Armor, Sure, Crit, Pierce, Split); off-ball Protect and Ward give Armor, Close Out Slows. Simulator (smart bot): Normal 57–24, Hard 51–30; a random caller loses badly. The scripted lone-finisher live game now ends 50–37 (was 68–12).
   - **Barrier as a wall (Nov 12):** the Shaman raises the Barrier in front of the whole horde at the start of every party possession. Nothing behind it can be targeted, and the first damaging move breaks it (a finisher spent on it scores no bucket); Pierce no longer affects it. The default playbook now opens each play with a cheap damaging move (Critical Taunt, Kick Out, Frost Bolt, Spread the Floor), and the gate went from 50 to 70 HP. Simulator (smart bot): Normal 37–33, Hard 37–36. A lone finisher each possession now loses 2–31. Watch: the best call changes on only 18% of possessions, so one play may dominate while the Shaman stands.
   - **Shaman rework (Nov 13):** War Drum is automatic (the ram hits +2 while the Shaman stands and isn't Disabled). On each enemy turn the Shaman casts one: Call the Pack when fewer than 4 goblins are on the ram (goblins knocked loose by Strip the Ball still count), otherwise the Barrier for the party's next possession. The cast is shown in the call banner. The Shaman left the horde's called plays (Reinforce removed; passes now come from the Chieftain or Hexer, and a finisher acts alone if no passer is on the floor), and there is no Barrier on possession 1. Simulator: the smart bot wins 53–5 (it takes the Shaman down early, ending the drum, Barrier and reinforcements), while a random caller loses about 24–95. **Watch:** the Shaman now decides the game; it may need more HP, a smaller Call the Pack, or a pre-game Barrier (tried: barely changed the smart bot's result).
   - **Possession builder (Nov 13):** replaces live moves and called plays with one builder. Each possession has four slots (Start, Support, Support, Finish): tap a slot, pick a hero and a move, tap a target. Every helper's buff goes to the finisher wherever it sits (Crit, Pierce, Sure, Split; Armor protects the finisher); buffs don't stack; each hero takes part once; helpers aim at the finisher's target unless aimed elsewhere. A Shot panel shows the collected buffs, the projected damage, takedowns and points, whether it scores a bucket, and how the Barrier, Block and Taunt affect the play; the defenders are listed under it. Saved plays and Suggest fill the slots. The scouted-play rule is gone. Simulator (smart bot, saved plays): Normal 62–18, Hard 53–28; the best call changes on 55–82% of possessions (was 27%).
4. **Playtest with two kinds of friends:** one who plays RPGs and one who only watches the NBA. Measure seconds per possession (target about 20 or less) and ask whether the last possession felt tense.

## Decided

- **Scoring:** open and contested targets; points from shots, takedowns and objectives (see Scoring: the open look).
- **Objectives:** each encounter has one or two objectives (Hold, Break, Bounty) plus the horde's own objective; plays can be built for objectives (see Encounters).
- **Game length:** fixed quarters, 3 party possessions each, 12 in all, each followed by an enemy turn.
- **Playbook:** four plays to start; gold buys a fifth and sixth slot; six is the cap, pending testing.
- **Repeats:** a hero can appear at most twice in a play, never on back-to-back steps.
- **The horde's turn:** minions work its objective automatically; Champions and the boss run one called play. Only the call is shown, not the fallback (watch in playtests).
- **Stats change how well a hero does things, not how much they can do.** The one exception: double-doubles and triple-doubles unlock signature and legendary finishers. This keeps the cognitive load down; revisit after playtests.
- **Touches come from true usage** (FGA + 0.44 × FTA + TOV + AST; see What the box score does).
- **Class kits:** a basic move, three moves, two finishers and two big-night finishers per class (first draft in Moves, finishers and plays). Rogue Strip disables Champions; Ranger Pin works on minions.
- **Defense:** each off-ball hero takes its class's defensive action, scaled by a defensive rating; the Rogue's is Strip the Ball (see Defense).
- **Halftime:** a first-half box score, one horde adjustment (Normal and Hard, milder on Normal), up to two play changes of any kind, locker-room healing; the horde adjusts only at halftime for now (see Halftime).
- **Pre-game:** one active playbook plus a library; the first game's playbook is filled by Suggest Plays; the scouting report shows the horde's full playbook with triggers; the touch budget warns, never blocks (see The Game plan screen).
- **Goblin Horde ram:** the opposing teams' FG% sets its damage.
- **Goblin Horde gate:** when it falls, the goblins score big and enter the city; each goblin on the field then scores every enemy turn (not ones summoned that turn).

## Open questions

- **The box score in detail:** exactly which stat does what. The approach: settle what possessions look like on both sides first, then fit the stats to them.
- **Enemy plays and halftime adjustments** as the core of encounter design.
- **How PP are earned and spent** now.
- **The UI** of the game screen (pre-game is in The Game plan screen).
- **Fallen heroes:** foul trouble (out for a possession or two), or today's knockout?
- **Reserves:** could a reserve check in when a hero runs out of touches? That would use the eight-player roster in battle, but it's held for later.
- **Enemy chains:** does the horde chain buffs (for example a 📣 Floor General passing to other monsters), or only telegraph single actions?

## Related idea: a viewpoint toggle

Separate from Play Calling, and usable in either version of the game: a **Hoops view and a Quest view** of the same game, chosen on first launch ("Coming from the court or the dungeon?") and switchable any time. It only changes descriptions:
- **Hero cards:** "Wizard" vs "Sharpshooter · powered by 3PM."
- **Ability and enemy text:** "Provoke" vs "Draw the double."
- **The battle log** reads as play-by-play.
- **The result screen** shows a box-score recap.
- **The Glossary** gives both explanations.

Buttons, numbers and rules stay the same in both. It's stored per browser, like coach tips, so saves don't change.
- **Horde score button (Nov 13):** the scoreboard shows what the horde will score on its next turn ("+2 ▸") next to the goblins' score, always visible and updated as you build the play. Tapping it opens a popup with the horde's turn line by line and how the horde scores.
- **Cleric rework and goblin waves (Nov 13):** the Cleric now has three enablers (Empower, Read, and the new Guide, whose Guided buff lets the finisher ignore Taunt) and one finisher, Smite: 9 Pierce damage and 5 healing for the most injured hero, with Split adding a second enemy and a second hero. Benediction is gone, and Regroup now ends with Smite. The quarter waves (Q2 and Q3) now show a banner on the possession they land, listing the goblins (and how many went to the ram) and the Champions that arrived.
- **Tappable game terms (Nov 13):** game terms (Split, Sure, Crit, Pierce, Guided, Armor, Taunt, Quick, Barrier, Block, the statuses, War Drum, Call the Pack, bucket, takedown, finisher and the five defenses) are underlined wherever they appear: move cards, the shot panel, replays, the horde popup, enemy cards and the Guide. Tapping one opens its definition, and terms inside a definition can be tapped too. Only a term's first mention in each passage is underlined. The definitions live in `prototypes/play-calling/src/terms.tsx`.
- **Barrier redirect (Nov 15):** the Barrier is no longer a panel over the enemy cards. It's a striped strip in front of the horde, the cards behind it keep a dashed outline, and every card stays readable and tappable for its details. While aiming, any enemy can be tapped and the board labels it "✨ Barrier takes it", the same way Taunt redirects a hit. The builder's slot shows "→ ✨ Barrier (breaks it)" for the move that will hit the wall, and later slots aim past it normally.
- **Play designer matches the builder (Nov 17):** the play designer now uses the possession builder's four slots (Start, Support, Support, Finish), filled in any order: tap a slot, pick a hero (heroes already in the play are greyed out), then a move card. A "Buffs for the finisher" panel shows each helper's buff with ✓ boosts or – wasted on the finisher. The preview against one enemy is unchanged. A saved play keeps its slot order; empty Support slots are skipped.
- **Harder horde, Nov 18 (from a 55–0 playtest on Hard).** Diagnosis: an Elite Warrior's Protect cancelled the horde's only hit each turn, one Strip the Ball stalled the all-or-nothing ram, and nothing punished a stopped finisher. The simulator gained an **expert bot** that runs every saved play and Iso and searches every defense for the one that gives up the fewest points; it reproduced the problem at 59–8 (Hard). Three changes:
  - **Protect never cancels a hit.** It gives Armor at every tier; at Elite it also halves the hit before Armor. (Armor-only was too big a swing on its own: 60–44.)
  - **The ram pushes per goblin.** Each of the first four pushing goblins adds a quarter of the ram's hit, extras add 1, so Strip the Ball slows the ram instead of stopping it.
  - **Points off turnovers.** A finisher swallowed by the Barrier, or with every hit Blocked or evaded, gives the horde 2 on the fast break. The builder warns about it, the horde popup and replay list it, and the box score has a row for it. Play scoring counts it against a play, so the bots avoid it.
  - **Expert bot (Hard / Normal):** 59–8 / 65–9 before, 59–27 / 65–28 after. Smart bot (the four default plays, auto defense): 53–28 / 62–18 before, 60–54 / 63–36 after. Ablation on Hard, each change alone against the expert: Armor-only Protect 60–44, per-goblin ram 59–16, turnovers 59–8 (the expert never turned it over). Choosing the defense well is now worth about 27 points a game.
- **Horde calls as a short list (Nov 21):** the Horde calls panel lists the horde's actions one per row with what each will score, taken from the same projection as the "+N" button, so the numbers follow the play you're building: the ram ("Pound the Gate +3", or "Ram → Gate" under another call), the called strike ("Hexer → Wizard +0"), the Shaman's cast ("Shaman → BARRIER" or PACK), the Chieftain's call, and a turnover's fast break. Tapping a row explains it, e.g. "With three goblins pushing, the ram deals 6 damage to the gate and scores 3 points. The Rogue is pinning one goblin, reducing points by 1." The strip's saving comes from replaying the horde's turn without the strip.
- **Collapsible Horde calls (Nov 21):** the panel's header shows the horde's projected total ("+3") and taps open or closed; collapsed, it's just that line. The choice is remembered. The "+N" button in the scoreboard is gone; its pop-up (the horde's turn and how it scores) opens from "How the horde scores" at the bottom of the open panel.
- **How the horde scores (Nov 21):** the pop-up is now only the rules, written as +2 / +4 / +10 (hit on a hero, takedown, turnover, gate damage, the gate falling, pillage), with no projection of the coming turn; the Horde calls rows already show that. Its link sits in the panel's header beside "HORDE CALLS" while the panel is open.
- **Scoreboard clock (Nov 21):** the quarter reads as a large "Q1" beside its possession pips, with "1 of 12" under the pips; the separate "1 of 12" in the tools row is gone. Each score sits at the inner edge of its half, so the clock is the same distance from both (18px each side).
- **Scoreboard projections (Nov 21):** each side shows its score at the outer edge and, beside the clock, its name (Heroes, Horde) over what it scores if the play you're building runs: "+2" for your possession and "+5" for the horde's turn that follows. The projections hide during replays. The clock is 18px from both labels.
- **Ram panel (Nov 21):** the ram's crew pips are gone from the objectives panel (it now shows the gate, the Shaman bounty and the wagon). The goblin panel has a "🪵 Ram" heading with what the ram hits the gate for and what that scores, e.g. "hits the gate for 6 (3 points)", taken from the same projection as the Horde calls row, so it reflects your play and defense (as the board stands during replays) ("🔥 Pillage" once the gate falls), over the On the ram / Off the ram rows. Its "Finishers score 2…" note is gone (the scoring rules cover it); a Taunt or Block note still appears there when one is up.
- **Compact hero cards (Nov 21):** each card is icon and class name, an HP bar with the number on it in the normal text color over a soft tint, red-tinted under a third ("Bench N" when benched), touches as "🏀 8" (orange at 2 or fewer), and chips: "In play", the defense ("→ Wiz", "→ Hexer", "Heal", "Strip", with the full words on hover and for screen readers) and Armor ("🛡6"). A 🎯 badge marks the hero the horde is aiming at. Player names moved to the hero detail sheet. The row is 88px tall instead of 158, so it fits above the PLAN bar on a 390×844 phone. The builder's and designer's hero pickers use the same name line and vitals.
- **Horde call chains (Nov 21):** the called play's row drops the play's name and reads as helpers passing to an attacker: "Hexer [Hex +3] → **Cutthroat ⚔ Wizard**". Helpers are muted, with their buff in a small tag (Hex +3, Command +3, War Drum +2), like the "+Buff" tags on the builder's slots; the attack is bold with ⚔. A summon (Call the Pack) is now tagged with the caster's id, so the Shaman's row shows "Shaman → PACK" instead of "The horde → PACK".
- **The setup flow (Nov 23):** the prototype now opens with the main game's setup: **Build your roster** (a 2025–26 week, five heroes and 3 reserves under the 180-gold cap, the four auto-draft modes, search, team filter, sort by salary or by class with a "good or better" filter, class chips showing each player's season tier), **Choose your encounter** (every encounter listed; only the Goblin Horde is playable here, the others are marked "Not in this test yet"), **Assign your heroes** (a player per hero with Suggest, swaps between heroes, season tier, rough touches, defense tier and games this week; a player with no game sits out the whole game) and **Pick games** (each game's tier, touches, defense tier, double-double or triple-double special, stat line, and the Champion and goblins it brings; Smart pick and Best tier for each; a preview of the whole horde and the ram). Then the Game plan and the game as before. "Play the sample week" keeps the original fixed week. The choices are remembered between visits.
  - The rules all come from the main game (salaries, season tiers, auto-draft, auto-assign, Smart pick, `buildHorde`), and `prototypes/play-calling/src/setup/buildWeek.ts` turns the choices into the week the engine plays (it rebuilds the fixed week exactly from the same players and games). The page now carries the 2025–26 season, about 1.9 MB.
  - Not carried over, since the prototype is one game rather than a season: chapters and roster moves, gold, ten-day contracts, the Armory and progression, and the main game's difficulty levels (the prototype's Normal and Hard stay on the title screen).
  - **Balance with built rosters** (`ROSTERS=8 npx tsx prototypes/play-calling/scripts/sim.ts`: auto-draft Balance, suggested heroes, Smart pick, weeks 1–8): the expert bot wins 5 of 8 on Normal (average margin +3.8) and 2 of 8 on Hard (−4.4); the smart bot averages +2.1 and −6.9. That's much harder than the sample week (65–28 and 59–27), mainly because cap-built heroes get 24–34 touches a game against the 36 the touch scale was set for (the sample week's stars have more).
  - **Touch scale fix (Nov 23):** the setup screens counted touches at 2.93 true usage per touch (the sample week's calibration) while the game uses 4.7 (the tuning default), so game cards overstated touches by about 60%. They now use the game's scale, and a picked game's touches match the hero card in play. Energy-era pieces still to recalibrate for usage: the touch scale itself, Smart pick and Best tier (they score energy and main-game traits and Fumbles), salaries (priced from class tiers: correlation with usage 0.80, with defense 0.62), and Champion HP.
- **Recalibrated for usage (Nov 23).** Three energy-era pieces are now set for the usage system, measured with the built-roster simulator (`ROSTERS=8 MODES=balance,offense,defense,flexibility npx tsx prototypes/play-calling/scripts/sim.ts`: 32 auto-drafted rosters, weeks 1–8, all four draft modes; `PICKS=main` compares the main game's picks, `PICKW` and `TUNE` try other weights).
  - **Play-calling picks** (`src/setup/picks.ts`, used by the setup screens and the simulator). **Suggest** finds the hero assignment with the best total of class tier, touches and defense, players with a game first. **Smart pick** scores each game on tier, touches, defense and double-double/triple-double, less the Champions (by role and tier), boss and goblins the games bring together. **Most touches for each** replaces "Best tier". Weighing the horde three times heavier than a first guess did best; weighing touches more did worse. Against the main game's energy picks: expert +17.4 vs +8.6 a game on Normal, +5.6 vs +1.4 on Hard.
  - **Touch scale.** Usage per touch is 3.8 (was 4.7): a drafted lineup's picked games total about 136 true usage (median; 116–163 from the 10th to the 90th percentile), so a typical lineup gets about 36 touches (simulated median 38, range 29–50). Saved tuning from before this is dropped, so returning players get the new default.
  - **Champion HP stays at ×1.25.** Swept 1.0–1.55 on built rosters. At 1.25: Normal, the expert wins 27 of 32 (+17.4 a game) and the smart bot (default plays, auto defense) averages +11.7; Hard, the expert wins 21 of 32 (+5.6) and the smart bot +2.0. 1.4 makes Normal tight for casual play (smart +4.8); 1.55 tips Hard into losing (expert −3.7). The sample week, with its high-usage stars, is now easy: 63–25 Normal and 61–29 Hard for the expert.
- **The Crypt, the second encounter (Nov 27).** Chosen in Choose Your Encounter; the horde is built by the main game's rules for the Crypt (`buildHorde(…, 'crypt')`), with skeletons at 1 per 45 opposing points. Same roles as the Goblin Horde, new rules (`content.ts` CRYPT_INFO and CRYPT_PLAYS, the Crypt branches in `engine.ts`):
  - **Fire and holy damage.** Fireball and Meteor are fire. Holy is a Cleric hit or a **Blessed** finisher: any finisher a Cleric pass helped. They destroy the dead for good, touch the Wraith, and holy alone consecrates graves.
  - **Restless Dead.** A weapon kill leaves a **bone pile** that rises next possession with half its HP (9 → 4 → 2, then gone); a skeleton scores its point only when destroyed for good. The Skeletal Archer rises once. The builder says which kills stick ("Destroys 2 of the dead for good") and which don't.
  - **The Ritual** (the objective, in place of the ram and gate): grows each enemy turn by 1 per skeleton and bone pile, +1 while the Wight stands; the horde scores 1 per 4 Ritual points. At 28 it completes: +6, the Lich rises at once (or rises again at half HP, or is restored), and it starts over. Destroying the dead for good sets it back 1, the Necromancer 3. Strip the Ball pins a skeleton away from it; the Warrior can guard the circle (halves the gain).
  - **Wight** (Shaman role): Unholy Vigor feeds the Ritual; casts Raise Dead (every bone pile rises at once at its old HP) or Bone Shield (+2 Armor on the horde through the next possession). The Q1 bounty is the Wight bounty. **Necromancer** (Hexer): Enervate takes a touch and adds 2 to the next hit. **Wraith** (Cutthroat): Intangible (weapon hits pass through, a turnover if that's all the finisher did; a spell or holy hit makes it solid for the possession) and Drain (1 HP from every hero each turn, 2 at Great or better, never the last HP; it heals half). **Bone Giant** (Ogre): Taunt, Armor 3, Bone Harvest (heals 2 when a skeleton crumbles). **Lich** (boss, Q3 or when the Ritual completes): Death Bolt every other turn, 1.5× to the lowest-HP hero ignoring Armor. **Phylactery** (replaces the loot wagon): the Lich takes half damage while it stands; skeletons shield it; breaking it scores 3.
  - **Consecrate the graves:** three open graves each raise a skeleton at the start of every quarter until a holy hit closes them (+3).
  - **UI:** the Ritual meter and the graves and Phylactery in the objectives panel; a Ritual panel with skeletons and bone piles; Horde calls rows for the Ritual, the Wight's cast, Death Bolt and the drain; status chips (Intangible/Solid, Restless, Unholy Vigor, Shielded, Half damage, Holy only); the Crypt's scoring rules; 18 new tappable terms; the Crypt's card and horde preview in setup, with Smart pick weighing the Crypt's horde.
  - **Tuning** (`ROSTERS=8 MODES=balance,offense,defense,flexibility ENC=crypt …/sim.ts`, 32 rosters). First pass: the horde scored 70–130 (Ritual 29–53 points, hits 20–30, hero takedowns 8–16, from drain plus Death Bolt). Changes: Ritual 1 point per 4 (was 2), +6 on completion (was 10), 28 to complete (was 20); drain 1–2 (was 2–4); Death Bolt every other turn even when raised early. Final: Normal, the expert wins 23 of 32 (+10.3 a game) and the smart bot +16.3; Hard, the expert 13 of 32 (−6.7) and the smart bot −0.6. Against the Goblin Horde (+17.4/+11.7 Normal, +5.6/+2.0 Hard) that's slightly harder on average, as the main game rates it. The expert bot does worse than the smart bot here: it chases damage that leaves bone piles, so treat its Crypt numbers as a floor.
- **Sample week by encounter (Nov 27):** the title screen's Sample week panel picks the encounter (Goblin Horde or the Crypt, remembered between visits): the same five heroes and games, with that encounter's horde built from the bundled season (`sampleWeek` in `setup/buildWeek.ts`). The simulator's sample-week mode takes the same choice: `ENC=crypt npx tsx prototypes/play-calling/scripts/sim.ts` (expert 48–70 Normal, 47–85 Hard; smart 61–49, 54–57; the expert bot is a floor in the Crypt).
- **The Crypt, simplified (Nov 27).** One core puzzle (make kills stick with fire or a Blessed finisher, racing the Ritual), and every enemy either feeds it or tests it. Cut: the **Bone Giant** (Taunt, Armor, Bone Harvest) became the **Bone Knight**, a big skeleton that rises once; the **Phylactery**; the Wight's **Bone Shield** (it casts only Raise Dead, when there are piles); the Wraith's **drain** (it keeps Intangible); the **Archer rising** (it keeps Quick); and the **Lich rising again or being restored** (completing the Ritual raises it early the first time, and otherwise just scores). Kept: Restless Dead and bone piles, Blessed, the Ritual, Unholy Vigor and Raise Dead, Enervate, Intangible, Death Bolt, graves.
  - **Re-tuned** (32 built rosters): the cuts made it far too easy (expert +38 a game on Normal, +25 on Hard). The Ritual now scores 1 per 2 points (was 4), completes at 22 (was 28) for +8 (was 6), and the Crypt raises 1 skeleton per 40 opposing points (was 45; now `skeletonPer` in the tuning). Result: Normal, the expert wins 26 of 32 (+13.8 a game) and the smart bot +23.1; Hard, the expert 17 of 32 (−2.4) and the smart bot −3.2. Against the Goblin Horde (+17.4/+11.7 Normal, +5.6/+2.0 Hard), about even on Normal and harder on Hard. On the sample week the expert now beats the smart bot (73–48 Normal, where it lost 48–70 before the cuts), a sign the rules are easier to play well.
- **The Crypt after a playtest (Nov 27).** A Hard sample-week game (67–63) never produced a single bone pile: seven of twelve plays had a Cleric pass, so nearly every finisher was Blessed. The horde's points came mostly from a second-half Ritual flood, driven by the Q3 wave and three never-consecrated graves (9 extra skeletons), with Dark Command and the halftime adjustment on top. (That game ran on saved tuning from before the re-tune; the tuning version now resets saved values when defaults change.) Changes:
  - **Only Guide Blesses.** A finisher it passed to is Guided and, in the Crypt, holy; a Cleric hit is still holy. Holy is now a choice against Empower's Crit or Read's Pierce, so Restless Dead comes into play. The builder confirms "Blessed (Guide)".
  - **The graves are visible:** each grave card says when it next raises a skeleton ("Raises a skeleton in Q2"); Horde calls shows a "🪦 Graves → Q2 +3 💀" row; and the Ritual row's details say what the next quarter adds ("the open graves add 3 skeletons and 5 more arrive").
  - **Halftime in the Crypt** has its own adjustment, "The dead chant louder" (the Ritual grows 1 more a turn, 2 on Hard, when it's below half at halftime); it used to borrow "All hands on the ram".
  - **Re-tuned on both kinds of roster** (sample week and 32 built rosters): 1 skeleton per 37 opposing points (was 40); the Ritual stays at 1 point per 2, 22 to complete, +8. Sample week: Normal expert 71–46, smart 71–51; Hard expert 63–60, smart 67–62 (close, like the playtest). Built rosters: Normal expert 26 of 32 (+15.1), smart +18.7; Hard expert 14 of 32 (−6.8), smart −8.2. About even with the Goblin Horde on Normal, harder on Hard.
- **Play log any time (Nov 27):** a **Log** button on the scoreboard (and Play log in the Menu) opens the game so far with Copy; its header names the encounter, difficulty and score ("after 6 of 12" mid-game, "final" at the end). The possession recap says "Horde +N" instead of "Goblins".
- **Bots that understand the Ritual, and the off-night check (Nov 27).** A 70–42 Hard win built on Hobble → Fireball (six of twelve plays) beat the simulator's prediction by 28: the bots chose plays by what they did that possession and treated a weapon kill like a lasting one. Fire stays: Fireball is the three, and a star shooter carrying the night is the fantasy working.
  - **Play scoring in the Crypt** (`project` in `engine.ts`; also what **Suggest** uses): instead of "crew cleared", it counts what a play does to the Ritual over the next 3 turns: dead that stay down stop feeding it (a bone pile still feeds it, so a weapon kill earns nothing), setbacks now, and closed graves that raise no more skeletons; each Ritual point is worth 1/2 point plus its share of the +8 completion. A 1- or 2-turn look-ahead did worse on the off night.
  - **Built rosters** with the Ritual-aware bots, rules unchanged: Normal, the expert wins 30 of 32 (+18.3), the smart bot +12.0; Hard, the expert 18 of 32 (+0.5), the smart bot −4.8. That's level with the Goblin Horde on Normal (+17.4/+11.7) and slightly harder on Hard (+5.6/+2.0), so no re-tune.
  - **Off-night check** (`OFFNIGHT=wizard`: the sample week's Wizard on a Cold night with 60% of the usage). Goblin Horde, smart bot: 52–47 Normal, 52–49 Hard (the expert bot collapses to 26–88 there, a bot quirk). Crypt: expert 42–82 and 36–92, smart 47–79 and 30–87 (old bots: as bad or worse, up to 38–143). The Crypt without a hot shooter is a different, much harder encounter: nothing else in the kit clears three or four skeletons at once, and adding a Guide play ("Light the Way", Guide → Aimed Shot, now in the library) didn't change it.

- **More ways to win, and three plans per encounter (Nov 27).** Fireball stays as it is; the other heroes got stronger answers instead.
  - **Moves:**
    - **Aimed Shot** is now 18 Pierce, the biggest single hit.
    - **Double Strike** hits two enemies for 10 each and Marks both, to set up takedowns.
    - **Backstab** does 9 damage, and ×2.5 and Sure against a Taunted or Disabled target.
    - **Smite in the Crypt:** holy damage is ×1.5 against the dead, and a kill arcs to the next skeleton, up to 3.
    - **Sanctuary** (8 damage) freezes the horde's objective for this enemy turn and the next, and gives every hero Armor +3.
    - New library plays: Light the Way (Guide → Aimed Shot), Double Team (Screen → Double Strike), Twin Smite (Hobble → Smite) and Holy Flurry (Guide → Flurry).
  - **Plans** (`PLANS` in `content.ts`; `STRATEGY=<id>` in `sim.ts`; `PLAYBOOK=a,b,c,d` tries any book). The first drafts were single-minded, and every one lost on built rosters. A plan that never clears the crew can't stop the ram, and a book that leaves a hero out runs dry and falls back on Isos. Hunt Champions lost 52–81 on the sample week; Decapitation let the Ritual score 143.
  - **The search** (`scripts/books.ts`): the smart bot played every four-play book that uses all five heroes, on the sample week, then the best on 32 built rosters (`EXCLUDE=` leaves plays out; `BENCH=` keeps heroes off the ball). The plans were picked from those results.
  - **Smart bot results** (32 built rosters, average margin, Normal / Hard; the expert bot is in brackets):

    | Encounter | Plan | Margin | Result |
    | --- | --- | --- | --- |
    | Goblin Horde | Default book | +14.7 / +7.4 | |
    | Goblin Horde | Clear the Ram (Kick Out, Shut It Down, Regroup, Twin Smite) | +13.3 / +1.1 (+18.3 / +9.6) | The only good book without Critical Taunt |
    | Goblin Horde | Hunt Champions (Critical Taunt, Kick Out, Shut It Down, Double Team) | +22.3 / +9.9 (+27.2 / +16.3) | |
    | Goblin Horde | Lockdown (Warrior and Rogue only defend) | −7.8 / −21.5 (−2.8 / −16.5) | Defending isn't worth two heroes' touches |
    | Crypt | Default book | +18.3 / +5.8 | |
    | Crypt | Fire Volume (Critical Taunt, Kick Out, Shut It Down, Spread the Floor) | +21.8 / +4.9 (+27.8 / +20.3) | |
    | Crypt | Holy Chain (Critical Taunt, Shut It Down, Twin Smite, Holy Flurry) | +30.8 / +13.6 (+39.8 / +26.0) | Best plan; the Cleric scores 29.5 a game |
    | Crypt | Champion Race (Critical Taunt, Kick Out, Pick and Pop, Double Team) | +18.8 / +3.4 (+26.4 / +18.2) | |

    The best book found in both encounters is Critical Taunt, Kick Out, Shut It Down, Twin Smite: +22.7 / +15.7 in the Goblin Horde and +31.5 / +19.7 in the Crypt.
  - **Cold shooter, answered:** on the sample week with a cold Wizard (smart bot), the default book loses 52–76 on Normal and 50–86 on Hard. Holy Chain wins 56–28 and 56–46.
  - **Open:**
    - Critical Taunt is in five of the six plans. With Backstab ×2.5 against a Taunt, the Rogue scores 22–29 a game in every book that has it.
    - Defending can't yet beat scoring (see Stops score in the backlog).
    - An untended Ritual runs away.
  - The **Play Calling Strategy Tracker** artifact tracks these plans and the ideas to come back to.
- **Stops and fast breaks (Nov 28).** A horde hit still scores a flat +2 if it does any damage. Defense pays off only by holding a hit to nothing, a **stop**, so the player still asks one question per hit: stopped or not. No hero can stop a full hit alone; a stop takes two pieces that fit the situation.
  - **Help Defense:** Protect's Armor is 8 × the Warrior's defense tier (cold 6 … elite 12), up from 4 ×. The Elite Warrior no longer halves the hit, which had made Protect plus Close Out close to a sure stop. A Champion hits for about 15–20, so Protect alone never stops one; with Close Out's half it usually does.
  - **The Steal:** off the ball, the Rogue can steal from a Champion instead of Strip the Ball. The Champion has to be Slowed (Close Out, Slam) or Exposed (Mark, Double Strike, Read), and then it drops out of the horde's play. The setup can come from defense (Close Out) or from offense (a Mark in the play).
  - **Spacing passes Quick:** the finisher dodges the first horde hit that turn.
  - **Fast break:** a stop gives the next finisher Crit (Sure too if it already has Crit).
  - The box score's stops now count stops, credited to the defenders who made them. The defense picker offers Strip or Steal for the Rogue. The glossary adds Stop, Fast break and Steal. `TUNING_VERSION` is 5 (`protectArmor` in the tuning).
  - **Stop rates** (`scripts/stops.ts`, smart bot, default book, 32 built rosters):
    - Goblin Horde: 18% of hits, 2.0 a game, before; 30% and 3.2 a game after.
    - Crypt: 9% before; 13% and 1.6 a game after.
    - Protect alone, Ward alone and Close Out alone: 0%.
    - Protect + Close Out: 86% (Goblin Horde) and 68% (Crypt).
    - A Steal always stops.
    - Ward never contributes. Its Armor (4 ×) plus Close Out doesn't reach 0.

    Protect at 6 lost ground: margins dropped about 8, because removing the Elite halving cost the shooter HP. At 10, Protect + Close Out became a sure stop.
  - **Plans, before → after** (smart bot, Normal / Hard):
    - Goblin Horde:
      - Default book: +14.7 / +7.4 → +15.3 / +9.3.
      - Clear the Ram: +13.3 / +1.1 → +18.2 / +9.3, with 3.7 stops a game.
      - Hunt Champions: +22.3 / +9.9 → +23.5 / +14.8.
      - Lockdown: −7.8 / −21.5 → −1.7 / −12.4. The expert bot goes from −2.8 / −16.5 to +5.5 / −1.9.
    - Crypt:
      - Default book: +18.3 / +5.8 → +22.2 / +7.3.
      - Fire Volume: +21.6 / +7.8.
      - Holy Chain: +31.0 / +13.4.
      - Champion Race: +21.8 / +5.2.

    The expert bot's Goblin Horde margins rose 5–9 a game, so difficulty needs a re-tune before shipping to friends.
- **Ward fixed, and Quick checked (Nov 28).**
  - **Ward** now gives Armor of 8 × the Wizard's defense tier (was 4 ×), the same as Protect. Automatic defense puts it on the horde's target even when the Warrior protects that hero.
  - It still never stops a full hit alone. With Close Out it stops 17% (Goblin Horde) and 20% (Crypt) of hits, and stacked with Protect 30% (Crypt). Sitting the shooter now buys stops.
  - Stops a game: Goblin Horde 3.4, Crypt 2.0.
  - A **Blink** version (Ward makes its ally Quick) was rejected. It is a sure stop from one defender: half of all hits stopped, 5.3 a game.
  - **Spacing's Quick is rare:** smart bot, 32 built rosters, books built around Spacing. The Crypt had 0 dodges, and the Goblin Horde had 14 in 64 games. A Quick finisher is rarely the hero the horde goes after that turn.
  - The horde now has an answer anyway: **Hex** (Enervate in the Crypt) takes a hero's Quick away. That cut the Goblin Horde's 14 dodges to 4. It mirrors the party's own answers to the horde's Quick (a Slow, or a cheap hit first).
  - **Plans** (smart bot, Normal / Hard; expert bot in brackets):

    | Encounter | Plan | Margin |
    | --- | --- | --- |
    | Goblin Horde | Default book | +17.7 / +10.8 (+39.8 / +28.9) |
    | Goblin Horde | Clear the Ram | +21.5 / +12.3 (+27.6 / +21.2) |
    | Goblin Horde | Hunt Champions | +24.8 / +19.4 (+34.0 / +27.9) |
    | Goblin Horde | Lockdown | −1.7 / −11.6 (+5.9 / −1.3) |
    | Crypt | Default book | +23.5 / +11.5 (+46.6 / +36.3) |
    | Crypt | Fire Volume | +23.0 / +9.2 (+33.4 / +23.8) |
    | Crypt | Holy Chain | +39.6 / +20.7 (+47.8 / +31.1) |
    | Crypt | Champion Race | +23.3 / +7.7 (+33.1 / +22.2) |

    Holy Chain gained the most (+9 and +7), because its Wizard is off the ball most possessions. Both encounters are now clearly too easy and need a difficulty re-tune.
- **Difficulty re-tuned (Nov 28).** Target: the smart bot with the default playbook about +12 on Normal and +2 on Hard on the 32 built rosters, as at the last calibration, with the expert bot still winning most games. Horde damage stays as it is, so stop rates hold.
  - Champion HP alone (×1.5) hit that target but squeezed out the books without Critical Taunt: Clear the Ram fell to +8.2 / −15.9. So the tuning splits the pressure between Champion HP and each objective:
    - Champion HP ×1.45 (was 1.25).
    - Gate HP 60 (was 70).
    - In the Crypt, 1 skeleton per 35 opposing points (was 37).
    - Hard stays at ×1.12 on Champions, now `hardMult` in the tuning.
    - `TUNING_VERSION` 6.
  - **Results** (Normal / Hard; expert bot in brackets):

    | Encounter | Plan | Smart bot | Expert bot |
    | --- | --- | --- | --- |
    | Goblin Horde | Default book | +12.6 / +0.8 | +32.1 / +16.7 |
    | Goblin Horde | Hunt Champions | +18.5 / +6.3 | +27.9 / +12.7 |
    | Goblin Horde | Clear the Ram | +10.1 / −7.3 | +17.3 / +1.8 |
    | Goblin Horde | Lockdown | −10.3 / −18.7 | +1.7 / −6.5 |
    | Crypt | Default book | +18.0 / −3.8 | +36.3 / +23.7 |
    | Crypt | Holy Chain | +22.8 / +3.7 | +30.1 / +14.7 |
    | Crypt | Fire Volume | +17.0 / −4.1 | +27.6 / +16.2 |
    | Crypt | Champion Race | +15.9 / −6.7 | +27.1 / +15.8 |
  - **Sample week:**
    - Goblin Horde: expert 65–34 and 58–38, smart 63–49 and 58–44.
    - Crypt: expert 62–18 and 56–66, smart 55–38 and 52–81.
  - **Off night** (cold Wizard):
    - Goblin Horde, smart bot: 50–43 on Normal, 52–78 on Hard.
    - Crypt, default book: 52–56 and 50–126. The Ritual runs away, the open item in the backlog.
    - Crypt, Holy Chain: 62–33 and 56–42, so Holy Chain is still the answer to a cold shooter.
- **Difficulty without extra HP (Nov 28).** Extra Champion HP makes takedowns slower, and takedowns are the fun part. So the horde scores more instead. Three options were compared from the old tuning (Champion HP ×1.25, gate 70, 37 points a skeleton), each tuned toward the same target. Columns are the smart bot's default book, Normal / Hard, then the share of close games (within 8 points) and the party's takedown points a game:

  | Option | Goblin Horde | Crypt |
  | --- | --- | --- |
  | HP re-tune (×1.45, gate 60, 35 a skeleton) | +12.6 / +0.8, 38% close, 28.0 | +18.0 / −3.8, 11% close, 40.9 |
  | **A: the objective's push (+1 each turn the ram hits or the Ritual grows) and Champion hits score 3 on Hard (no extra HP on Hard)** | **+11.3 / +2.9, 44% close, 28.6** | **+14.6 / +0.2, 39% close, 42.7** |
  | B: Champions come back once at half HP | 4 possessions later, with a faster Ritual: +12.2 / −3.4, 14% close | +19.3 / +7.8, 13% close |
  | C: takedowns worth 3 (boss 6) | +13.5 / +6.8, 28% close | +17.6 / +7.9, 20% close |

  - **A is the default now.** It hits the target, has the most close games, and leaves takedowns as fast as before. It also keeps the plans closer: Clear the Ram is +14.0 / +6.3, where the HP re-tune left it at +10.1 / −7.3.
  - **B** is inconsistent. It's much harder in the Goblin Horde, where every returning Champion is another hitter, and easier in the Crypt, where it's more takedowns to score. Its plans scatter.
  - **C** works, but games stay lopsided.
  - Tuning: `pushPoints` 1, `hardHitPoints` 3, `hardMult` 1 (Hard no longer scales Champion HP or damage), `championHp` 1.25, `gateHp` 70, `skeletonPer` 37. `TUNING_VERSION` 7.
  - The scoring explainers, the ram and Ritual projections and the title screen's difficulty note say how it works.
  - **Plans** (Normal / Hard; expert bot in brackets):

    | Encounter | Plan | Margin |
    | --- | --- | --- |
    | Goblin Horde | Default book | +11.3 / +2.9 (+32.5 / +27.5) |
    | Goblin Horde | Clear the Ram | +14.0 / +6.3 (+19.4 / +12.8) |
    | Goblin Horde | Hunt Champions | +17.5 / +10.3 (+27.2 / +22.5) |
    | Goblin Horde | Lockdown | −9.2 / −18.5 (−1.8 / −10.6) |
    | Crypt | Default book | +14.6 / +0.3 (+37.0 / +26.5) |
    | Crypt | Fire Volume | +13.7 / −0.9 (+24.1 / +13.7) |
    | Crypt | Holy Chain | +29.9 / +19.5 (+38.2 / +29.8) |
    | Crypt | Champion Race | +14.5 / +0.2 (+23.8 / +13.0) |

    Holy Chain is the outlier now.
  - **Sample week:**
    - Goblin Horde: expert 67–53 and 67–61, smart 61–56 and 61–67.
    - Crypt: expert 62–29 and 62–36, smart 62–51 and 62–66.
  - **Off night** (cold Wizard):
    - Goblin Horde, smart bot: 60–49 and 60–58.
    - Crypt, default book: 54–90 and 54–96, the runaway Ritual.
    - Crypt, Holy Chain: 62–36 and 62–52.
- **The circle holds six (Nov 28).** The runaway Ritual came from the crowd: every skeleton and bone pile fed it 1 a turn with no limit, so the horde's points grew with the number of dead. On a cold-Wizard night the second-half waves and open graves brought 10 skeletons, the Ritual grew 10 a turn and completed every other turn, and it scored 61 of the horde's 96.
  - Now at most six dead feed the Ritual at once; the rest wait their turn. The Ritual panel says "6 of 10 feeding: the circle holds 6", and the explainers and glossary say the same.
  - To keep the Crypt's pressure, Unholy Vigor is +2 (was +1) and the Crypt raises one skeleton per 33 opposing points (was 37).
  - **Levers kept in the tuning,** for tuning an encounter's difficulty without HP:
    - `ritualCap` (6): the circle's limit.
    - `ritualStep` (0): each completion raises the next threshold. It barely mattered in tests, because the completions follow the crowd.
    - `vigor` (2).
    - `ramCap` (6): the ram's crew limit, the same rule as before, now a lever.
  - **Compared on the built rosters** (smart bot, default book, Normal / Hard), with the off night (sample week, cold Wizard):

    | Option | Built rosters | Off night |
    | --- | --- | --- |
    | No limit | +14.6 / +0.3 | 54–90 / 54–96 |
    | Rising threshold +8 | +14.9 / +0.6 | 54–90 / 54–88 |
    | Limit 6 | +18.1 / +4.4 | 60–71 / 61–84 |
    | Limit 5 | +21.6 / +8.7 | 60–59 / 61–72 |
    | **Limit 6, Vigor +2, a skeleton per 33** | **+14.7 / +1.9** | **60–72 / 58–82** |
  - **Results** (Normal / Hard; expert bot in brackets):
    - Crypt, default book: +15.0 / +2.2 (+32.4 / +21.0).
    - Fire Volume: +12.2 / −1.3 (+17.8 / +8.6).
    - Holy Chain: +23.8 / +13.3 (+31.8 / +24.2), its lead roughly halved.
    - Champion Race: +14.4 / +1.6 (+17.5 / +7.7).
    - The Goblin Horde is unchanged.
    - Sample week, Crypt: expert 62–37 and 62–48, smart 60–53 and 60–64.
    - Off night with Holy Chain: 63–50 and 63–58.
- **The Crypt reworked: the Necromancer's transformation (Nov 28).** The encounter now tells one story. The Necromancer is turning himself into a Lich, and the heroes either stop the ritual before halftime or face the Lich after it.
  - **The ritual:** scores a flat 2 each enemy turn until halftime (`ritualClock`), 1 more while the Wight stands (Unholy Vigor, `vigor`). The Warrior guarding the circle halves it. There's no meter and no crowd scaling, so it can't run away. The circle limit, `ritualStep`, the meter's settings and the setbacks for destroying the dead are gone.
  - **The ward:** the Necromancer never attacks, and he can't be hit while 3 or more skeletons stand (`wardMin`). Bone piles don't count, and neither do skeletons Strip the Ball pinned (they're out for the next possession), so fire, holy kills and the Rogue open the way.
    - The skeletons all stand guard from the start: 1 per 60 opposing points (`skeletonPer`), about 9.
    - Each open grave raises one more every enemy turn while the ritual lasts, so closing the graves comes first.
    - The board shows "🛡 Warded (n)", and the Necromancer can't be picked as a target while warded.
  - **Stopping the ritual:** take him down before halftime for a bounty (+3, `necroBounty`). The ritual breaks and the graves go quiet. His soul flees into the phylactery and he rises next possession as the **Wraith**: Intangible, a hitter. Destroyed, it re-forms 2 possessions later at half HP (`wraithReform`) while the phylactery stands.
  - **The Lich:** a Necromancer still standing at halftime becomes the Lich. It has a Death Bolt every turn (1.5× its hit to the lowest-HP hero, ignoring Armor), 2.5× the boss's HP (`lichHp`; one Backstab was killing it before it ever acted), and it's worth 12 (`lichPoints`).
  - **The phylactery:** on the field from the start, holy damage only, 30 HP, worth 4. While it stands the Lich takes half damage and the Wraith keeps re-forming.
  - **The cast:** the Wraith's old Champion slot (the steals leader) is now the **Ghoul**, whose Paralyzing Claws take a touch, the old Enervate. The weakest of the Necromancer's creations is there from the start, the rest arrive in Q2, and no new skeletons arrive in waves.
  - **Suggested plays:** the Crypt's are Critical Taunt, Kick Out, Shut It Down and Twin Smite (`CRYPT_PLAYBOOK`), because the general ones have no holy damage to close a grave.
  - **Plans** (smart bot on 32 built rosters, Normal / Hard; expert bot in brackets):

    | Plan | Margin | Notes |
    | --- | --- | --- |
    | Stop the Ritual (Critical Taunt, Kick Out, Shut It Down, Twin Smite) | +17.8 / +6.4 (+25.9 / +16.7) | Breaks the ritual in 34% of games |
    | Face the Lich (Critical Taunt, Crack the Shell, Spread the Floor, Light the Way) | +12.0 / +1.3 (+20.0 / +13.4) | Never breaks it |
    | Fire Volume (no holy) | +9.2 / −3.8 (+24.2 / +12.8) | |
    | The general default playbook | +6.6 / −7.0 | No holy damage |

    Close games run 20–52%.
  - **Sample week:** expert 64–44 and 64–55, smart 55–48 and 55–58. With a cold Wizard, the smart bot loses 49–60 and 49–72.
  - **Tuning path:** a guard of 17 never broke (the graves refill it), so the guard went to about 9. Lich HP ×2.5 and the clock at 2 kept both paths viable. A bounty of 3 instead of 6 narrowed the gap between them.
- **Double-team removed (Nov 28).** The halftime "Double the star" (the top scorer's first hit each possession smothered unless Sure) was too obscure: a playtest's Guide → Aimed Shot on the phylactery turned over with no visible reason. The horde now protects the lead when it's ahead, the Goblin Horde puts all hands on the ram, and otherwise it digs in (every Champion Armor +1). Halftime adjustments are an open question in [action-items.md](action-items.md).
- **The Wraith's Wail (Nov 28).** A playtest broke the ritual just before halftime and coasted (59–25). Over the built rosters, the second half after a break went 23.9–6.0, against 21.7–33.0 when the Lich rose: breaking the ritual took away nearly all the horde's scoring.
  - The Wraith now **Wails** every enemy turn: half its hit (`wailMult` 0.5) on the lowest-HP hero, ignoring Armor. It's the horde's second way to score, beside its called play. The Wraith no longer joins the horde's plays.
  - Its full hit took Stop the Ritual from +19.3 / +9.6 to +7.7 / −4.1, so it's half.
  - **Results** (smart bot, Normal / Hard): Stop the Ritual +14.3 / +3.0, Face the Lich +11.8 / +1.4. The second half after a break is now 23.2–18.9.
- **Defense by count (Nov 28).** Five different off-ball effects (Protect, Ward, Close Out, the Steal, Strip the Ball, plus Triage) were one more thing to track. Defense is now the number of heroes off the ball.
  - Each one adds `stopBase` (12%) × its defensive tier to the chance of stopping the horde's called play, up to `stopCap` (60%): about 9% for a cold defender, 18% for an elite one. A stop shows up as a steal (Rogue or Ranger leading) or a block.
  - A stop cancels the whole play and still gives the next finisher Crit (the fast break). The ram, the ritual, the Death Bolt and the Wail can't be stopped.
  - **The roll:** one per possession, seeded by the week, encounter, difficulty and possession number, so a timeout replays the same result. Previews don't roll; Horde calls shows the play "if it lands", with a "N% stop" badge and who is back.
  - **The bots** add the chance × what the horde's play would score when they pick a play, so shorter plays get credit for leaving heroes back.
  - **Removed:** Manual defense and the defense picker, Armor from defenders, guarding the gate or circle, and Strip the Ball's effect on the objective. Hero cards say "On D"; hero sheets say what each hero adds.
  - **Re-tune** (enemy HP down where possible):
    - Champion HP ×1.0 (was 1.25).
    - The ram scores 1 per 3 gate damage, with no extra +1 a turn (Strip the Ball and the gate brace had been holding it to about half).
    - The ritual scores 3 a turn, 4 on Hard (`hardClock`).
    - The Death Bolt is 1.25× the Lich's hit (`boltMult`).
    - The Lich is worth 8 (was 12) and has 3× the base HP (2.5× of a 1.25 base before, so slightly less HP than it had).
  - **Face the Lich** has a new playbook, found by the search: Critical Taunt, Shut It Down, Pick and Pop, Light the Way. The old one fell to −2.0 / −12.1.
  - **Results** (smart bot on 32 built rosters, Normal / Hard):

    | Encounter | Plan | Margin |
    | --- | --- | --- |
    | Goblin Horde | Default book | +14.3 / +3.5 |
    | Goblin Horde | Clear the Ram | +13.3 / +0.8 |
    | Goblin Horde | Hunt Champions | +22.8 / +13.7 |
    | Goblin Horde | Lockdown | +1.3 / −13.0 (was −9.2 / −18.5) |
    | Crypt | Stop the Ritual | +11.8 / +3.0 |
    | Crypt | Face the Lich | +14.6 / +6.8 |
    | Crypt | Fire Volume (no holy) | −2.7 / −21.4 |

    Close games run 16–45%.
  - **Sample week:** Goblin Horde smart 57–49 and 66–49; Crypt smart 64–50 and 69–56.
- **The Shambling Mass, the Death Knight, and hits that score rather than kill (Nov 28).** A Hard playtest (60–44) found every hit aimed at the Wizard was a one-shot, so protecting him crowded out the ritual, and the second half was the Lich alone once the first-half Champions were down. The Bone Knight's skeleton toss also copied the Ogre's goblin toss.
  - **The Shambling Mass** replaces the Bone Knight (the rebounder's role: it gathers the loose bones). It's there from the start with half its Champion's hit (`massStart` 0.5), and every enemy turn it absorbs a standing skeleton: its hit grows by 4 (`massGrowth`) and the Necromancer loses a guard. Disabled, it doesn't feed. It starts as a scoring threat, becomes a takedown threat after about four turns, and can open the Necromancer. The Crypt's Bone Toss play is gone. The Horde calls panel shows its next meal ("hit → 12") and its card shows what it has absorbed.
  - **The Death Knight** replaces the Skeletal Archer (the second scorer's role: the Lich's No. 2). It arrives at halftime on either path and leads the horde's plays, with the Lich's Dark Command. On first try the bots took it down on its first possession in 21 of 32 games, before it ever struck (0.2 strikes a game), so it's bound to the phylactery like the Lich: half damage while it stands. Now it lives about 4 possessions, with 1.4 strikes and 1.6 stopped plays a game.
  - **Horde damage ×0.75** (`hordeDamage`), in both encounters. A landed called hit took a hero down 39–41% of the time in the Crypt and 56–57% in the Goblin Horde; now 24–27% and 37–40%. The Death Bolt and the Wail still take a hero down about 35% of the time (they aim at the lowest-HP hero every turn).
  - **The Wraith:** a re-formed Wraith is worth nothing (each re-form had been a cheap repeat takedown), it re-forms the next possession (`wraithReform` 1), and the Wail is ¾ of its hit (`wailMult`). Before this, the second half after a break went 25–14 to the party.
  - **Re-tune:** the ritual scores 4 a turn (5 on Hard); the Goblin Horde's ram scores 1 per 2 gate damage (was 3). `TUNING_VERSION` 11. With the Mass, breaking the ritual got much easier (Stop the Ritual +20.4 / +15.3 before the re-tune, breaking it in 55% of games), and Fire Volume became viable, because the Mass eats the guard that fire couldn't reach.
  - **Results** (smart bot on 32 built rosters, Normal / Hard; expert bot in brackets):

    | Encounter | Plan | Before | After |
    | --- | --- | --- | --- |
    | Goblin Horde | Default book | +14.3 / +3.5 | +14.8 / −0.1 (+32.7 / +24.0) |
    | Goblin Horde | Clear the Ram | +13.3 / +0.8 | +10.3 / +1.4 (+13.0 / +2.7) |
    | Goblin Horde | Hunt Champions | +22.8 / +13.7 | +27.8 / +14.8 (+27.3 / +17.2) |
    | Goblin Horde | Lockdown | +1.3 / −13.0 | −2.0 / −18.5 (+2.0 / −9.6) |
    | Crypt | Stop the Ritual (suggested) | +11.8 / +3.0 | +12.6 / +6.4 (+13.6 / +9.9), breaks the ritual in 55% |
    | Crypt | Face the Lich | +14.6 / +6.8 | +15.6 / −1.5 (+13.3 / −2.8) |
    | Crypt | Fire Volume (no holy) | −2.7 / −21.4 | +13.7 / −1.4 (+9.1 / −4.4) |

    Close games run 30–41% in the Crypt.
  - **Sample week:** Goblin Horde smart 59–45 and 61–47; Crypt smart 70–44 and 67–55. With a cold Wizard: Goblin Horde 54–50 and 52–51; the Crypt's suggested book never uses the Wizard on the sample week, so the off night doesn't change it.
  - **Also tried:** a full-strength Wail, a faster Wraith alone, and a ward of 2 skeletons. None closed the Hard gap for Stop the Ritual, which came from the first half (breaking the ritual cuts its clock short); Hard's extra ritual point did.
- **Horde calls tell scoring from effects (Nov 28).** Rows that don't score (the Shambling Mass's "+4 damage", the graves' "+3 💀", Barrier, Pack, Raise Dead) are in gold (`--effect`), apart from the horde's points in pink; both clear 5.6:1 contrast on the panel in light and dark. The builder's FINISH slot says "+Crit · fast break" when a stop has set one up.
- **Fresh dice and the mercy rule (Nov 28).** Two Hard playtests on the sample week stopped 4 of the horde's first 5 plays. The stop code was right: every result matched its roll and chance, and the rolls are uniform. But the seed came only from the week, encounter, difficulty and possession, so every Hard sample-week game rolled the same dice, and this week's rolls on P2–P5 are 0.13, 0.43, 0.10 and 0.05. The app now salts each game's seed at tip-off (a timeout still replays the same roll); the simulators keep their fixed seeds.
  - **Mercy rule:** when the heroes clear the board (no enemy standing, none due to arrive, no Wraith waiting to re-form, no bone pile waiting to rise), the game ends. Both playtests had cleared it by P9. The final screen and the log header say so. It may become a second-half floor later. Over 32 built rosters the smart bot triggers it in 1 game in the Crypt and none in the Goblin Horde, so margins don't change.
  - **Phylactery HP, measured, not changed:** a Smite hits it for 12 on the sample week (Crit 18) and 14 on the median built roster (Crit 20, 9–14 across rosters); a Blessed Aimed Shot (Light the Way) for 23 (35) and 27 (41). Both playtests broke it with a plain Smite split plus a fast-break Crit split: 12 + 18 = 30. Touches to break it with Smites (plain / with one Crit):

    | Phylactery HP | Sample week | Median built roster | Crypt plans, smart bot (Normal / Hard): Stop the Ritual · Face the Lich · Fire Volume |
    | --- | --- | --- | --- |
    | 30 (now) | 3 / 2 | 3 / 2 | +12.6 / +6.4 · +15.6 / −1.5 · +13.7 / −1.4 |
    | 40 | 4 / 3 | 3 / 3 | +11.9 / +5.7 · +13.5 / −2.1 · +13.7 / −1.4 |
    | 45 | 4 / 4 | 4 / 3 | +11.9 / +5.1 · +9.3 / −5.2 · +13.7 / −1.4 |
- **Phylactery 40 and a 4th grave (Nov 28).** A third playtest (63–36, mercy rule after 9) had average defense (2 stops where 2.0 were expected) but broke the phylactery with the same Smite split plus Crit split (12 + 18 = 30), took the Necromancer at P6 with no Wraith, and left the horde no one to run a play from P5 on. The phylactery now has 40 HP and four graves start open (`graves`, a new tuning setting). `TUNING_VERSION` 12.
  - **Results** (smart bot, 32 built rosters, Normal / Hard; expert bot in brackets):

    | Plan | Before | After | Hard games: Lich / Wraith |
    | --- | --- | --- | --- |
    | Stop the Ritual (suggested) | +12.6 / +6.4 | +11.6 / +3.8 (+12.6 / +3.0) | 78% / 22% (was 38% / 63%) |
    | Face the Lich | +15.6 / −1.5 | +13.5 / −2.0 (+11.0 / −4.2) | 100% Lich |
    | Fire Volume (no holy) | +13.7 / −1.4 | +5.3 / −8.2 (+2.5 / −12.6) | 100% Lich |
    | A Grave Cleaner book (Critical Taunt, Kick Out, Spacing → Smite, Shut It Down) | +13.6 / +8.7 | +15.6 / +2.0 | 50% / 50% (was 3% / 97%) |

  - Fewer starting skeletons alongside the 4th grave was measured and rejected: it undid most of the grave's effect (the Grave Cleaner book back to +8.9 on Hard, the Wraith in 84%).
  - **Fire Volume** can't close graves, so the 4th grave hits it hardest. Open: whether fire should get a way past the graves.
  - **Sample week** (smart bot): Stop the Ritual 62–60 and 69–61; Face the Lich 50–42 and 51–59.
- **Sanctuary in the Crypt, and the Death Bolt in Horde calls (Nov 28).** A playtest used Sanctuary on P6: it froze that turn's ritual (+5 saved), but halftime came next and its second turn froze a ritual that was already over. In the Crypt, once the ritual is over, Sanctuary now keeps the Lich's Death Bolt or the Wraith's Wail from the heroes instead ("Sanctuary holds: the Lich's Death Bolt can't reach the heroes this turn"). In Horde calls the Death Bolt (and Wail) always get their own row: the Lich's Dark Command had pulled its bolt into the called play's row (+10 for one row); a helper's pass now reads "Setup:" rather than "If it lands:"; and the Ritual row goes away once the ritual is over.
- **Phylactery back to 30, and Horde calls follow your play (Nov 28).** After one game at 40 HP (the Wraith rose and the phylactery stood into the second half), the user set it back to 30 to try four graves alone. Smart bot, 32 built rosters: Stop the Ritual +11.7 / +4.0 (expert +12.8 / +3.0), Face the Lich +15.7 / −1.3 (+13.3 / −2.8), Fire Volume +5.3 / −8.2 (+2.5 / −12.6). In Horde calls, the called play's target now comes from the projection of the play you're building, so a Provoke on its hitter shows "⚔ Warrior"; the Death Bolt and Wail rows name their target too, and the hero card's 🎯 follows the same target.
- **Bots that prepare for the Lich (Nov 29).** Five Hard games on the sample week: the user won by 20–23 breaking the ritual and 24–38 facing the Lich, where the smart bot managed +6 and +5. The bots chose each play from a one-possession score that ignored phylactery damage short of a break and always credited skeletons and graves, so they never prepared for the Lich. Crypt plans now carry a bot path: on the Lich path, phylactery damage counts toward the 6 its break is worth and the guard and graves count only as takedowns.
  - **Smart bot, 32 built rosters, Normal / Hard:** Face the Lich +15.7 / −1.3 → **+20.8 / +10.3**. The user's book (Critical Taunt, Kick Out, Twin Smite, Double Trouble: Spacing → Empower → Aimed Shot) facing the Lich +20.7 / +5.6, breaking the ritual +10.8 / −0.5. Stop the Ritual unchanged (+11.7 / +4.0). Fire Volume stays on the break scoring: it can't touch the phylactery, and the Lich path made it worse (+2.7 / −12.6).
  - **On the sample week (Hard)** the smart bot with the user's book now gets 69–51 facing the Lich (the user: +24, +38) and 68–62 breaking it (the user: +20, +23). A per-HP phylactery value on the break path didn't teach the bots the user's line (the phylactery first, then the Necromancer): at 10 points they stopped breaking the ritual (2% of games) and drifted onto the Lich path. That line needs planning across possessions.
  - **What it means:** the Lich path is the strongest Crypt plan, as the user found, and bot margins understate a skilled player by 10–30 points on Hard.
- **Two ideas measured against the Lich-path bots (Nov 29), both off by default:** open graves feed the ritual (`graveRitual`: points per open grave each turn, rounded down) and skeletons guard the phylactery (`phylWard`: it can't be hit while that many stand; `phylWardAlways` from the start, otherwise only after the ritual). Smart bot, 32 built rosters, Normal / Hard; each plan on its own bot path:

  | Option | Face the Lich | Your book, Lich | Stop the Ritual | Your book, break | Fire Volume |
  | --- | --- | --- | --- | --- | --- |
  | Neither (now) | +20.8 / +10.3 | +20.7 / +5.6 | +11.7 / +4.0 | +10.8 / −0.5 | +5.3 / −8.2 |
  | Graves feed the ritual, +1 each | −1.5 / −13.0 | −6.2 / −18.1 | +1.6 / −9.0 (breaks 92%) | +3.3 / −7.5 | −18.7 / −32.2 |
  | Graves feed the ritual, +1 per 2 | +9.6 / −0.8 | +5.4 / −6.0 | +6.6 / −4.1 (breaks 89%) | +4.4 / −3.6 | −6.7 / −20.2 |
  | Skeletons guard the phylactery after the ritual (3+) | +20.8 / +10.3 | +15.0 / +0.2 | unchanged | unchanged | unchanged |
  | **Skeletons guard the phylactery all game (3+)** | **+9.3 / −5.2** | **+12.4 / −1.4** | unchanged | unchanged | unchanged |
  | Both (+1 per 2, all-game guard) | +0.9 / −13.8 | +3.8 / −7.7 | +6.6 / −4.1 | +4.4 / −3.6 | −6.7 / −20.2 |

  - The guard after the ritual misses: the Lich-path bots break the phylactery before halftime, as the user did. The all-game guard hits only the Lich path, bringing it level with the break path. A guard of 5 measured the same as 3.
  - Graves feeding the ritual push every plan down and the bots onto the break path, and sink Fire Volume (no holy damage to close graves).
- **The dead are loose, measured (Nov 29), off by default.** Once the ritual ends, standing skeletons score 1 each enemy turn beyond `deadLooseFree`, up to `deadLoose` (Sanctuary freezes it; the Lich-path bots value closing graves and clearing skeletons when it's on). Smart bot, 32 built rosters, Normal / Hard: every skeleton up to 6 is a game-decider (Face the Lich −15.2 / −25.7); **beyond 3, up to 2** levels the paths: Face the Lich +8.8 / −1.7, the user's book on the Lich path +6.5 / −2.6, Stop the Ritual +10.8 / +1.9, the user's book breaking it +8.1 / −3.8, Fire Volume −9.0 / −22.8 (it can't close graves). In words: once the ritual ends, 4 skeletons score 1 a turn, 5 or more score 2. Waiting on the user to turn it on.
- **The dead are loose, on; four Crypt strategies (Nov 29).** The loose dead are on at 4 standing = +1 a turn, 5 or more = +2, once the ritual is over: a Horde calls row ("💀 The dead are loose"), a line in the skeleton panel, the scoring explainer, a term, the box score row, and Sanctuary holds them back. `TUNING_VERSION` 14.
  - The user named the Crypt's strategies: Face the Lich, Face a Wraith, Stop the Ritual (shooting the moon: the phylactery, then the Necromancer) and a Takedown race. Each has a bot path (`moon` and `takedown` are new) and a book found by the search on that path.
  - **Results** (smart bot, 32 built rosters, Normal / Hard; expert bot in brackets; how Hard games end):

    | Plan | Book | Margin | Hard games |
    | --- | --- | --- | --- |
    | Face the Lich (suggested) | Critical Taunt, Kick Out, Shut It Down, Twin Smite | +12.9 / +4.2 (+12.2 / +8.3) | Lich 59%, Wraith 38%, moon 3% |
    | Face a Wraith | Critical Taunt, Kick Out, Frost Bolt, Twin Smite | +6.8 / +0.8 (+8.1 / +2.8) | Wraith 84%, Lich 16% |
    | Stop the Ritual | the same book on the moon path | +10.5 / +3.9 (+10.7 / +5.3) | moon 25%, Wraith 41%, Lich 34% |
    | Takedown race | Critical Taunt, Shut It Down, Regroup, Twin Smite | +10.8 / −3.3 (+11.1 / −3.0) | Lich 100% |
    | The user's book, Lich path | Critical Taunt, Kick Out, Twin Smite, Double Trouble | +6.5 / −2.6 | |
    | The user's book, Wraith path | the same | +8.1 / −3.8 | |

  - The search's first moon pick (with Light the Way) never opened the guard; books with Twin Smite reach the moon, the user's book only 6% of the time. Lich-path bots still take the Necromancer when the guard opens (38%), since he is worth 9 points.
  - **Sample week, Hard (smart bot):** Face the Lich 68–70, Face a Wraith 66–59, Stop the Ritual 60–85 (a failed moon is costly), Takedown race 72–74.
- **Six Hard playtests, the loose dead up to 4, the graves sink, and a recap log (Nov 29).** The user won six Hard Crypt games on the sample week: Face the Lich 64–60 (graves first), 73–56 and 70–52 (ignoring the skeletons); a Wraith plan that became the moon 63–36 (6 stops where 3.5 were expected, about a 7% chance); Face a Wraith 67–53 and 68–42. Across the six, 13 stops against 12.5 expected. The ritual made 30–36 of the horde's first half in every game. Ignoring the skeletons left 22–24 standing but cost only 12 a game (the cap of 2), and the open graves paid +6 to +9 when closed late.
  - **Changes:** each skeleton beyond the first 3 scores 1 a turn, up to 4 (`deadLoose` 4), and the open graves sink at halftime, so closing them only scores in the first half (`graveSink`). `TUNING_VERSION` 15. The halftime screen, the scoring explainer, the Ritual panel, Horde calls and the terms say so. Replayed by hand, the two ignore-the-skeletons games become 64–68 and 64–64.
  - **Results** (smart bot, 32 built rosters, Normal / Hard; each step alone, then both):

    | Plan | Before | Cap 4 | Graves sink | Both |
    | --- | --- | --- | --- | --- |
    | Face the Lich | +12.9 / +4.2 | +15.5 / +3.4 | +12.1 / +3.8 | +14.8 / +3.2 |
    | Face a Wraith | +6.8 / +0.8 | +5.6 / +1.2 | +7.3 / +0.8 | +6.1 / +0.7 |
    | Stop the Ritual | +10.5 / +3.9 | +8.9 / +3.8 | +9.7 / +3.7 | +8.2 / +3.9 |
    | Takedown race | +10.8 / −3.3 | −5.6 / −16.7 | +12.0 / −2.6 | −4.3 / −16.2 |
    | The user's book, Lich path | +6.5 / −2.6 | +3.6 / −11.4 | +6.4 / −2.6 | +3.3 / −11.6 |
    | The user's book, Wraith path | +8.1 / −3.8 | +6.3 / −5.0 | +7.6 / −3.2 | +5.3 / −5.6 |

    The bots clear skeletons, so most plans barely move; the Takedown race, which leaves them standing, collapses (24 loose-dead points a game on the sample week, Hard: 62–91).
  - **The play log** has two views: a **Recap** for people (▶ your play and ◀ the horde's turn on one line each, the score by quarter, scoring by source at halftime and the final, stops against expected, timeouts as one line) and **Every beat** (the old log, plus the playbook). Copy copies the view you're on. The log is now kept as data (`src/log.ts`).
  - **The Crypt's final** reads "The crypt is sealed." or "The dead walk free." instead of the Goblin Horde's city lines.
  - **Timeouts** replay the same stop roll, so a retake shows whether the roll was low. Kept: the user uses timeouts to undo a bad decision.
- **Destroy the horde, stacked minions, projected play chips (Nov 29).**
  - **Destroy the horde** replaces the mercy rule (the user chose it over a second-half floor, to watch in week-over-week testing; the sample week's touches and a skilled player make clears common, most players may not see them): clearing the board ends the game with +2 for each possession left, at least +2 (`clearBonus`). The objectives panel advertises it at 2 enemies left, the builder's notes say when a play would do it, and the Guide, a term, the final screen and the log name it. The user's four clears on Nov 29 would have scored +2, +4, +2 and +4. Bot margins move +0.1 to +1.0 (Face the Lich +14.8 / +3.2 → +15.8 / +3.9; Hunt Champions +27.8 / +14.8 → +27.9 / +15.0). `TUNING_VERSION` 16.
  - **Possession time:** identical skeletons and goblins share one chip ("💀 9 ×7"), and open graves one card. Each saved play's chip, in the builder and on the plan bar, shows its best target, your points and the horde's turn: tap it, then Run. The bots' `project()` stops before the horde's turn, so its horde points were always 0; the chips use the builder's simulation instead.
  - **Bone piles, measured** (`restless`: 1 = weapon kills leave bone piles, today; 0 = every kill sticks; 2 = only fire and holy touch skeletons). Smart bot, 32 built rosters, Normal / Hard:

    | Plan | Bone piles (now) | No bone piles | Skeletons immune to weapons |
    | --- | --- | --- | --- |
    | Face the Lich | +15.8 / +3.9 | +15.8 / +3.9 | +15.7 / +3.8 |
    | Face a Wraith | +6.2 / +0.9 | +6.2 / +0.9 | +6.2 / +0.9 |
    | Stop the Ritual | +8.8 / +5.4 | +8.9 / +5.3 | +8.7 / +5.3 |
    | Takedown race | −4.3 / −16.2 | −4.2 / −16.1 | −4.3 / −16.2 |
    | The user's book, Lich path | +3.7 / −11.4 | +11.3 / +3.5 | +7.9 / +2.0 |
    | The user's book, Wraith path | +5.3 / −5.6 | +10.7 / +3.2 | +8.3 / +3.5 |

    Bone piles matter only to a book that kills skeletons with weapons (the user's Double Trouble: Spacing → Empower → Aimed Shot, played by bots). None of the user's six Nov 29 logs left a bone pile.
- **No bone piles, and skeletons at 7 HP (Nov 29).** The user saw no difference between bone piles and skeletons immune to weapons, and none of their games left a pile. Now every kill sticks (`restless` 0), the Wight's Raise Dead never casts, each minion type has its own HP (`skeletonHp` 7 in the Crypt, `goblinHp` stays 9), and the bone-pile text is gone from the board, builder, Guide, terms and setup. `TUNING_VERSION` 17.
  - **Spacing → Flurry** (Spread the Floor) against fresh skeletons on the sample week: 0 of 7 killed at 9 HP, 4 of 7 at 7 HP (Kick Out's Fireball: 4). Flurry alone kills none (5 a hit, spread); Empower or Guide → Flurry kill 3 at 7 HP.
  - **Results** (smart bot, 32 built rosters, Normal / Hard; expert bot in brackets on Hard):

    | Plan | Bone piles, 9 HP | No piles, 9 HP | No piles, 7 HP |
    | --- | --- | --- | --- |
    | Face the Lich | +15.8 / +3.9 (+8.7) | +15.8 / +3.9 | +14.0 / +3.9 (+10.0) |
    | Face a Wraith | +6.2 / +0.9 (+4.5) | +6.2 / +0.9 | +9.8 / −1.3 (+3.9) |
    | Stop the Ritual | +8.8 / +5.4 (+6.3) | +8.9 / +5.3 | +10.3 / +5.2 (+8.1) |
    | Takedown race (with Regroup) | −4.3 / −16.2 | −4.2 / −16.1 | −3.8 / −14.5 |
    | Takedown race with Spread the Floor | −6.1 / −19.5 | | **+8.5 / −1.1** (loose dead 20.7 → 1.4 points a game) |
    | The user's book, Lich path | +3.7 / −11.4 | +11.3 / +3.5 | +8.9 / −3.3 |
    | The user's book, Wraith path | +5.3 / −5.6 | +10.7 / +3.2 | +11.1 / −3.9 |

    Removing the piles only moves the user's book (weapon kills on skeletons). At 7 HP the bots playing the user's book on the Lich path break the ritual less (41% → 19%) and let more skeletons loose (0.9 → 4.3 points a game): a bot-play effect, not a rule, and the suggested book is unchanged on Hard. The Takedown race now plays Critical Taunt, Spread the Floor, Shut It Down, Twin Smite.
- **Bots that see the horde's turn (Nov 29).** From the playtests: the bots' play scoring stopped before the horde acted (its points were always 0), valued a skeleton by its HP (so 7-HP skeletons looked like smaller prizes), and didn't know the Shambling Mass eats a skeleton a turn. Now (`BOT` in the engine) `project()` plays out the enemy turn with no stop roll and counts the horde's hits, hero takedowns, Death Bolt and Wail at half weight, plus the destroy-the-horde bonus; minions count by the kill (a flat 1); taking the Mass before halftime costs the skeletons it would eat. The ram, the ritual and the loose dead stay with the multi-turn objective terms.
  - **Tried and dropped:** counting the ram and ritual in the one-turn preview (Call the Pack refills the ram, so clearing the crew looked worthless: Clear the Ram −14.0 on Hard), and the horde at full weight (the bots spared the Goblin Shaman, whose value is long-term, and the gate fell in 17 of 32 Hard games: Clear the Ram −11.2). Weighting the crew more made it worse. Half weight helped every plan.
  - **Smart bot, 32 built rosters, Normal / Hard, old → new bots:**

    | Encounter | Plan | Old bots | New bots | Expert (new), Hard |
    | --- | --- | --- | --- | --- |
    | Goblin Horde | Default book | +14.8 / −0.1 | +18.1 / +3.4 | +27.6 |
    | Goblin Horde | Clear the Ram | +10.3 / +1.4 | +12.4 / +3.4 | +7.6 |
    | Goblin Horde | Hunt Champions | +27.9 / +15.0 | +28.5 / +17.9 | +20.7 |
    | Goblin Horde | Lockdown | −2.0 / −18.5 | −0.2 / −16.2 | −7.8 |
    | Crypt | Face the Lich | +14.0 / +3.9 | +16.2 / +8.3 | +17.3 |
    | Crypt | Face a Wraith | +9.8 / −1.3 | +13.3 / +10.7 | +16.1 |
    | Crypt | Stop the Ritual | +10.3 / +5.2 | +16.5 / +8.2 | +10.6 |
    | Crypt | Takedown race | +8.5 / −1.1 | +12.6 / +0.2 | +0.3 |
    | Crypt | The user's book, Lich path | +8.9 / −3.3 | +13.8 / +5.0 | +8.2 |
    | Crypt | The user's book, Wraith path | +11.1 / −3.9 | +15.5 / +6.9 | +10.0 |

    Close games fall a little (Goblin Horde default 27% → 19%, Face the Lich 38% → 39%, Face a Wraith 47% → 38%). The 9-HP vs 7-HP gap on the user's book is gone (Lich path +4.6 vs +5.0 on Hard).
  - **Sample week, smart bot, Normal / Hard:** Goblin Horde default 63–41 and 66–44; Face the Lich 66–46 and 66–70; Face a Wraith 66–44 and 66–59. **Cold Wizard:** Goblin Horde 52–49 and 57–35; Face the Lich 66–46 and 66–70.
  - The game is unchanged; the reference bot is stronger. The +12 / +2 targets need re-anchoring before any difficulty re-tune.
  - **New targets:** the user kept the game and moved the smart bot's targets to about +16 on Normal and +6 on Hard, to be revisited once different players play the full game with real weeks.
- **Skeleton scoring and the loose-dead cap, measured (Nov 29, nothing changed).** Two Hard playtests of Face the Lich while ignoring the skeletons won 68–50 and 85–48: weapon kills on 7-HP skeletons let Spacing soften the whole board, and a late Spacing → Flurry took 13 skeletons in one possession (+13). New setting `skeletonCap` (−1 = each skeleton scores 1, today; 0 = none; N = at most N a possession). Smart bot, 32 built rosters, Normal / Hard (loose-dead cap 4):

  | Plan | Each scores 1 (now) | At most 3 a possession | At most 2 | At most 1 | None |
  | --- | --- | --- | --- | --- | --- |
  | Face the Lich | +16.2 / +8.3 | +16.7 / +8.1 | +14.3 / +4.6 | +11.6 / +0.9 | +6.4 / −6.4 |
  | Face a Wraith | +13.3 / +10.7 | +13.3 / +10.7 | +12.7 / +5.5 | +8.9 / +2.3 | +3.6 / −6.2 |
  | Stop the Ritual | +16.5 / +8.2 | +16.5 / +8.2 | +11.1 / +3.9 | +4.7 / −0.1 | +0.0 / −5.6 |
  | Takedown race | +12.6 / +0.2 | +13.3 / −0.4 | +4.9 / −10.3 | −3.0 / −18.0 | −13.7 / −26.2 |

  (The cap-3 and cap-2 columns ran with a loose-dead cap of 8, which doesn't move these bots.) Replaying the playtests by hand: at most 3 a possession, 68–50 → 66–50 and 85–48 → 73–48; at most 1, 59–50 and 64–48; none, 55–50 and 57–48. The loose-dead cap (4, 6, 8, none) barely moves the bots, which clear skeletons as they go (≤ 3.5 loose-dead points a game); it only bites a player who leaves them standing.
  - **Decided:** no skeleton cap (hard to explain, and scoring more than 3 skeletons in a possession already takes tactical play; the setting was removed). The loose dead go up to 8 a turn (`deadLoose` 8, `TUNING_VERSION` 18). Smart bot, Normal / Hard: Face the Lich +16.7 / +8.1, Face a Wraith +13.3 / +10.7, Stop the Ritual +16.5 / +8.2, Takedown race +12.9 / +1.1, all within a point of the cap at 4.
- **Skeletons reknit (Nov 29).** A third Hard playtest ignoring the skeletons won 91–59 with the loose dead at up to 8: 20 skeletons stood at P7 (+8, +8), but after the Lich and the Death Knight fell the user had free possessions, and Spacing's 2 to every skeleton stacked across P7, P8 and P10 until a fourth Spacing → Flurry took 15 at P11 (+15, then the destroy-the-horde bonus). +1 skeleton HP wouldn't stop it (four Spacings deal 8) and would break Spread the Floor on fresh skeletons (2 + 5 = 7). Now wounded skeletons heal to full at the end of every possession (`reknit`, `TUNING_VERSION` 19).
  - **Bots:** unchanged (Face the Lich +16.7 / +8.1, Face a Wraith +13.3 / +10.7, Stop the Ritual +16.5 / +8.2, your book with Spread the Floor +16.8 / +5.3 and +15.3 / +6.2; the Takedown race +12.9 / +1.1 → +12.4 / +0.3). A bot told to ignore skeletons and graves until P10 doesn't reproduce the chip farm either (−1.3 on Hard with or without reknit).
  - **The playtest by hand:** P11 takes about 4 instead of 15, the horde isn't destroyed, and 11 or more skeletons stay up into P11 and P12 (+8, then about +4): roughly 82–71 instead of 91–59.
  - **Next, if Q4 still feels empty:** the user's idea of a hitter arriving in Q4.
- **The Crypt, called good pending more testing (Nov 30).** With reknit on, a strong Face the Lich line that left the skeletons standing lost 73–75 on Hard: 22 skeletons stood at P7, the loose dead scored 8 a turn for four turns (32), the ritual 31 and hits 12, and no called play was stopped (1.5 expected). Possessions averaged 26 seconds (42–76 in the earlier Nov 29 games). Next: the Goblin Horde, with the method written up in the handoff ("How the Crypt was tuned").

- **The possession summary replaces the walkthrough (Nov 30).** The user found the beat-by-beat replay unhelpful and the recap hard to read. Running a play now opens a two-page summary (`src/summary.tsx`) under a scoreboard line ("Heroes +14 · Horde +5 · Score 16–11"):
  - **Offense:** each hero's move in order, then one row per thing it touched: damage boxes (dealt, then HP left, or "down"), statuses (Slowed, Taunted, Exposed…), points (Bucket, Takedown, Bounty, Closed), heals and Armor on heroes, and the pass to the next hero. Identical minions share a row ("Skeleton ×4"). Ends with "Heroes score +N".
  - **Defense:** whether the horde's call was stopped (and the chance), every hero with the hits they took and from whom, hit and takedown points, and their HP now; then the horde's other actions (the objective, summons, the Mass) and "Horde scores +N".
  - **Follow-up (Nov 30):** the horde's other actions read as short labels ("Ritual (Unholy Vigor +1)", "Graves raise 4 skeletons", "Ram hits the gate (6)"; `hordeLabel`), and a single **Next ▸** button sits in the summary's header, which stays pinned while the page scrolls (Offense → Defense → the next possession; "Halftime ▸" / "Final ▸" at the breaks).
  - **Second pass (Nov 30):** extra targets are tagged SPLIT (the Split pass's +1 target) or ARC (Smite arcing to the next skeleton), recorded by the engine on the step's frame (`Frame.roles`). Every box is a cell of one three-column grid (a big number over a caption: "18 / 34/56 HP", "+2 / Bucket"), so boxes are the same size and line up down the page, and the summary sheet can use the whole screen height. The pass to the next hero is one standard box per keyword ("Armor +3", "Split", "Quick", "Crit"); the keyword's pop-up explains it. The Defense page uses the same layout: a card per horde attacker ("Shambling Mass: Strike", its points at the right) with a row per hero it reached (damage over HP left, Hit +2, Takedown +4), a "The horde" card with a row of boxes for each other action ("Ritual | +5 Ritual | +1 Unholy Vigor", "Graves | +4 Skeletons"; `hordeRow`), and a "Your heroes" card with each hero's HP, red if hit this turn.
  - The numbers come from diffing each frame's board snapshot, so they match the board. The stop roll is now tagged on its frame (`Frame.stop`). The Pace setting (Step / Auto / Fast) is gone; the Recap button shows the same two pages for the last possession.
- **The hero card in boxes (Nov 30).** The hero detail pop-up uses the summary's look: the night's line as one compact text line, Offense / Defense / Touches / HP as boxes, then a card per move with an Enabler / Finisher tag (or its special badge), a **Does** row (damage, targets, ×1.5 Holy or Fire in the Crypt, Pierce, Sure, ×2.5 vs Taunted / Disabled, the status it leaves, heals and Armor) and a **→ Pass** row (one keyword box each), over the move's sentence in small print. Off the ball is a card too: +N% stop chance and the Defense tier as boxes, with the stl, blk and dreb behind it as a text line. The boxes come from the move's data (`moveRows` in `src/summary.tsx`), so a new move or effect needs a line there.
- **A tap-to-add possession builder (Nov 30).** The user wanted fewer taps to add an enabler. The four slots (tap a slot, pick a hero, pick a move: 3 taps per enabler) became two steps in the builder. **1 · Enablers:** every available enabler as a card, one column per hero, showing its pass (+Split, +Armor 3) and what it does ("3 dmg · Slow"); a tap adds it (run order is tap order, up to three), a second tap takes it out. A hero already in the play shows only the move they make, and the finisher's hero has no column. **2 · Finisher:** the finishers (and unlocked specials) of heroes not passing; a tap picks it and goes straight to aiming. The play shows above as chips in run order (tap to take out, 🎯 to aim an enabler elsewhere). A play with two enablers, a finisher and a target is now 4 taps instead of about 9. The builder sheet can use 78% of the screen.
- **Bigger move cards, and two renames (Nov 30).** The builder lists moves in one row per hero (the hero on the left, then same-size cards three to a row, 96px tall, with the name, its pass, and what it does), and the builder sheet can take the full screen. Read the Defense is now **Read** and Guiding Light is **Guide**, so every enabler has a one-word name (move ids `read` and `guide` are unchanged, so saved plays still load). The builder's top bar holds **Plays ▾ · Run ▸ · Clear · ✕ Close** (Plays opens the saved plays and Suggest, closed by default) and stays pinned while the sheet scrolls (Run was a big "Run the play" button at the bottom).
- **The play designer uses the builder's layout (Nov 30).** The four slots and hero-then-move picker gave way to the builder's play row, Enablers / Finisher steps and tap-to-add cards (every hero can play there; specials follow the week's lines). **Save · Clear · Close** sit in the designer's header; the finisher-buff check and the preview stay below the cards.
- **The Goblin Siege, designed (Nov 30).** The Goblin Horde will be rebuilt around one story, a goblin army storming a town, the way the Crypt was rebuilt around the Necromancer. The ram, sappers' charges and the Shaman's lightning all hit one gate; a breach starts the pillage. The Chieftain is on the floor from tip-off, guarded by a Troll that hits back at every finisher on him (the toll); his fall routs the army and sends the Troll berserk (the Wraith's role). The full design is in [`concept-goblin-siege.md`](concept-goblin-siege.md). Not built yet.
- **The Goblin Siege, built (Nov 30).** The Goblin Horde is rebuilt as the siege in [`concept-goblin-siege.md`](concept-goblin-siege.md): one gate hit by the ram, Sappers' charges and the Shaman's Lightning Bolt; a breach starts the pillage (capped at 4 a turn); the Chieftain from tip-off, alternating Rally (1 goblin) and Command; the Troll's toll on every finisher that damages him or it; his fall routs the army and sends the Troll berserk. The Barrier, Block, Goblin Toss, the Shaman bounty and the loot wagon are gone. New plans: Hold the Gate (suggested: Critical Taunt, Spread the Floor, Twin Smite, Kick Out) +14.5 / +5.6, Street Fight +14.4 / +5.0, Troll First +2.3 / −8.7, Behead the Horde +1.4 / −8.9 (smart bot, 32 built rosters, Normal / Hard; targets +16 / +6). Sample week 62–57 and 61–55. The design doc's "As built" section has the tuning path. `TUNING_VERSION` 20.
- **Fast break shown, and evaded enablers explained (Nov 30).** After a stop, a green line on the plan bar and at the top of the possession builder says the finisher gets Crit, and the shot panel adds a "Fast break: Crit (+50%)" buff chip ("Sure" when the play already gives it Crit); the play chips' +you numbers already included it. When an enabler is the first hit on a Quick enemy (the Sharpshooter), it misses and lands no status (a Provoke, no Taunt); the builder now warns about it and names the fixes (another hit first, a Slow, or a Sure pass).
- **The Goblin Siege after its first playtest (Nov 30).** A 69–25 Hard win showed the horde running out of attackers (only the Hexer and the Sharpshooter strike; both were down by P6, so the horde had no play on half the turns) and a two-possession berserk Troll. Now the Chieftain strikes when no other Champion can (+3), the Sharpshooter arrives in Q1, the berserk Troll can't be Taunted or Disabled, a hit of 6 or more breaks the Shaman's spell, and the gate scores 1 per 3 damage to keep the target. Hold the Gate +14.5 / +5.6 → +15.5 / +6.7; Behead +1.4 / −8.9 → +5.7 / −3.5; Troll First +2.3 / −8.7 → +12.3 / +4.8; Street Fight +14.4 / +5.0 → +15.5 / −3.6. Turns with no play to call (Hard, second half): 45% → 2%. `TUNING_VERSION` 21. Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **The builder shows the horde (Nov 30).** The user had to close the builder to check enemy HP and who the horde was hitting. Now, under the top bar: a **call line** ("⚔ Wizard ← Shambling Mass · 52% stop · +2 · Horde +7 ▸", from the same projection as Horde calls; a tap opens every call in a pop-up) and a **horde strip** (every enemy on the floor as a mini card: its name over its HP, identical minions stacked, your target outlined; a tap opens the enemy. The user dropped the icons, HP bars and status tags to keep it clean). Each hero row's label shows the hero's HP (red when low, ⚔ on the hero the call hits) and touches left (🏀 6/8, orange at 2 or fewer).
- **The rout empties the field (Nov 30).** After the second siege playtest (a 57–40 Hard win, close through P7, then three possessions of Fireballing harmless goblins once the berserk Troll fell), the goblins flee at the rout unless the gate has fallen. Hold the Gate +15.5 / +6.7 → +15.4 / +6.7; Behead the Horde +5.7 / −3.5 → +4.3 / −8.8 (no more goblins to farm after the rout).
- **Horde calls follow a switch, and the builder returns to Enablers (Nov 30).** In a Hard playtest the user took a timeout because a Fireball that took out the Hexer left Horde calls showing the old call, and the switched play (the Chieftain's strike) took down the Wizard. Horde calls, the builder's call line, the hero 🎯 and the enemy cards' call badges now show the play the horde would switch to, and the row says why. Once a finisher is chosen, the builder opens on its Enablers tab.
- **Quick can't dodge the Troll (Nov 30).** Two Hard Behead wins (56–37, 59–42) ended after P7 and P8; Spacing's Quick had dodged the toll four times. The toll and the Rampage are now Sure (`trollSure`): Hold the Gate +14.8 / +4.4, the user's Behead book +24.5 / +13.2 → +19.3 / +5.6. Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **The Wolf Riders (Dec 1).** Three Quick outriders arrive at halftime on every path and survive the rout: they torch the gate (1 each a turn) until a breach or a rout, then raid (1 each a turn). Gate levers alone barely touched the Behead line; the riders take it from +19.3 / +5.6 to +6.9 / −9.3 and stop most early finishes. Hold the Gate +14.8 / +4.4 → +13.2 / +3.3. Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **The Chieftain out of reach, the Bugbear Brute, and a +5 breach (Dec 1).** From three Hard playtests where the Chieftain fell by P5–P7: he now stays out of reach until the horde calls him as its finisher (no other Champion can strike), a Q2 Bugbear Brute (Taunt, Armor 1) is the third hitter to clear, and the gate falling scores +5. Hold the Gate +11.0 / −3.6 (the gate falls in 45%), the user's Behead book's rout P6.5 → P10.3. Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **The hunt (Dec 3).** In the Goblin Siege's second half the horde's default play goes after your top scorer, and a hit on them scores 3 more: pressure that scales with your best hero and spares a cold one. The Brute arriving early was measured and left off (it cost an average Ranger night the most). Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **The Goblin Firebomber (Dec 3).** A Q2 splash enemy behind the Brute's Taunt: its Firepot hits every hero for 3 before the horde's strike, scoring only the takedowns it causes, and a stop cancels it. Hold the Gate −4.5 → −6.8 on Hard; off nights unchanged on the sample week. Details in [`concept-goblin-siege.md`](concept-goblin-siege.md).
- **Armor joins the stop (Dec 6).** A review found hero Armor almost never mattered: a horde hit scores the same bucket whatever its size, hits average 11–14 against Armor of 2–4, Provoke's Armor went to the finisher (rarely the horde's target), and the Crypt's Death Bolt and Wail ignore it. Turning hero Armor off cost the smart bot only about 1 point a game. Two settings, now on: **`armorStop` 0.05**, Armor on the hero the horde's play is aimed at adds 5% a point to the stop chance (same 60% cap), and **`armorGuard` 1**, Provoke's Armor goes to that hero (the Warrior if the striker is Taunted) instead of the finisher. Smart bot, suggested books, 32 built rosters, Normal / Hard, before → after: Goblin Raid +6.5 / −4.9 → +9.0 / −2.3; Crypt +15.5 / +8.3 → +17.5 / +8.5; Lair +14.3 / −0.5 → +17.5 / +2.8 (close games 45% → 34%). Armor is in 14–26% of stop rolls. The builder bot plays Screen and Bulwark about twice as often with armorStop on (its margins move ±2). The cold-Wizard sample week doesn't get worse. The stop chance before Run, Horde calls and the builder's Defense line read it after the play (🛡 +N%).

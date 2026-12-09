# The Tavern Brawl: grab a chair

A proposed encounter for the game (`box-score-heroes/`). **Not built.** First written Dec 6, 2026 from the brainstorm; **refined Dec 8** into an entry-level encounter beside the Caravan Run (see "What changed from the first draft"). All numbers are placeholders for the simulator to tune.

**The pitch in one line:** the floor is covered in free power-ups, and **every item is one of the game's own keywords** (Crit, Pierce, Armor, Disabled, Exposed). The brawl is a rules sampler: a new player tries each buff for free, on the enemy it answers, before they ever build a play around it.

## The story

The party walks into the Prancing Griffin just as a rival adventuring party starts a fight. Chairs fly, mugs fly, and everyone in the room joins in. Nobody dies: a hero or enemy taken down is out cold (the log's word; the rules keep "taken down", see "Open questions").

- **Items on the floor** (a chair, a mug, a poker…) are free for whoever grabs them first.
- **Drunken brawlers** break the furniture, and the horde scores for the damages (the clock).
- **Brick, the rival Fighter,** leads the fight and has his eye on whatever is lying around.
- **At halftime Grog the Bouncer** wades in and starts throwing people out the door.

The basketball tie is **the pickup game at the local gym**: loose balls, scrappy plays, low stakes.

## Why it's an entry encounter, and where it sits

Practice teaches the loop (plays, building, Dodge, timed threats, the stop and the fast break, your Taunt). The Caravan Run adds an objective that pays you, waves, an enemy Taunt and a boss in the way. Neither teaches **what the buffs and statuses do**: a new player meets Crit, Pierce, Armor, Disabled and Exposed only as words on move cards. The Brawl hands them over one at a time, each on the enemy that needs it, and makes **defense** a thing you choose at halftime.

| Concept | Practice | Caravan Run | Tavern Brawl |
| --- | --- | --- | --- |
| Plays, building, the finisher | taught | used | used |
| Dodge | taught | reviewed (Crossbowman) | reviewed (Pickpocket) |
| A timed threat, cut short by a hit | taught (charge) | reviewed (Torch) | **Disable** answers it too (Ballad) |
| A clock defense can't stop | taught (ram) | the stall | the damages |
| An objective that pays you | | **taught** (miles) | |
| Taunt | yours (Lockdown) | the enemy's (Bruiser) | |
| **Crit** | as a word | | **taught** (🪑 Chair) |
| **Heal** | as a word | | **taught** (🍺 Mug) |
| **Enemy Armor and Pierce** | | | **taught** (Arm-Wrestler, 🔩 Poker) |
| **Hero Armor raises the stop** | | | **taught** (🛡️ Pot lid vs Throw Out) |
| **The stop as your choice** | automatic | automatic | **taught** (Grog's Throw Out) |
| **Disabled** | | | **taught** (🍾 Bottle vs the Ballad) |
| **Exposed** | | | **taught** (🧶 Rug) |
| Deny a telegraph | the charge | the Torch | **use the item before Brick does** |

**Recommended order:** Practice → Caravan Run → Tavern Brawl → the three full encounters. The Caravan teaches the shape of an encounter (an objective, a boss, waves); the Brawl then teaches the toolbox the full encounters assume. **Targets:** about the Caravan's, a little harder: **+22 on Normal, +9 on Hard** (the Caravan is +25.6 / +10.6), close games 20–35%, and a cold-Wizard night that wins on Normal.

## The one new rule: items

- **The floor** is a strip of item cards above the enemies (like the Caravan's wagon panel: a panel, not enemies; nothing targets them). It holds **at most 3**. Two are there at tip-off: 🪑 **Chair** and 🍺 **Mug**.
- **Use one with your play:** tap an item in the builder (or Coach's Call picks one). **It costs no touch and no hero**: it rides the play, and its effect applies that possession. Then it's gone. **One item a play.**
- **The brawl knocks more loose:** at the end of every enemy turn, one new item drops if the floor has room (`itemDrop` 1). The quarter's new item drops first; after that they come in turn from the items met so far.
- **Every item is a keyword the game already has.** The item card and the builder's preview say it in the keyword's words, underlined so the term pop-up opens: "🪑 Chair: the finisher gets <u>Crit</u>". Learn the item, learn the rule.

| Item | Arrives | Effect (the game's own keyword) | The enemy it answers |
| --- | --- | --- | --- |
| 🪑 **Chair** | tip-off | The finisher gets **Crit** (+50%) | Brick (big HP) |
| 🍺 **Mug** | tip-off | **Heal** the most hurt hero 6 | Haymaker's damage |
| 🔩 **Poker** | Q2 | The finisher's hits **Pierce** (ignore Armor) | The Arm-Wrestler (Armor 3) |
| 🛡️ **Pot lid** | halftime | **Armor +3** on the hero the horde's play is aimed at, through the enemy turn (adds 15% to the stop) | Grog's Throw Out |
| 🍾 **Bottle** | Q3 | The finisher's first target is **Disabled** | Lute's Ballad; Grog mid-throw |
| 🧶 **Rug** | Q4 | Pull the rug: **every enemy Exposed** this possession (+3 a hit) | A room full of brawlers |

**The race (the one horde rule about items).** At the end of each enemy turn **Brick eyes one item** on the floor (the Chair if it's there, else the newest). Horde calls shows it a possession ahead: "Brick eyes the 🪑 Chair: Haymaker +4 if it's still on the floor." If you use that item first, his swing goes in bare-handed. If you don't, he picks it up on his turn and it's gone. **Whatever he grabs, it's +4 to his strike** ("anything's a weapon in Brick's hands"): one number, not a second table. When Brick is down, nobody grabs.

That's the encounter's teaching loop in one rule: read Horde calls, see the telegraph, and take it away. It's the same move as hitting the Sapper's charge, made physical.

## The damages (the clock)

- **Drunken brawlers** (minions, 9 HP, worth 1) stagger in **every enemy turn** (2 a turn, `brawlerStep`), and the room holds **at most 4** (`brawlerCap`). The Caravan's lesson: with waves at the quarter starts, one Fireball cleared each wave before it scored.
- **Each brawler standing breaks something: +1 to the horde a turn** (`damagesPer`), after they step in, so they score at once. Defense can't stop it; takedowns can.
- **The damages tally** shows on the floor panel ("Damages: 14 gold"): a joke and a clock. It's what the horde scored from breakage.
- **Hard:** +1 for every 3 brawlers standing (the Caravan's `wagonHardStall` shape).

Why it isn't just the Caravan's stall: here **clearing the room is one choice among three, not the objective.** There's no wagon to roll; the payoff for a clear room is only the damages stopping, so the player weighs it against grabbing the Chair before Brick does or chipping the Arm-Wrestler. And the 🧶 Rug in Q4 turns a full room into the best area play in the game.

## The night, a quarter at a time

| Quarter | Possessions | Arrives | Item | The idea it teaches |
| --- | --- | --- | --- | --- |
| **The first punch** | Q1 (P1–P3) | 3 brawlers, **Brick** (Haymaker); the **Pickpocket** (Dodge) on P2 | 🪑 Chair, 🍺 Mug | **Items, and the race:** use the Chair before Brick does. Crit and heal by hand |
| **Everyone joins in** | Q2 (P4–P6) | The **Arm-Wrestler** (Armor 3) | 🔩 Poker | **Armor and Pierce:** your hits on him shrink by 3, unless the finisher has the Poker |
| **The Bouncer** | Halftime (P7) | **Grog** | 🛡️ Pot lid | **Defense is a choice:** Throw Out can be stopped. Heroes off the ball and Armor raise the stop |
| **Last orders** | Q3 (P7–P9) | **Lute** the rival Bard (the Ballad) | 🍾 Bottle | **Disabled:** a Disable breaks a fuse as well as a hit does, and knocks Grog off a throw |
| **Closing time** | Q4 (P10–P12) | **Knives** the rival Rogue | 🧶 Rug | **Exposed**, and a review: the last push |

Q4 adds an item but no new enemy rule, as the Caravan's second half does: a new player gets the end of the game to use what they've learned.

## The cast (box-score roles): the rival party

| Role (box score) | The Brawl | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Drunken brawlers** (9 HP, worth 1) | Break things: +1 a turn each |
| Top scorer | **Brick, the rival Fighter** (Q1) | Leads the horde's one called play, **Haymaker**: a strike on **the hero who finished your last play** ("you started it"). Eyes an item each turn (+4 if he gets it) |
| Steals leader | **The Pickpocket** (P2, Dodge) | The second striker in Haymaker; arrives on P2 so one P1 area play can't take both strikers (the Caravan's Axe Thrower lesson). Dodge reviews Practice |
| Rebounder | **The Arm-Wrestler** (Q2, Armor 3) | Never joins the plays. A big takedown (Champion points) that a plain hit barely dents: **the Pierce lesson**. No Taunt (the Caravan's Bruiser has that lesson) |
| Best opposing performance | **Grog the Bouncer** (halftime, Armor 1) | The boss (below) |
| Assists leader | **Lute, the rival Bard** (Q3) | **The Ballad** (a fuse, the shared `countdown()`): he strikes it up on one turn, and on the next every rival's strike is +3 and every brawler breaks 2, unless he takes any damage **or is Disabled** first. Horde calls shows it a turn ahead |
| Second scorer | **Knives, the rival Rogue** (Q4) | A plain striker in Haymaker: the last push. Nothing new |

## Halftime: Grog the Bouncer

- **Grog wades in at halftime** to throw everyone out. From then on **he leads the horde's called play: Throw Out.** It's aimed like Haymaker, at the hero who finished your last play, and Horde calls names them a possession ahead ("Grog has the Wizard by the collar").
- **Throw Out does no damage.** If it lands, that hero is **thrown out the door: they sit out your next possession** (no play, no defense, like a hero in the Lair's Gorger) and the horde scores **3** (`throwPoints`). Then they walk back in.
- **It can be stopped, and this is the lesson:** it's the called play, so the stop chance applies as always. Every hero you leave off the ball adds about 12%, and **Armor on the collared hero adds 5% a point**: the 🛡️ Pot lid's +3 is +15%. The builder's Defense line and Horde calls already show both ("Stop 36% (🛡 +15%)"). For the first time the player has a reason to *choose* defense: rest a hero, take the Pot lid, or finish with someone else so the star isn't the one collared.
- **Or knock him off it:** Disable Grog (the 🍾 Bottle from Q3) and he's out of the next play, so nobody is thrown.
- **Brick still swings** if he's standing: Haymaker becomes a step in Throw Out (Brick's strike, then Grog's throw), so defense still has a job if Grog falls.
- **His fall ends the brawl:** no more brawlers stagger in and no more items drop. The rivals still standing fight on, and the brawlers left keep breaking things until they're down. The end line (the encounter's `destroyedText`): "Closing time: the Prancing Griffin is quiet, and everyone else is out cold."

Why Throw Out and not a big hit: the Caravan's Ogre is a boss *in the way* and the Chieftain one *out of reach*; Grog is a boss you **defend against**. It's the only encounter where the called play takes a hero away instead of HP, so the stop is worth more than points, and the player feels it.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | The damages | Clear brawlers (the 🧶 Rug); take Grog down to stop new ones |
| **Telegraphed** (fully preventable) | Brick's item (+4); the Ballad | Use the item first; hit or Disable Lute |
| **Called plays** | Haymaker; Throw Out (+3 and a hero out) | **Defense**: heroes off the ball, the 🛡️ Pot lid |

And the party's: buckets and takedowns as everywhere. Items score nothing themselves; they make your plays bigger.

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Win the race** (`race`, suggested) | The item Brick eyes, every possession, on the enemy it answers | Big Crit and Pierce takedowns; Brick's swings bare-handed | Brawlers break things while you chase Champions |
| **Clear the room** (`clear`) | Brawlers with area moves; the Rug in Q4 | The damages stop; fewer Ballad brawler points | Brick gets the Chair; the Arm-Wrestler's points left on the table |
| **Bounce the Bouncer** (`bouncer`) | Saves touches for halftime, then Grog at once, with the Poker | No more brawlers or items after he falls; no throws | The first half's damages; Brick armed |

All three should win on Normal with the suggested book.

## What changed from the first draft (Dec 6), and why

The first draft had six item effects each with a horde version, a horde grab every turn, a Pickpocket who swiped items, a Bard with a fuse, and a Bouncer who threw knocked-out bodies of either side. Too many rules for an entry encounter (the user's "simpler is better" and the Caravan's "one new idea a quarter").

- **Items became keywords.** The first draft's effects were bespoke ("the target hero can't be an enabler next possession"). Now each is a buff or status the game already has, so the Brawl teaches the rest of the game, and the engine already knows how to apply each (`effects.ts`).
- **One horde item rule, not six.** Brick eyes one item, shown a possession ahead, and any item is +4 to him. No horde table of item effects.
- **Items arrive one new kind a quarter**, paired with the enemy they answer, instead of six at tip-off.
- **Cut:** the Pickpocket's Swipe (a second way to lose an item), the Chandelier (an area hit for both sides; the Rug does that job with a keyword), the Barrel (Slowed is the one status left out, see below), the keg and the antlers, and Grog throwing out bodies of either side.
- **Grog's Throw Out changed** from picking up knocked-out bodies (a rule about takedowns, hard to see) to the called play itself: a stoppable throw that takes a hero out for a possession. It turns the halftime boss into the defense lesson.
- **The brawlers step in every turn, capped at 4,** after the Caravan's first run showed waves get cleared before they score.

**Left out on purpose:** Slowed (it overlaps Dodge, which Practice teaches), Guided (the Cleric's own move, and the Caravan's Bruiser shows Taunt), Sure, Marked. Candidates for a later item if playtests want variety: 🛢️ Barrel (Slowed), 🎯 Darts (Sure).

## Lessons carried over

- **Every cancellation needs a visible reason.** Brick's grab shows in Horde calls a possession ahead; a thrown-out hero's card says "Thrown out: back next possession"; the builder says when Brick's item is the one you're using ("takes the Chair before Brick does").
- **Simple first.** If the race confuses new players, Brick stops grabbing and items become party-only (`hordeGrabs` 0): the encounter still teaches every keyword.
- **Don't fix difficulty with enemy HP.** The levers are the damages, Brick's +4, Throw Out's points and the items' sizes.
- **More difficulty must leave an average night recoverable.** Items help a cold night most (a free Crit on a cold Ranger), which is the point: check that a cold Wizard wins on Normal.
- **Don't let the floor become the whole game.** If the bots win by item use alone, cut `itemDrop` or the floor's size, not the effects: the effects are the lesson.

## As built (Dec 8, on `claude/modest-thompson-s2wuqz`)

Built from this doc in `box-score-heroes/src/encounters/tavern-brawl/` (rules, turn, bot, content, tags, tuning, ui), with its settings in their own group (`brawl…`). Where the build differs from the design above, and why:

- **Brick eyes the item for whoever swings in the horde's call**, not always Brick: Brick was down on P1 in most games, so the race never happened. The eyer is the first hitter of the called play; he eyes the Chair if it's on the floor, else the newest item, and grabs it next turn (+4 to his hit) if you leave it.
- **Haymaker aims at your most hurt hero**, not your last finisher: Spacing gives the finisher Dodge, so a Haymaker on him always missed.
- **Throw Out is Sure** (it ignores Dodge) and scores 4 (Hard 5); a stop still cancels it, and Armor on the hero it aims at adds to the stop chance as usual. The thrown hero sits out the next possession and walks back in.
- **Knives arrives in Q2**, and **rivals come back once**: a rival taken down is out cold for 2 possessions, then gets back up at half HP and worth half its points. Without that, P3–P6 had no horde striker at all.
- **Brawlers cap at 5** (the doc said 4); brawlers step in 3 at tip-off, then 2 a turn.
- **The floor is a row of buttons** on the board's objectives panel: tap one to choose what your finisher grabs (tap it again for none). Since Dec 9 (after the first playtest) the floor holds 4, with three at tip-off (Chair, Mug, Bottle), the Poker on P4, the Pot lid on P7 and the Rug on P9 (it used to come on P10, after Grog had usually fallen and items had stopped). The default is the item most useful to the shot, and it **ignores the rival's eye**: the Pot lid when Throw Out is called, the Mug when a hero is under half HP, then the Chair (unless the shot has Crit), the Poker (against Armor), the Rug, the Bottle. It leaves an item that would do nothing on the floor (a Mug with no one hurt, a Pot lid with no play aimed at a hero). The user's ask: a real choice between the item you need and the one the rival wants.
- Taking Grog down stops new brawlers stepping in; taking every enemy down is "closing time" (the destroy-the-horde ending).

**Numbers** (smart bot, 32 built rosters, Normal / Hard): +24.2 / +9.4, close 31% (the Caravan Run: +25.6 / +10.6, 21%). Cold star +16.0 / +0.7 (Caravan +14.6 / −0.7); player bot +36.0 / +26.2 (Caravan +43.6 / +30.4). So it's a touch harder than the Caravan, as meant for the second game. The tuning path: first build +32.8 / +24.3 (19 of 32 boards cleared, 2% close); comebacks at half points +27.6 / +14.0; then brawlers to 5 and Throw Out to 4 / 5. `scripts/brawl-stats.ts` prints where the horde's points come from (damages, the Ballad, Throw Out, hits), throws, grabs, Grog's fall and items used.

**First playtest (Dec 9, three Hard games):** won 82–61, 81–67 and 83–61 (+19 on average; the smart bot's Hard is +9.4), 86, 59 and 49 seconds a possession as the rules sank in. The user: "a pretty good challenge, especially learning how it works", "fairly well balanced, there is pressure throughout"; the late takedowns that pad the score are fine. The games were level around P8 (48–50, 54–54, 51–45), then pulled away once Grog fell (P9 in all three). The damages were about 78% of the horde's points; Throw Out landed 1 of its 7 calls; Brick grabbed nothing (the finisher took the eyed item by default); the Rug never reached the floor (it's due P10, and items stop when Grog falls). Changes from it, Dec 9: the bigger floor and the default above (smart bot +21.6 / +7.2, close 25%; in `brawl-stats` rivals now grab 1–1.5 items a game, against 0, and the Chair's share of item uses fell from about half to a fifth). UI asks: the summary says who used which item, and the plan bar previews the play (who does what, then its points, takedowns, item and stop) with Edit ✎ for the details.

**To watch in playtests:** the rivals almost never grab an item in the bots' games (Coach's Call takes the eyed one), so whether a player lets one go is the open question; Grog falls around P10 in most games.

## Simulator and bots

- **The bots value items in `project`:** an item is a free buff on the play being projected, plus Brick's +4 denied when it's the eyed one. Coach's Call picks the item the same way and the builder's preview says why.
- **A new report:** items used by kind, items Brick got, Throw Outs called / stopped / landed, the stop chance on Throw Out (to see if players leave heroes off the ball), damages per game, and the possession Grog fell.
- **Check the race matters:** if ignoring items (`hordeGrabs` 0 and no item use) wins within 3 of the race plan, items are too weak to teach; raise Brick's +4 before the item effects.
- **Check Throw Out is a choice:** compare the Bouncer half with the bots' defense left at its default count against one extra hero off the ball. If the extra defender never pays, Throw Out's points (3) or the sit-out is too small.

## Tuning knobs (new, placeholders)

All in its own settings group (`tuning.brawl`, prefix `brawl…`, as the Caravan's `wagon…`): `floorMax` (3), `itemsAtTipOff` (Chair, Mug), `itemDrop` (1 a turn), `mugHeal` (6), `potLidArmor` (3), `brickGrab` (+4), `hordeGrabs` (on), `brawlerStep` (2), `brawlerCap` (4), `brawlerHp` (9), `damagesPer` (1), `hardDamages` (+1 per 3), `pickpocketP` (2), `wrestlerArmor` (3), `grogArmor` (1), `throwPoints` (3, Hard 4), `balladBonus` (+3), `balladBreaks` (2).

## Build notes

- **Items are new UI**: the floor panel and an item chip in the builder (and in Coach's Call). It's the one big piece; everything else uses what's there.
- **Throw Out needs a horde step kind of its own** (a landed step that sits a hero out instead of dealing damage). That's the Action Items doc's last refactor piece (Step 3: the horde's step kinds, "when a new encounter needs one"): this is that encounter.
- **Sitting out** exists (the Lair's swallowed hero): reuse it.
- The Ballad uses the shared `countdown()`; the brawlers use `defaultWaves()` like the Caravan.
- Its own enemy kinds (brawler as `minion`, brick, pickpocket, wrestler, grog, lute, knives).

## Open questions

1. **Where it sits.** Recommended: after the Caravan Run, before the full encounters (above). Should the Caravan's final screen then point to it, as Practice's could point to the Caravan?
2. **Brick's grab: any item +4, or each item's own effect for him?** +4 flat, to keep one rule. Revisit only if playtests find it bland.
3. **"Knocked cold" or "taken down"?** Keep "taken down" in the rules and the terms (one word across the game); "out cold" only in the log's flavor and the end line.
4. **Items party-only to start?** Recommended no: the race is what makes the encounter its own, and it teaches reading Horde calls. Keep `hordeGrabs` as the fallback.
5. **Does Throw Out aiming at your last finisher tax the star too much?** It's the hunt's shape (pressure that scales with your best hero), and it costs a possession, not HP. Watch the cold- and hot-star nights.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Tavern Brawl section and an **Items** entry), term pop-ups (Items, the Floor, Damages, Throw Out, Thrown out, the Ballad; Crit, Pierce, Armor, Disabled and Exposed already exist and each item links to them), first-sight cards (the floor, Brick eyeing an item, the first Throw Out with its stop chance), the scouting report, the Encounter screen card, the Powers List doc, and the Practice coach text doc only if it becomes a Practice game.

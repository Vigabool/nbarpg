# The Tavern Brawl: grab a chair

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** A light, funny encounter: every campaign starts in a tavern, and every pickup game is a brawl. It's a second **entry-level** encounter beside the Caravan Run, with one new rule: **loose items** on the floor (the parked **Loose ball** type). All numbers are placeholders for the simulator to tune.

## The story

The party walks into the Prancing Griffin just as a rival adventuring party starts a fight. Chairs fly, mugs fly, and everyone in the room joins in. Nobody dies: a hero or enemy taken down is **knocked cold**. Everything serves that picture:

- **Items on the floor** (chairs, mugs, the chandelier) are free power for whoever grabs them first.
- **The damages:** every brawler standing breaks something each turn, and the horde scores for it (the clock).
- **The rival party** leads the brawl.
- **At halftime the Bouncer** wades in.

The basketball tie is the **pickup game at the local gym**: loose balls, scrappy plays, low stakes.

## Loose items

- **Four items on the floor at tip-off,** and two more at the start of each quarter (the brawl knocks them loose). Each is a card on the board with its icon and effect.
- **A hero grabs an item by being in a play:** the first hero in the play takes the item the player picked (a tap on the item in the builder). Its effect applies to that play, then it's gone.
- **The horde grabs too:** at the end of each enemy turn, the **Rival Fighter** takes the strongest item left, and the horde's next strike uses it.
- So items are a race, every possession: grab the chandelier before they do.

| Item | Effect for the party | For the horde |
| --- | --- | --- |
| 🪑 Chair | +4 damage to the finisher | +4 to its strike |
| 🍺 Mug | Heal the most hurt hero 6 | Heals the most hurt brawler 6 |
| 🛢️ Barrel | The target is Slowed | The target hero can't be an enabler next possession |
| 🕯️ Chandelier | 6 to each of up to three enemies | 6 to each of up to three heroes |
| 🧶 Rug | Every enemy Exposed this possession | Every hero −2 Armor on this strike |

## The damages (the clock)

- **Drunken brawlers** (the minions, 9 HP, worth 1) pour in each quarter. **Each enemy turn, each brawler standing breaks something: 1 point to the horde** (can't be stopped). Clear them and the bill stops growing.
- The tavern's **damages tally** shows on the board ("Damages: 14"), as a joke and a clock.

## The cast (box-score roles): the rival party

| Role (box score) | The Brawl | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Drunken brawlers** | Break things: 1 point a turn each |
| Top scorer | **Brick, the rival Fighter** | Leads the horde's called plays (**Haymaker**); grabs an item each turn |
| Second scorer | **Knives, the rival Rogue** (Q2, Quick) | The second striker |
| Assists leader | **Lute, the rival Bard** | The setup step: **Heckle** (+2 to the strike), and a fuse: **Ballad** next turn gives every rival +2 until he's hit |
| Steals leader | **The Pickpocket** | **Swipe:** grabs an item the party was about to use (the item the builder shows as next-best) unless he's hit first |
| Leading rebounder | **The Arm-Wrestler** | Taunt, Armor 1; never joins the plays |
| Best opposing performance | **Grog, the Bouncer** (halftime) | The boss (below) |

## Halftime: the Bouncer

- **Grog the ogre bouncer** (the boss) wades in to throw everyone out. His **Throw Out** (can't be stopped) picks up a knocked-cold body every other turn, hero or brawler, and throws it through the window: a hero thrown out sits out one possession longer; a brawler thrown out scores nothing for anyone. The horde scores 2 for each hero he throws.
- Two new items: the **keg** (heals every hero 4) and the **mounted antlers** (+6 Pierce to the finisher).
- **Taking Grog down** ends the brawl's escalation: no more brawlers arrive; the ones still standing keep breaking things until they're down.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | The damages; from halftime Grog's throws | Clear brawlers; take Grog down |
| **Telegraphed** | The Ballad; the Pickpocket's Swipe | Hit the Bard or the Pickpocket first |
| **Called plays** | The rivals' plays, armed with grabbed items | **Defense**, and grabbing items first |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Grab everything** (`items`) | The best item every possession | Bigger plays; the rivals' strikes unarmed | Item plays aimed at the wrong targets |
| **Clear the room** (`clear`) | Brawlers, with area damage and the chandelier | The damages stop growing | The rivals get the items |
| **Beat the rivals** (`rivals`) | Brick, Knives, Lute in order, then Grog | Champion takedowns | Brawlers break things all game |

## Why it's entry level

- **One new rule** (items), and items are pure upside: a player who ignores them still plays the core loop.
- **Nobody dies:** knocked cold is the same rule as taken down, with a lighter word, which suits a first encounter.
- **Where it fits:** a second Practice game, an opening week, or the Quick game on a fun night. Its targets sit with the Caravan Run's (about +20 / +10).

## Lessons carried over

- **Every cancellation needs a visible reason.** A swiped item or a horde grab shows in Horde calls before it happens.
- **Simple first.** If the horde grabbing items confuses new players, the horde stops grabbing and items become party-only.

## Tuning knobs (new, placeholders)

`itemsStart` (4), `itemsPerQ` (2), item amounts (chair 4, mug 6, chandelier 6×3, antlers 6), `damagesPer` (1), `throwEvery` (2), `throwPoints` (2), `balladBonus` (2), `hordeGrabs` (1).

## Open questions

1. Should items cost no touch (the item rides the play), as written? Yes, to keep it upside-only.
2. The horde's grab: a fixed rule (the strongest item left) or the item that counters the party's last play? Fixed, to start.
3. Is "knocked cold" worth its own word, or should it stay "taken down" everywhere?

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Tavern Brawl section and an Items entry), term pop-ups (Items, Grab, Damages, Knocked cold, Throw Out, the Ballad, Swipe), the scouting report, the Encounter screen card, the Powers List doc, and the Practice coach text doc if it becomes a Practice game.

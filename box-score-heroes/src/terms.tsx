import { useEffect, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';

/** Game terms a player can tap anywhere they appear in the text. */
export const TERMS: Record<string, { name: string; def: string }> = {
  split: { name: 'Split', def: 'A buff for the finisher: it hits one more enemy. On Smite it also heals one more hero.' },
  sure: { name: 'Sure', def: 'Can’t be evaded by Dodge. As a buff, the finisher’s hits are Sure.' },
  crit: { name: 'Crit', def: 'A buff for the finisher: +50% damage on its hits.' },
  pierce: { name: 'Pierce', def: 'Ignores Armor. As a buff, the finisher’s hits Pierce.' },
  guided: {
    name: 'Guided',
    def: 'A buff from the Cleric’s Guide: the finisher ignores Taunt and hits whoever you aim at. In the Crypt it is Blessed too: its damage is holy.',
  },
  armor: {
    name: 'Armor',
    def: 'Each hit on this target deals that much less. Pierce ignores it. On a hero it lasts through the enemy turn, and Armor on the hero the horde’s play is aimed at adds 5% a point to the stop chance. Provoke’s Armor +3 goes to that hero (the Warrior, if the striker is Taunted).',
  },
  taunt: {
    name: 'Taunt',
    def: 'An enemy that forces single-target hits onto itself while it stands; hits that reach several enemies must include it. Get past it with Guided, by Disabling it, or by taking it down. (Your Warrior’s Provoke Taunts an enemy the other way: it attacks the Warrior.)',
  },
  taunted: { name: 'Taunted', def: 'This enemy attacks the Warrior on the horde’s turn.' },
  quick: {
    name: 'Dodge',
    def: 'The first hit on this enemy each possession misses. A cheap hit first, a Slow, or a Sure hit gets past it. A hero given Dodge (Spacing’s pass) dodges the first horde hit that turn: a stop (not the Troll’s toll or Rampage). The horde’s Hex (Enervate in the Crypt) takes a hero’s Dodge away.',
  },
  block: {
    name: 'Block',
    def: 'When your defense stops the horde’s play and the Warrior, Wizard or Cleric leads it, the log calls it a block (a steal when the Rogue or Ranger leads).',
  },
  exposed: { name: 'Exposed', def: 'Takes +3 from every hit this possession.' },
  marked: { name: 'Marked', def: 'Exposed through the next possession too.' },
  disabled: {
    name: 'Disabled',
    def: 'Out of the horde’s next play, and loses its Taunt or Dodge. A Disabled Wight gives no Unholy Vigor and raises no dead. In the Goblin Raid a Disabled Sapper plants nothing, a Disabled Shaman doesn’t charge its bolt, and a Disabled Troll takes no toll and doesn’t Rampage.',
  },
  slowed: { name: 'Slowed', def: 'Loses Dodge, and its next hit deals half.' },
  toll: {
    name: 'The toll',
    def: 'The Troll guards the Goblin Chieftain: every finisher that damages the Chieftain or the Troll is hit back once that possession (a horde hit: it scores, and it can take the hero down). Dodge can’t avoid it. Disable the Troll to skip it, Taunt it to send the hit to the Warrior, or take the Troll down first.',
  },
  rout: {
    name: 'The rout',
    def: 'Take down the Goblin Chieftain (once he’s in reach) and the army routs: the ram is abandoned, the goblins, the Sappers and the Shaman flee, and no more come (except the Wolf Riders, who still ride in at halftime and raid the town). If the gate has already fallen, the goblins in the town stay and keep pillaging. A berserk Troll is all that’s left: beat it (and any Champions still standing) to destroy the horde.',
  },
  reach: {
    name: 'Out of reach',
    def: 'The Goblin Chieftain leads from behind the lines: nothing you do can touch him (no hit, splash, Split or pick), though he still Rallies and Commands. He comes into reach when the horde calls him as its finisher, which happens once no other Champion can strike and none is still to come: the Hexer, the Sharpshooter and the Q2 Bugbear Brute all have to fall first. Horde calls shows it a possession before he strikes, and he stays in reach from then on. He never steps in mid-turn: if your play takes out the last hitter, the horde has no play that turn, and calls him next.',
  },
  firepot: {
    name: 'Firepot',
    def: 'The Goblin Firebomber’s setup in the horde’s play: 3 damage to every hero before the strike lands. Armor counts (Screen’s Armor +2 for everyone nearly cancels it); Dodge doesn’t avoid it. It scores nothing unless it takes a hero down, but a firepot plus a strike often does. A stop cancels it with the rest of the play; a Disabled Firebomber drops out.',
  },
  firebomber: {
    name: 'Goblin Firebomber',
    def: 'Arrives in Q2 with the Bugbear Brute and hides behind its Taunt. It throws a Firepot (3 to every hero) before the horde’s strike. Low HP: Spacing and Fireball reach it past the Taunt, or a Guided finisher.',
  },
  hunt: {
    name: 'The hunt',
    def: 'In the Goblin Raid’s second half, the horde’s default play (Storm the Walls) goes after your top scorer instead of your most hurt hero, and a hit on them scores 3 more. Horde calls shows who. Spreading your scoring around moves the hunt; a quiet hero is left alone.',
  },
  brute: {
    name: 'Bugbear Brute',
    def: 'Arrives in Q2 to shield the horde: Taunt (a single-target hit must go to it, and a wider one must include it) and Armor 1. It strikes in the horde’s plays. Get past it with a Guided finisher, Disable it (Strip), or take it down; with it gone, the Chieftain is one step closer to having to fight.',
  },
  wolf: {
    name: 'Wolf Riders',
    def: 'Three goblin outriders who ride in at halftime, whatever has happened to the Chieftain: they answer to no one, so the rout doesn’t send them home. While the gate stands, each torches it every enemy turn (it scores like the ram). Once the gate falls or the army routs, each raids the town for 1 a turn. Dodge: the first hit on each one every possession misses, so a splash first (Spacing) opens them for the finisher. Your defense can’t stop them. Worth 2 each.',
  },
  berserk: {
    name: 'Berserk',
    def: 'If the Chieftain falls while his Troll stands, it goes berserk: it can’t be Taunted or Disabled, and every enemy turn it Rampages on the hero who felled him (then whoever hit it last), ignoring Armor. Your defense can’t stop it, and Dodge can’t avoid it.',
  },
  rally: {
    name: 'Rally',
    def: 'Every other enemy turn the Goblin Chieftain brings another goblin to the ram. On the others he Commands the horde’s play (+3).',
  },
  lightningBolt: {
    name: 'Earthquake',
    def: 'The Goblin Shaman charges for an enemy turn, then strikes the gate. A hit of 6 or more while it’s about to strike (🌋 1) breaks the spell and it starts over; a splash won’t.',
  },
  charge: {
    name: 'Charge',
    def: 'A Sapper’s explosive at the gate: it blows on the next enemy turn. Take its HP down to defuse it (+1): a real hit will, a splash like Spacing’s won’t. Kill the Sapper to stop its charges for good.',
  },
  pillage: { name: 'Pillage', def: 'Once the gate falls, every goblin on the field scores 1 each enemy turn.' },
  ritual: {
    name: 'The ritual',
    def: 'The Crypt’s objective. The Necromancer is turning himself into a Lich: until halftime the ritual scores 4 each enemy turn (5 on Hard; 1 more while the Wight stands). Take him down before halftime to break it (+3). Still standing at halftime, he becomes the Lich.',
  },
  reknit: {
    name: 'Reknit',
    def: 'In the Crypt, a wounded skeleton heals to full at the end of every turn: it has to fall in one possession. Fireball, or Spacing → Flurry, takes several at once.',
  },
  destroyHorde: {
    name: 'Destroy the horde',
    def: 'Take down every enemy, with none left to arrive, re-form or rise, and the game ends there: +2 for each possession left (at least +2). Graves, the phylactery and charges don’t count.',
  },
  deadLoose: {
    name: 'The dead are loose',
    def: 'Once the ritual is over (at halftime, or when the Necromancer falls before it), the skeletons still standing attack every enemy turn: each one beyond the first 3 scores 1, up to 8 a turn. Sanctuary holds them back.',
  },
  warded: {
    name: 'Warded',
    def: 'The Necromancer can’t be hit while 3 or more skeletons stand. Fireball clears several at once, and the Shambling Mass eats one a turn. The open graves raise more every turn.',
  },
  phylactery: {
    name: 'Phylactery',
    def: 'The jar that holds the Necromancer’s soul. Only holy damage touches it. While it stands the Lich and the Death Knight take half damage, and the Wraith keeps re-forming. Breaking it scores 4.',
  },
  lich: {
    name: 'Lich',
    def: 'The Necromancer after the ritual completes at halftime. A Death Bolt every enemy turn (1.25× its hit to the lowest-HP hero, ignoring Armor), half damage while the phylactery stands, and worth 8.',
  },
  wraith: {
    name: 'Wraith',
    def: 'The Necromancer after an early takedown: his soul fled into the phylactery. Wail: every enemy turn it hits the lowest-HP hero, ignoring Armor. Intangible. Destroyed, it re-forms the next possession at half HP, worth nothing, while the phylactery stands.',
  },
  restless: {
    name: 'Restless Dead',
    def: 'In the Crypt, a skeleton killed by a weapon hit crumbles into a bone pile and rises next possession with half its HP. Fire or a Blessed finisher destroys it for good, and only then does it score.',
  },
  pile: {
    name: 'Bone pile',
    def: 'A crumbled skeleton. It doesn’t guard the Necromancer, can’t be hit, and rises next possession with half its HP (or at once, at full strength, if the Wight casts Raise Dead).',
  },
  blessed: {
    name: 'Blessed',
    def: 'In the Crypt, a finisher the Cleric’s Guide passed to deals holy damage (as well as being Guided): it deals ×1.5 to the dead, touches the Wraith, and consecrates graves. The Cleric’s own hits are holy too.',
  },
  holy: {
    name: 'Holy damage',
    def: 'A Cleric hit, or a Blessed finisher. It deals ×1.5 to the dead (skeletons and every undead Champion: the Wight, Ghoul, Shambling Mass, Death Knight, Wraith and Lich; not the living Necromancer), touches the Wraith, and is the only thing that consecrates a grave. A Smite that kills one of the dead arcs to the next skeleton, up to 3 kills.',
  },
  fire: { name: 'Fire', def: 'Fireball and Meteor. In the Crypt, fire clears several skeletons at once. In the Dragon’s Lair, dragonkin take half from it.' },
  intangible: {
    name: 'Intangible',
    def: 'The Necromancer’s Wraith: only Wizard spells and holy (Blessed) hits touch it, and the first one makes it solid for the rest of the possession. Other hits pass through it, and a finisher that only passes through is a turnover.',
  },
  raiseDead: { name: 'Raise Dead', def: 'The Wight’s cast when bone piles are on the floor: every pile rises at once, at the HP it had before it crumbled.' },
  unholyVigor: {
    name: 'Unholy Vigor',
    def: 'The Wight’s passive: the ritual scores 1 more each turn while it stands (and isn’t Disabled).',
  },
  enervate: { name: 'Paralyzing Claws', def: 'The Ghoul’s setup: the targeted hero loses a touch and any Dodge, and the next hit +2.' },
  deathBolt: { name: 'Death Bolt', def: 'The Lich, every enemy turn: 1.25× its damage to the lowest-HP hero, ignoring Armor.' },
  consecrate: {
    name: 'Consecrate',
    def: 'Close an open grave for good with holy damage (+3). An open grave raises a skeleton every enemy turn while the ritual lasts. At halftime the open graves sink, and closing them scores nothing after that.',
  },
  touches: {
    name: 'Touches',
    def: 'The 🏀 number on each hero’s card: how many plays the hero can still be in this game, from how much their real player had the ball this week. Every play spends one from each hero in it. Out of touches, a hero can only defend.',
  },
  turnover: {
    name: 'Turnover',
    def: 'Your finisher is evaded by Dodge, or (in the Crypt) passes through the Wraith or hits a grave without holy damage, or (in the Dragon’s Lair) hits a chest its kobolds still guard: the horde scores 2 on the fast break. A cheap hit first, or a Sure finisher, avoids it.',
  },
  bucket: { name: 'Bucket', def: '2 points for a finisher that damages a Champion or the boss. One per finisher, however many it hits.' },
  takedown: {
    name: 'Takedown',
    def: 'Each enemy taken down scores the points (pts) on its card: goblins, skeletons and kobolds 1, Champions 4 or more, the boss most.',
  },
  finisher: { name: 'Finisher', def: 'The last move of a possession and the only one that scores a bucket. Every helper’s buff goes to it.' },
  stop: {
    name: 'Stop',
    def: 'The horde’s play held to nothing. Each hero off the ball adds to the chance (about 12% each, more with a better defensive night, up to 60%): a steal or a block. Armor on the hero the play is aimed at adds 5% a point. Armor at least as big as a hit, or a Dodge, also stops that hit. Each stop starts a fast break.',
  },
  fastBreak: {
    name: 'Fast break',
    def: 'After a stop, your next finisher gets Crit (and Sure, if the play already gives it Crit). After your turnover, the horde gets the fast break.',
  },
  noise: {
    name: 'Noise',
    def: 'In the Dragon’s Lair, loud things fill the sleep meter: opening a chest 3, a kobold taken down 1, a guardian 2, an area move (Spacing, Chain Lightning, Volley, Meteor) 2, and the Scale Priest’s chant 4. When it reaches 30, the Dragon wakes. Single-target plays are quiet. Loose kobolds move to guard chests short of guards, and can lock an opened one again. Tap the sleep meter for this game’s tally.',
  },
  sleepMeter: {
    name: 'Sleep meter',
    def: 'How close the Dragon is to waking: the noise so far, out of 30. The fuller it is, the hotter its sleeping breath. When it fills, it wakes and breathes fire every turn.',
  },
  snore: {
    name: 'Sleeping breath',
    def: 'While the Dragon sleeps, its breath scorches the floor every enemy turn: 1, +1 for every 8 noise on the sleep meter. Your defense can’t stop it; Sanctuary holds it back.',
  },
  fireBreath: {
    name: 'Fire Breath',
    def: 'Once the Dragon wakes, it breathes fire on every hero every enemy turn: about a third of its hit, less each hero’s Armor (Dodge doesn’t avoid it), +1 for every 25 gold you hold, counted every turn. It scores 3, and 4 for each hero it takes down. Awake, the Dragon also strikes in the horde’s called plays.',
  },
  ambush: {
    name: 'Ambush',
    def: 'A hit on the sleeping Dragon deals ×1.5, and it wakes after your play. Area attacks pass a sleeping Dragon by: you have to aim at it.',
  },
  dragonscale: {
    name: 'Dragonscale',
    def: 'Dragonkin (the Dragon, the Magma Drake and the Wyrmling) take half damage from fire: Fireball and Meteor.',
  },
  chest: {
    name: 'Treasure chest',
    def: 'Locked while its kobold guards stand (a hit on a locked chest does nothing, and a finisher like that is a turnover). Loose kobolds move in to guard a chest short of guards, one a turn, and lock it again. Break it open for 2 points and 25 gold, but it’s loud. One chest is a Mimic.',
  },
  mimic: {
    name: 'Mimic',
    def: 'One of the chests has teeth. The first hit reveals it: it bites the hero who struck it (Dodge can’t avoid it), then fights with the horde as a hitter, worth 4. There’s no tell.',
  },
  getaway: {
    name: 'The getaway',
    def: 'You keep the gold you take only if you win, or slay the Dragon (then the 50-gold hoard is yours too). Lose, and it’s all gone. For now gold is a tally; what it buys comes later.',
  },
  shinyThief: {
    name: 'Shiny Thief',
    def: 'The Wyrmling snatches up to 25 of your gold and runs for the hoard. Hit it before the next enemy turn (any damage; it has Dodge, so the first hit misses) and it drops the gold; otherwise it’s gone.',
  },
  chant: {
    name: 'The chant',
    def: 'The Scale Priest begins a chant on one enemy turn and finishes it on the next: 4 noise on the sleep meter (once the Dragon is awake, it heals the Dragon instead). Any damage while it’s about to finish breaks the chant, and it starts over.',
  },
  snare: {
    name: 'Snare',
    def: 'The Kobold Trapper’s trap: it springs on the next enemy turn on the hero who finished your play. A real hit disarms it (+1); a splash won’t. Dodge can’t avoid it.',
  },
  vent: {
    name: 'Fire vent',
    def: 'A trap built into the lair: it erupts every 3 turns on the hero who finished your play. Take its HP down to block it for good (+1). Dodge can’t avoid it.',
  },
  slay: {
    name: 'Slay the Dragon',
    def: 'Take the Dragon down and the heroes win on the spot, whatever the score: +20, the destroy-the-horde bonus (or enough to win), and the 50-gold hoard. It’s very hard: it has several times a Champion’s HP.',
  },
  gorger: {
    name: 'Gorger',
    def: 'A cave worm that rises at halftime, drawn by the fighting (+5 noise). It fed on every body that fell in the first half: each takedown before halftime is a meal (a kobold one, any other foe two), worth +3 HP: 40 HP to start, at most 80, and it digests 1 more a turn for every 4 meals. Each enemy turn it rears at the biggest meal (the hero with the most HP, or a Taunter) and swallows them on the next turn. Take it down for +6 and whoever is inside climbs out.',
  },
  swallow: {
    name: 'Swallowed',
    def: 'A hero inside the Gorger sits out your plays and is digested each enemy turn (its hit, Armor doesn’t help), which scores 2. Any damage to the Gorger, splash included, counts toward cutting them out: 15 frees them (+2). Sanctuary holds the digestion; at 0 HP the hero is gone and the Gorger heals and grows. Stop the swallow before it happens: a single hit of 12 or more on a rearing Gorger breaks its lunge, and so does Disabling it.',
  },
  stoneCircle: {
    name: 'Standing stones',
    def: 'The Standing Stones’ objective: five stones in a row, yours on the left and the horde’s on the right, with the big Great Stone in the middle. Each is a target that never goes down; hits work its Sway (a single-target hit fills most; area moves add a little). Whoever fills a stone’s Sway claims it (+1 for a small stone, +3 for the Great Stone) and scores that much at the end of each of their turns while they hold it. Claim your two small stones to reach the Great Stone; hold it and you can push into theirs. The Great Stone pays double after the eclipse. A hit on a stone scores no bucket.',
  },
  sway: {
    name: 'The Sway',
    def: 'The meter on each stone. Both sides fill it: your single-target hits (1 for every 3 damage over a play) and the horde’s chanters and Rites. Whoever fills it claims the stone. Then only the other side fills it, to take it back, and the holder’s work drains it at half.',
  },
  snipe: {
    name: 'The snipe',
    def: 'Claiming a stone with the horde’s own chanting: let the chanters fill the Sway most of the way, then put in the last of it yourself before their turn. The reverse is the trap: fill it nearly full and pass, and the chanters claim it with your work.',
  },
  briarWard: {
    name: 'Briar ward',
    def: 'The Thorn Druid’s ward on the Great Stone: it soaks your hits on it before they make any Sway, and hits on the Druid tear it before they hurt him. It regrows two turns after it’s torn away while the Druid stands; take him down in that window and it withers for good.',
  },
  boxOut: {
    name: 'Box out',
    def: 'The Stone Guardian, while it stands: your hits on the Great Stone make half the Sway, unless they Pierce.',
  },
  moonshot: {
    name: 'Moonshot',
    def: 'The Moon Archer (from Q2) draws on your top scorer one enemy turn and looses the next: a Sure hit at ×1.5. A hit of 8 or more on the Archer while it draws spoils the shot (a light splash won’t), and so does Disabling it.',
  },
  eclipse: {
    name: 'The eclipse',
    def: 'Halftime at the Standing Stones: the Great Stone pays double from now on, a new wave of chanters steps in, and the Horned King arrives. His Rite pushes the Sway every turn, and while the horde holds the Great Stone he takes a quarter less damage.',
  },
  rite: {
    name: 'Rite',
    def: 'The horde’s push on the Sway beyond the chant: the Thorn Druid’s Rite in Gore (a stop cancels it with the play) and, after the eclipse, the Horned King’s Rite every enemy turn, which nothing stops but taking him down.',
  },
  venom: {
    name: 'Venom',
    def: 'The Hydra’s Fen’s clock: every head standing scores 1 at the end of each enemy turn and the Hydra grows two new heads every turn before halftime (one after). Your defense can’t stop it. Fewer heads is the only answer, and only seared heads stay gone.',
  },
  stump: {
    name: 'Stump',
    def: 'What a head cut without fire or Pierce leaves behind: two heads grow from it at the end of the next enemy turn but one, so you have one more possession to sear it. Only a fire or Piercing hit touches a stump; any other hit does nothing to it. The Lizardfolk tear seared stumps open again, one for every four standing.',
  },
  sear: {
    name: 'Sear',
    def: 'Burning a Hydra’s wound shut. A head cut by fire (Fireball, Meteor) or a Piercing hit (Aimed Shot, Smite, Volley, Deadeye, or a finisher that Read or Frost passed Pierce to) as the play’s main target is seared at once (a spread or split hit leaves a stump); a stump is seared by any fire or Piercing hit (+1). Each seared stump strips a scale from the Heart.',
  },
  scales: {
    name: 'Scales',
    def: 'The Hydra’s Heart’s Armor: 4 at tip-off, one per scale. Each seared stump strips one, and the Lizardfolk tearing a stump open puts one back. Pierce ignores the scales outright.',
  },
  tailSweep: {
    name: 'Tail Sweep',
    def: 'The Hydra’s Tail, from halftime: every other enemy turn, half its hit to every hero (Armor helps, Dodge doesn’t), +3 if it lands. Nothing stops it. With no head standing, the Hydra thrashes and sweeps every turn. Take the Tail down to end it.',
  },
  steal: {
    name: 'Steal',
    def: 'How a stop shows up when the Rogue or Ranger leads the defense; a block when it’s the Warrior, Wizard or Cleric. Either way the horde’s play scores nothing.',
  },
};

/** One plain line per long term: the pop-up shows it first, and the full rule (with its exceptions) under More. */
export const SHORT: Record<string, string> = {
  taunt: 'Single-target hits must go to this enemy while it stands. Get past it with Guided, a Disable, or by taking it down.',
  quick: 'The first hit on this enemy each possession misses, so lead with a cheap hit (Spacing) or a Sure one.',
  block: 'A stop of the horde’s play led by the Warrior, Wizard or Cleric.',
  disabled: 'Sits out the horde’s next play and loses its Taunt or Dodge.',
  toll: 'The Troll hits back once at every finisher that damages the Chieftain or the Troll.',
  rout: 'Take down the Goblin Chieftain and the army flees: the siege ends.',
  reach: 'Nothing can hit the Goblin Chieftain until the horde calls him as its finisher, once its other hitters are down.',
  firepot: '3 damage to every hero before the horde’s strike. A stop cancels it.',
  firebomber: 'Hides behind the Brute’s Taunt and throws a Firepot (3 to every hero) before the horde’s strike.',
  hunt: 'In the second half the horde’s default play goes after your top scorer, and a hit on them scores 3 more.',
  brute: 'Arrives in Q2 with Taunt and Armor 1 to shield the rest of the horde.',
  wolf: 'Three riders with Dodge arrive at halftime and score every enemy turn. Defense can’t stop them.',
  berserk: 'If the Chieftain falls while the Troll stands, it Rampages every turn, and your defense can’t stop it.',
  lightningBolt: 'The Shaman charges for a turn, then shakes the gate. A hit of 6 or more while it’s about to strike breaks the spell.',
  charge: 'A Sapper’s explosive blows on the gate next turn unless a real hit takes its HP down first.',
  ritual: 'The Crypt’s objective: it scores every enemy turn until halftime. Take the Necromancer down before halftime to break it.',
  reknit: 'A wounded skeleton heals to full each turn, so it has to fall in one possession.',
  destroyHorde: 'Take down every enemy and the game ends early, with +2 for each possession left.',
  deadLoose: 'Once the ritual ends, the skeletons still standing score every enemy turn.',
  warded: 'The Necromancer can’t be hit while 3 or more skeletons stand.',
  phylactery: 'The jar holding the Necromancer’s soul: only holy damage breaks it, and while it stands his later forms are tougher.',
  lich: 'The Necromancer after the ritual: a Death Bolt on your lowest-HP hero every enemy turn.',
  wraith: 'The Necromancer’s spirit: it hits your lowest-HP hero every turn, and only Wizard spells and holy hits touch it.',
  restless: 'A skeleton killed by a weapon rises again next possession. Fire or holy damage keeps it down.',
  pile: 'A fallen skeleton that rises next possession. It can’t be hit.',
  blessed: 'A finisher the Cleric’s Guide passed to: its damage is holy.',
  holy: 'Cleric and Blessed hits: ×1.5 against the dead, and the only thing that closes graves.',
  intangible: 'Only Wizard spells and holy hits touch the Wraith.',
  consecrate: 'Close an open grave with holy damage (+3) before it raises more skeletons.',
  touches: 'How many more plays this hero can be in this game. Each play uses one.',
  turnover: 'Your finisher misses (an enemy with Dodge, for one): the horde scores 2.',
  stop: 'Your defense holds the horde’s play to nothing. Each hero off the ball adds to the chance, and so does Armor on the hero it’s aimed at.',
  fastBreak: 'After a stop, your next finisher gets Crit.',
  noise: 'Loud moves fill the sleep meter. At 30 the Dragon wakes.',
  sleepMeter: 'How close the Dragon is to waking: noise so far, out of 30.',
  snore: 'While the Dragon sleeps, its breath scorches the floor every enemy turn, hotter as the noise grows.',
  fireBreath: 'Once awake, the Dragon burns every hero every enemy turn. Defense can’t stop it.',
  chest: 'Locked until its kobold guards are down. Open it for 2 points and 25 gold, but it’s loud.',
  mimic: 'One chest is a monster: it bites whoever opens it, then fights for the horde.',
  getaway: 'You keep your gold only if you win or slay the Dragon.',
  shinyThief: 'The Wyrmling grabs your gold. Hit it before the next enemy turn to get it back.',
  chant: 'The Scale Priest’s two-turn chant adds 4 noise. Any damage while it’s about to finish breaks it.',
  snare: 'A trap that springs next turn on the hero who finished your play. A real hit disarms it.',
  vent: 'Erupts every 3 turns on the hero who finished your play. Take its HP down to block it.',
  slay: 'Take the Dragon down and you win on the spot. It has several times a Champion’s HP.',
  gorger: 'A worm that rises at halftime, bigger for every takedown before it, and swallows a hero.',
  swallow: 'A swallowed hero sits out and takes damage every turn. Hit the Gorger to cut them out.',
  stoneCircle: 'The objective: hit a stone to fill its Sway and claim it, then score every turn you hold it.',
  sway: 'The meter both sides fill. Whoever fills it claims the stone; then the holder can only drain it.',
  snipe: 'Let the chanters fill the Sway, then finish it yourself before their turn.',
  briarWard: 'Soaks your hits on the Great Stone first. It regrows while the Druid stands.',
  boxOut: 'While the Stone Guardian stands, your hits on the Great Stone make half the Sway unless they Pierce.',
  moonshot: 'The Archer’s Sure shot at your top scorer, a turn ahead. A hit of 8+ spoils it.',
  eclipse: 'Halftime: the Great Stone pays double and the Horned King arrives.',
  rite: 'A push on the Sway for the horde: the Druid’s in Gore, the King’s every turn.',
  venom: 'Every head standing scores 1 a turn. Cut heads, and sear them.',
  stump: 'A cut head’s stump regrows two heads unless fire or Pierce sears it.',
  sear: 'Fire or Pierce burns a Hydra’s wound shut: no heads grow back.',
  scales: 'The Heart’s Armor. Each seared stump strips one; Pierce ignores them.',
  tailSweep: 'From halftime, the Tail hits every hero every other turn. It can’t be stopped.',
  steal: 'A stop of the horde’s play led by the Rogue or Ranger.',
};

/** How each term is written in the text (longest first, so "Strip the Ball" wins over shorter words). */
const FORMS: [string, string][] = [
  ['Fast break', 'fastBreak'],
  ['fast break', 'fastBreak'],
  ['Steal', 'steal'],
  ['the toll', 'toll'],
  ['The toll', 'toll'],
  ['top scorer', 'hunt'],
  ['Goblin Firebomber', 'firebomber'],
  ['Firebomber', 'firebomber'],
  ['Firepot', 'firepot'],
  ['out of reach', 'reach'],
  ['Out of reach', 'reach'],
  ['Bugbear Brute', 'brute'],
  ['Wolf Riders', 'wolf'],
  ['Wolf Rider', 'wolf'],
  ['army routs', 'rout'],
  ['sleep meter', 'sleepMeter'],
  ['Sleep meter', 'sleepMeter'],
  ['sleeping breath', 'snore'],
  ['Sleeping breath', 'snore'],
  ['Fire Breath', 'fireBreath'],
  ['Dragonscale', 'dragonscale'],
  ['ambush', 'ambush'],
  ['Ambush', 'ambush'],
  ['Mimic', 'mimic'],
  ['Gorger', 'gorger'],
  ['swallows', 'swallow'],
  ['Swallowed', 'swallow'],
  ['swallowed', 'swallow'],
  ['the getaway', 'getaway'],
  ['The getaway', 'getaway'],
  ['Shiny Thief', 'shinyThief'],
  ['Slay the Dragon', 'slay'],
  ['slay the Dragon', 'slay'],
  ['Fire vent', 'vent'],
  ['fire vent', 'vent'],
  ['snare', 'snare'],
  ['Snare', 'snare'],
  ['chant', 'chant'],
  ['noise', 'noise'],
  ['Noise', 'noise'],
  ['routs', 'rout'],
  ['berserk', 'berserk'],
  ['Berserk', 'berserk'],
  ['Rampages', 'berserk'],
  ['Rampage', 'berserk'],
  ['Rallies', 'rally'],
  ['Rally', 'rally'],
  ['Earthquake', 'lightningBolt'],
  ['defuses', 'charge'],
  ['defused', 'charge'],
  ['pillages', 'pillage'],
  ['Split', 'split'],
  ['Sure', 'sure'],
  ['Crit', 'crit'],
  ['Pierces', 'pierce'],
  ['Pierce', 'pierce'],
  ['Guided', 'guided'],
  ['Armored', 'armor'],
  ['Armor', 'armor'],
  ['Taunted', 'taunted'],
  ['Taunting', 'taunt'],
  ['Taunts', 'taunt'],
  ['Taunt', 'taunt'],
  ['Dodges', 'quick'],
  ['Dodged', 'quick'],
  ['Dodge', 'quick'],
  ['Blocked', 'block'],
  ['Block', 'block'],
  ['Exposed', 'exposed'],
  ['Exposes', 'exposed'],
  ['Marked', 'marked'],
  ['Disabled', 'disabled'],
  ['Disables', 'disabled'],
  ['Slowed', 'slowed'],
  ['Slows', 'slowed'],
  ['Restless Dead', 'restless'],
  ['Restless', 'restless'],
  ['bone piles', 'pile'],
  ['bone pile', 'pile'],
  ['Bone piles', 'pile'],
  ['Raise Dead', 'raiseDead'],
  ['Unholy Vigor', 'unholyVigor'],
  ['Paralyzing Claws', 'enervate'],
  ['Enervate', 'enervate'],
  ['Death Bolt', 'deathBolt'],
  ['reknit', 'reknit'],
  ['reknits', 'reknit'],
  ['Destroy the horde', 'destroyHorde'],
  ['Destroys the horde', 'destroyHorde'],
  ['horde is destroyed', 'destroyHorde'],
  ['dead are loose', 'deadLoose'],
  ['loose dead', 'deadLoose'],
  ['ritual', 'ritual'],
  ['Ritual', 'ritual'],
  ['Warded', 'warded'],
  ['warded', 'warded'],
  ['ward', 'warded'],
  ['phylactery', 'phylactery'],
  ['Phylactery', 'phylactery'],
  ['Lich', 'lich'],
  ['Wraith', 'wraith'],
  ['Blessed', 'blessed'],
  ['holy', 'holy'],
  ['Holy', 'holy'],
  ['fire', 'fire'],
  ['Intangible', 'intangible'],
  ['consecrates', 'consecrate'],
  ['consecrated', 'consecrate'],
  ['Consecrate', 'consecrate'],
  ['Standing stones', 'stoneCircle'],
  ['Stone circle', 'stoneCircle'],
  ['the Sway', 'sway'],
  ['The Sway', 'sway'],
  ['the snipe', 'snipe'],
  ['The snipe', 'snipe'],
  ['a snipe', 'snipe'],
  ['briar ward', 'briarWard'],
  ['boxes out', 'boxOut'],
  ['Boxes out', 'boxOut'],
  ['Moonshot', 'moonshot'],
  ['venom', 'venom'],
  ['stumps', 'stump'],
  ['stump', 'stump'],
  ['seared', 'sear'],
  ['sears', 'sear'],
  ['sear', 'sear'],
  ['scales', 'scales'],
  ['Tail Sweep', 'tailSweep'],
  ['the eclipse', 'eclipse'],
  ['The eclipse', 'eclipse'],
  ['Rite', 'rite'],
  ['a stop', 'stop'],
  ['🏀 touches', 'touches'],
  ['Touches', 'touches'],
  ['Turnover', 'turnover'],
  ['turnover', 'turnover'],
  ['bucket', 'bucket'],
  ['takedowns', 'takedown'],
  ['takedown', 'takedown'],
  ['finishers', 'finisher'],
  ['Finishers', 'finisher'],
  ['finisher', 'finisher'],
  ['Finisher', 'finisher'],
];
const FORM_KEY = new Map(FORMS);
const PATTERN = new RegExp(
  `\\b(${[...FORMS]
    .sort((a, b) => b[0].length - a[0].length)
    .map((f) => f[0])
    .join('|')})\\b`,
  'g',
);

// A tiny store for the open term, so any component can open it without passing props down.
let open: string | null = null;
const listeners = new Set<() => void>();
export function showTerm(key: string | null) {
  open = key;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** One tappable term. It's a span, not a button, so it can sit inside cards that are buttons themselves. */
export function Term(props: { k: string; children: ReactNode }) {
  const tap = (e: MouseEvent | KeyboardEvent) => {
    e.stopPropagation();
    e.preventDefault();
    showTerm(props.k);
  };
  return (
    <span
      className="term"
      role="button"
      tabIndex={0}
      aria-label={`${TERMS[props.k].name}: what it means`}
      onClick={tap}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') tap(e);
      }}
    >
      {props.children}
    </span>
  );
}

/** Text with its game terms highlighted and tappable. */
export function Rich(props: { children: string | undefined | null }) {
  const text = props.children ?? '';
  const out: ReactNode[] = [];
  let last = 0;
  // Only a term's first mention in a passage is highlighted, so dense text stays readable.
  const seen = new Set<string>();
  for (const m of text.matchAll(PATTERN)) {
    const at = m.index ?? 0;
    const key = FORM_KEY.get(m[0])!;
    if (seen.has(key)) continue;
    seen.add(key);
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <Term key={at} k={key}>
        {m[0]}
      </Term>,
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** The pop-up definition, mounted once at the top of the app. */
export function TermLayer() {
  const key = useSyncExternalStore(subscribe, () => open);
  useEffect(() => {
    if (!key) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') showTerm(null);
    };
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
    };
  }, [key]);
  if (!key) return null;
  const t = TERMS[key];
  return (
    <div className="termback" onClick={() => showTerm(null)}>
      <div className="termpop" role="dialog" aria-label={t.name} onClick={(e) => e.stopPropagation()}>
        <div className="termhead">
          <strong>{t.name}</strong>
          <button className="btn" onClick={() => showTerm(null)}>
            Got it
          </button>
        </div>
        <TermBody key={key} k={key} />
      </div>
    </div>
  );
}

/** The rule in one line, and the full text (its exceptions and edge cases) under More. Short terms show whole. */
function TermBody(props: { k: string }) {
  const [more, setMore] = useState(false);
  const short = SHORT[props.k];
  const def = TERMS[props.k].def;
  if (!short) {
    return (
      <p className="small">
        <Rich>{def}</Rich>
      </p>
    );
  }
  return (
    <>
      <p className="small term-short">
        <Rich>{short}</Rich>
      </p>
      {more ? (
        <p className="small muted">
          <Rich>{def}</Rich>
        </p>
      ) : (
        <button className="linkish small" aria-expanded={false} onClick={() => setMore(true)}>
          The full rule ▾
        </button>
      )}
    </>
  );
}

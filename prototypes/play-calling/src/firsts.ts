import { CLASS_INFO } from './content';
import { charges, gorgerOf, huntStarOf, onField, riders, traps, wardCount, type Game } from './engine';

/*
 * First-sight cards (Dec 5, teaching phase 2): the first time a player meets a mechanic mid-game, a card says what it is
 * and what to do about it. Each shows once per player (`Saved.seen`); "No more of these" turns them all off. They wait
 * while the Practice game's coach is talking and while a wave banner is up, and never show on the first possession (the
 * plan screen's scouting report covers the start). The first card whose test passes is the one shown.
 */
export interface First {
  id: string;
  title: string;
  when: (g: Game) => boolean;
  text: (g: Game) => string;
}

const siege = (g: Game) => !!g.siege;
const crypt = (g: Game) => g.encounter === 'crypt';
const on = (g: Game, kind: string) => onField(g).find((e) => e.kind === kind);

export const FIRSTS: First[] = [
  // Everywhere
  {
    id: 'hero-down',
    title: '🚑 A hero is down',
    when: (g) => Object.values(g.heroes).some((h) => !h.out && h.benched > 0),
    text: () =>
      'The horde scored 4 for the takedown, and the hero sits out the next 3 possessions (everyone is back at halftime). The hero with 🎯 on their chip is the horde’s target: a Taunt sends the strike to the Warrior, and more heroes on defense means a better chance to stop it.',
  },
  {
    id: 'touches-out',
    title: '🏀 Out of touches',
    when: (g) => Object.values(g.heroes).some((h) => !h.out && h.touches === 0),
    text: () =>
      'Every play a hero is in uses one of their touches, set by how much the real player had the ball this week. Out of touches, a hero can only defend. Spread the ball, and save a scarce hero for the plays only they can make.',
  },
  // The Goblin Raid
  {
    id: 'charge',
    title: '🧨 A charge is planted',
    when: (g) => siege(g) && charges(g).length > 0,
    text: (g) =>
      `It blows next turn and hits the gate hard, and defense can’t stop it. Hit the charge (${g.tuning.chargeHp} HP; a splash won’t do it) or take down its Sapper first.`,
  },
  {
    id: 'bolt',
    title: '🌋 Earthquake next turn',
    when: (g) => siege(g) && !!onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1),
    text: () => 'The Shaman’s Earthquake hits the gate next turn. A hit of 6 or more on the Shaman this possession breaks it.',
  },
  {
    id: 'breach',
    title: '🚪 The gate has fallen',
    when: (g) => siege(g) && !!g.siege?.gate.breached,
    text: (g) =>
      `The horde scored +${g.tuning.breachBonus}, and the fight moves into the streets: every goblin on the field pillages for 1 a turn (at most ${g.tuning.pillageCap}). Clear goblins, and keep scoring. The game isn’t over.`,
  },
  {
    id: 'brute',
    title: '🐻 The Bugbear Brute has Taunt',
    when: (g) => siege(g) && !!on(g, 'brute'),
    text: () =>
      'Your single-target hits must go to it unless the finisher is Guided, and wider ones must include it. It shields everything behind it, the Firebomber too. It’s the last hitter to clear before the Chieftain steps in.',
  },
  {
    id: 'firebomber',
    title: '🔥 The Goblin Firebomber',
    when: (g) => siege(g) && !!on(g, 'firebomber'),
    text: (g) =>
      `Its Firepot hits every hero for ${g.tuning.fbSplash} before the horde’s strike (Armor counts). It’s part of the horde’s called play, so a stop cancels it.`,
  },
  {
    id: 'chief-reach',
    title: '👑 The Chieftain steps in',
    when: (g) => siege(g) && !!g.tuning.chiefAloof && !!onField(g).find((e) => e.kind === 'chieftain' && !e.aloof),
    text: () =>
      'He’s the horde’s called finisher now, so you can hit him. Take him down and the army routs. The Troll hits back every finisher that damages him (Disable the Troll to skip it, or Taunt it onto the Warrior), and if he falls while the Troll stands, it goes berserk: take the Troll down first, or be ready for it.',
  },
  {
    id: 'rout',
    title: '🏳 The army routs',
    when: (g) => !!g.siege?.routed,
    text: () =>
      'The siege stops and no more goblins come. If the Troll still stands it goes berserk: a Rampage every turn on whoever hit it last, ignoring Armor, until it falls.',
  },
  {
    id: 'wolves',
    title: '🐺 Wolf Riders',
    when: (g) => siege(g) && riders(g).length > 0,
    text: (g) =>
      `Dodge (the first hit on each misses) and ${g.tuning.wolfHp} HP. While the gate stands they torch it; after a breach or a rout they raid the town every turn. They don’t leave in a rout, so the game isn’t won until they’re down.`,
  },
  {
    id: 'hunt',
    title: '🎯 The hunt',
    when: (g) => siege(g) && !!huntStarOf(g),
    text: (g) => {
      const star = huntStarOf(g);
      return `In the second half the horde goes after your top scorer${star ? `, the ${CLASS_INFO[star].name}` : ''}, and a hit on them scores +${g.tuning.huntBonus}. Spread your scoring to move the hunt, or keep more heroes back to stop it.`;
    },
  },
  // The Crypt
  {
    id: 'reknit',
    title: '💀 Skeletons reknit',
    when: (g) => crypt(g) && g.possession >= 1 && wardCount(g) > 0,
    text: () =>
      'A wounded skeleton heals to full at the end of every possession, so finish each one in the play that hits it. Area moves (Fireball, or Spacing → Flurry) clear several at once.',
  },
  {
    id: 'graves-sink',
    title: '⚰️ Last chance for the graves',
    when: (g) => crypt(g) && g.possession === 5 && onField(g).some((e) => e.kind === 'grave'),
    text: () => 'The open graves sink at halftime, so closing one (holy damage: +3) only scores this possession.',
  },
  {
    id: 'wraith',
    title: '👻 The Necromancer rises as a Wraith',
    when: (g) => crypt(g) && !!on(g, 'wraith'),
    text: () => 'His soul is in the phylactery: while it stands, he keeps coming back. Break the phylactery to finish him for good.',
  },
  {
    id: 'lich',
    title: '☠️ The Lich',
    when: (g) => crypt(g) && g.ritual.phase === 'lich',
    text: (g) =>
      `The Necromancer finished his ritual. The Lich casts a Death Bolt every turn (it ignores Armor, and defense can’t stop it), and is worth ${g.tuning.lichPoints} to take down.`,
  },
  {
    id: 'loose-dead',
    title: '💀 The dead are loose',
    when: (g) => crypt(g) && g.ritual.phase !== 'ritual' && wardCount(g) > g.tuning.deadLooseFree,
    text: (g) => `With the ritual over, every skeleton beyond the first ${g.tuning.deadLooseFree} scores 1 for the horde each turn. Clear them as you go.`,
  },
  // The Dragon's Lair
  {
    id: 'awake',
    title: '🐉 The Dragon is awake',
    when: (g) => !!g.lair?.awake,
    text: () =>
      'Its Fire Breath hits every hero every turn, harder the more gold you hold, and it strikes in the horde’s called plays, so defense matters again. Slay it and you win on the spot, with the hoard.',
  },
  {
    id: 'mimic',
    title: '📦 A Mimic',
    when: (g) => !!g.lair && !!on(g, 'mimic'),
    text: () => 'That chest was a Mimic: it bit the hero who opened it, and now it joins the horde’s plays. Take it down like a Champion.',
  },
  {
    id: 'steal',
    title: '🪙 The Wyrmling stole gold',
    when: (g) => !!g.lair && onField(g).some((e) => (e.carrying ?? 0) > 0),
    text: () => 'Hit it before the next enemy turn and it drops the gold. Careful: it has Dodge, so the first hit on it misses.',
  },
  {
    id: 'snare',
    title: '🪤 A snare',
    when: (g) => !!g.lair && traps(g).some((e) => e.kind === 'trap'),
    text: () => 'It springs next turn on the hero who finished your play. Any real hit disarms it (+1); a splash won’t.',
  },
  {
    id: 'vent',
    title: '♨️ A fire vent',
    when: (g) => !!g.lair && traps(g).some((e) => e.kind === 'vent'),
    text: () => 'It erupts every few turns on the hero who finished your play. Take its HP down to block it for good (+1).',
  },
  {
    id: 'gorger',
    title: '🪱 The Gorger rises',
    when: (g) => !!gorgerOf(g),
    text: (g) =>
      `Each turn it rears at the biggest meal and swallows them next turn, unless one hit of ${g.tuning.gorgerBreak} or more, or a Disable, breaks the lunge. A swallowed hero sits out until enough damage on the Gorger cuts them out.`,
  },
];

/** The card to show now: the first unseen one whose test passes. */
export function nextFirst(g: Game, seen: string[]): First | null {
  if (g.phase !== 'party' || g.possession === 0) return null;
  return FIRSTS.find((f) => !seen.includes(f.id) && f.when(g)) ?? null;
}

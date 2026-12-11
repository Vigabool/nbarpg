/** The Dragon's Lair's own words and plays: its cast, the horde's plays, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Dragon's Lair: 'heist' plays quietly for chests and guards and lets the dragon sleep; 'grab'
 * plays loud for takedowns and lets it wake; 'slayer' ambushes the dragon and tries to slay it.
 */
export type LairPath = 'heist' | 'grab' | 'slayer';

/** The Dragon's Lair's cast: the same roles, guarding a sleeping dragon's hoard. */
export const LAIR_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Kobold',
    icon: '🦎',
    job: 'Guards a treasure chest: the chest can’t be touched until its kobolds are down. Every takedown makes noise.',
  },
  shaman: {
    name: 'Scale Priest',
    icon: '🛐',
    mirrors: 'assists leader',
    job: 'Chants to wake the dragon: a turn to begin, then the chant fills the sleep meter. Any damage breaks the chant and it starts over. Disabled, it doesn’t chant.',
  },
  hexer: {
    name: 'Kobold Firecaller',
    icon: '🔥',
    mirrors: 'top scorer',
    job: 'Setup: Scorch Exposes a hero for the hit after it, and takes away its Dodge. Hits when no one else can.',
  },
  sharpshooter: {
    name: 'Kobold Trapper',
    icon: '🪤',
    mirrors: 'second scorer',
    job: 'Arrives in Q2 and sets a snare every other turn: it springs on the next enemy turn on the hero who finished your play, unless a hit disarms it first. Kill the Trapper and the snares stop.',
  },
  cutthroat: {
    name: 'Wyrmling',
    icon: '🦖',
    mirrors: 'steals leader',
    job: 'Shiny Thief: once you have gold, it snatches some and runs for the hoard. Take it down before the next enemy turn or that gold is gone. Dodge: the first hit on it each possession misses. Dragonkin: fire deals half.',
  },
  ogre: {
    name: 'Magma Drake',
    icon: '🌋',
    mirrors: 'leading rebounder',
    job: 'The guardians’ muscle: the horde’s main hitter. Armor 1. Dragonkin: fire deals half.',
  },
  dragon: {
    name: 'Dragon',
    icon: '🐉',
    mirrors: 'best opposing performance',
    job: 'Asleep on its hoard. Its sleeping breath scorches the floor every turn, hotter as the sleep meter fills. Area attacks pass it by. A hit while it sleeps is an ambush (bonus damage) and wakes it. Awake, it breathes fire on every hero every turn, hotter for the gold you took. Huge HP; dragonkin take half from fire. Slay it and the heroes win, with the hoard.',
    recapDown: 'the Dragon slain',
  },
  chest: {
    object: true,
    name: 'Treasure chest',
    icon: '🧰',
    job: 'Locked while its kobold guards stand. Break it open for a few points and gold: you keep the gold only if you win or slay the dragon. Opening it is loud.',
    recapDown: 'chest opened',
    summaryDown: { one: '{name} broken' },
  },
  mimic: {
    name: 'Mimic',
    icon: '👅',
    job: 'A chest with teeth. It bit the hero who opened it, and now it fights with the horde: a hitter in its plays.',
  },
  trap: {
    object: true,
    name: 'Snare',
    icon: '🪤',
    job: 'A Kobold Trapper’s snare: it springs on the next enemy turn on the hero who finished your play. Any real hit disarms it (+1); a splash won’t. Dodge can’t avoid it.',
    recapDown: 'snare disarmed',
    summaryDown: { one: '{name} broken' },
  },
  vent: {
    object: true,
    name: 'Fire vent',
    icon: '♨️',
    job: 'A trap built into the lair: it erupts every few turns on the hero who finished your play. Take its HP down to block it for good (+1). Dodge can’t avoid it.',
    recapDown: 'vent blocked',
  },
  gorger: {
    name: 'Gorger',
    icon: '🪱',
    job: 'A cave worm from under the lair, drawn up by the fighting at halftime: bigger for every body the first half left on the floor. It rears at the biggest meal (the hero with the most HP) and swallows them next turn unless a hit of 12 or more lands on it or it’s Disabled. Inside, the hero is out of the game and digested every turn until 15 damage on the Gorger cuts them out.',
  },
};

/** The Dragon's Lair's playbook: the guardians defend the hoard. */
export const LAIR_PLAYS: HordePlay[] = [
  {
    id: 'hunt',
    short: 'you open a chest',
    name: 'Stop, Thief!',
    when: 'a hero opened a chest or took down 2 or more guards last possession',
    target: 'disruptor',
    steps: [
      { actors: ['hexer'], kind: 'hex', optional: true },
      { actors: ['ogre', 'mimic', 'hexer', 'sharpshooter'], kind: 'hit' },
    ],
  },
  {
    id: 'healer',
    short: 'Cleric heals 10+',
    name: 'Cut Off the Healer',
    when: 'the Cleric healed 10 or more last possession',
    target: 'cleric',
    steps: [
      { actors: ['hexer'], kind: 'hex', optional: true },
      { actors: ['ogre', 'mimic', 'hexer', 'sharpshooter'], kind: 'hit' },
    ],
  },
  {
    id: 'pound',
    short: 'default',
    name: 'Guard the Hoard',
    when: 'otherwise',
    target: 'lowest',
    steps: [
      { actors: ['hexer'], kind: 'hex', optional: true },
      { actors: ['ogre', 'mimic', 'hexer', 'sharpshooter'], kind: 'hit' },
    ],
  },
];

/** The Dragon's Lair: Shut It Down strips a Champion out of the horde's play. +14.3 / −0.5 (+18.0 / +3.2). */
export const LAIR_PLAYBOOK = ['critical-taunt', 'kick-out', 'shut-it-down', 'split-crit-shot'];

/** The bots' plans for the Lair (the reference run and the simulators play them). */
const LAIR_PLANS: Plan<'dragon-lair', LairPath>[] = [
  {
    id: 'dl-heist',
    encounter: 'dragon-lair',
    name: 'Clean heist',
    idea: 'Stay quiet and let the dragon sleep: single-target plays on the guards, the chests and the guardians, interrupt the Scale Priest’s chant, and keep the Wyrmling off your gold.',
    playbook: ['critical-taunt', 'marked-man', 'shut-it-down', 'twin-smite'],
    path: 'heist',
  },
  {
    id: 'dl-grab',
    encounter: 'dragon-lair',
    name: 'Smash and grab',
    idea: 'Play loud for takedowns: Fireball and Spacing clear the kobolds, and the dragon wakes when it wakes. Survive its Fire Breath on the lead.',
    playbook: ['critical-taunt', 'kick-out', 'spread-the-floor', 'twin-smite'],
    path: 'grab',
  },
  {
    id: 'dl-slayer',
    encounter: 'dragon-lair',
    name: 'Dragonslayer',
    idea: 'Ambush the sleeping dragon with your biggest single-target plays and keep hitting it until it falls: slaying it wins the game and the hoard.',
    playbook: ['critical-taunt', 'marked-man', 'frost-bolt', 'crack-the-shell'],
    path: 'slayer',
  },
  {
    id: 'dl-user',
    encounter: 'dragon-lair',
    name: 'Your book',
    idea: 'The user’s playbook (Dec 5: Critical Taunt, Provocative, Kick Out, Split Crit Shot), played loud for takedowns: Spacing and Fireball on the guards, the Gorger and the dragon after halftime.',
    playbook: ['critical-taunt', 'provocative', 'kick-out', 'split-crit-shot'],
    path: 'grab',
  },
];

export const LAIR_CONTENT: EncounterContent<'dragon-lair', LairPath> = {
  id: 'dragon-lair',
  plans: LAIR_PLANS,
  horde: { boss: { kind: 'dragon', hp: [64, 81, 96, 112, 128], damage: [8, 9, 10, 12, 13] } },
  info: LAIR_INFO,
  plays: LAIR_PLAYS,
  playbook: LAIR_PLAYBOOK,
  words: { name: 'The Dragon’s Lair', nameIn: 'the Dragon’s Lair', minionJob: 'guard the chests', objective: 'snore', minionScore: 'pillage' },
  actions: {
    sanctuary:
      '8 damage; for this and the next enemy turn every hero has Armor +3 and the Dragon’s sleeping breath is held back. Once it’s awake, Fire Breath still comes, less the Armor',
  },
  fireNote: 'half against dragonkin',
};

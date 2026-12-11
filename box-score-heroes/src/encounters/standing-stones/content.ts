/** The Standing Stones' own words and plays: its cast, the horde's play, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Standing Stones: 'hold' works the stones (the Druid early, then the Sway, the Great Stone first);
 * 'clear' keeps the ring clear and takes Champions, working the stones only when one claims; 'eclipse' takes Champions in
 * the first half and seizes the Great Stone around halftime, when it pays double and the King loses his blessing.
 */
export type StonesPath = 'hold' | 'clear' | 'eclipse';

/** The Standing Stones' cast: the Antlered Host and the ring itself. */
export const STONES_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Chanter',
    icon: '🌿',
    job: 'A Thornfolk chanter. Each one in the ring pushes the Sway 1 toward the horde at the start of its turn, the turn it steps in too. Two step in every turn (the ring holds five) until the Horned King falls. A finisher that only hits chanters scores no bucket, just their takedowns.',
  },
  circle: {
    name: 'Standing stone',
    icon: '🪨',
    object: true,
    job: 'One of five standing stones in a row, your end on the left, the horde’s on the right: the objective. Only the two at the front are in play. Hits on one work its Sway (1 for every 5 damage over a play; defending a stone you hold works at half); area moves reach it too, for a little. Fill the Sway to claim it and score every possession you hold it. The small stones pay little; the Great Stone in the middle pays a lot. A stone never goes down and scores no bucket.',
    recapDown: 'the stones',
  },
  hexer: {
    name: 'Antlered Champion',
    icon: '🦌',
    mirrors: 'top scorer',
    job: 'Leads Gore: a strike on the hero who last worked the Sway. Antlers aren’t dodged (Sure); your defense can still stop it.',
  },
  cutthroat: {
    name: 'Fey Trickster',
    icon: '🧚',
    mirrors: 'steals leader',
    job: 'Slips in on the second possession: strikes in Gore when the Champion can’t. Dodge: the first hit on it each possession misses.',
  },
  shaman: {
    name: 'Thorn Druid',
    icon: '🌿',
    mirrors: 'assists leader',
    job: 'Grows the briar ward on the Great Stone (your attacks on it tear through it first) and keeps it around himself too: hits on him tear the ward before they hurt him. He regrows it 2 turns after it’s torn away. In Gore he chants the Rite first: the Sway +2 toward the horde, unless the play is stopped. Take him down: no more ward, no more Rite.',
  },
  ogre: {
    name: 'Stone Guardian',
    icon: '🗿',
    mirrors: 'leading rebounder',
    job: 'Boxes out the Great Stone: while it stands, your hits on it work half as much Sway, unless they Pierce. Armor 2. Never joins the horde’s plays, but it’s worth a Champion’s points.',
  },
  sharpshooter: {
    name: 'Moon Archer',
    icon: '🌙',
    mirrors: 'second scorer',
    job: 'From Q2. Moonshot: draws on your top scorer one turn and looses the next (Sure, ×1.5), unless a hit of 8 or more on the Archer spoils it first. Strikes in Gore too.',
  },
  hornedKing: {
    name: 'Horned King',
    icon: '👑',
    mirrors: 'best opposing performance',
    job: 'The boss. Steps into the ring at the eclipse (halftime) and leads Gore. His Rite pushes the horde’s front stone 3 every turn, and nothing stops it. Blessed by the Great Stone: while the horde holds it, he takes a quarter less damage. Take him down and the Host breaks: no more chanters step in.',
    recapDown: 'the Horned King falls, the Host breaks',
  },
};

const STRIKERS: EnemyKind[] = ['hornedKing', 'hexer', 'cutthroat', 'sharpshooter', 'shaman'];

/** The horde's one play: the Druid's Rite, then Gore on whoever last worked the Sway. */
const STONES_PLAYS: HordePlay[] = [
  {
    id: 'gore',
    short: 'every turn',
    name: 'Gore',
    when: 'every turn: the Druid’s Rite pushes the Sway, then a Sure strike on the hero who last worked the stones',
    target: 'worker',
    steps: [
      { actors: ['shaman'], kind: 'rite', optional: true },
      { actors: STRIKERS, kind: 'hit' },
    ],
  },
];

/** The suggested book: Critical Taunt and Kick Out (the user's core), Split Crit Shot and Crack the Shell for the stones (Pierce). */
const STONES_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'crack-the-shell'];

const STONES_PLANS: Plan<'standing-stones', StonesPath>[] = [
  {
    id: 'ss-hold',
    encounter: 'standing-stones',
    name: 'Hold the stones',
    idea: 'Take the Druid down early, claim your two small stones, then take the Great Stone with Piercing single-target plays and keep it.',
    playbook: STONES_PLAYBOOK,
    path: 'hold',
  },
  {
    id: 'ss-clear',
    encounter: 'standing-stones',
    name: 'Clear the ring',
    idea: 'Area moves on the chanters and takedowns on the Champions; work the stones only when a play can claim (the snipe).',
    playbook: STONES_PLAYBOOK,
    path: 'clear',
  },
  {
    id: 'ss-eclipse',
    encounter: 'standing-stones',
    name: 'Seize the eclipse',
    idea: 'Takedowns in the first half, the Great Stone around halftime, when it pays double and the King loses his blessing.',
    playbook: STONES_PLAYBOOK,
    path: 'eclipse',
  },
];

export const STONES_CONTENT: EncounterContent<'standing-stones', StonesPath> = {
  id: 'standing-stones',
  plans: STONES_PLANS,
  horde: {
    // The Horned King: about the Chieftain's size (placeholders for the simulator).
    boss: { kind: 'hornedKing', hp: [40, 50, 60, 70, 80], damage: [9, 11, 13, 15, 17] },
  },
  info: STONES_INFO,
  plays: STONES_PLAYS,
  playbook: STONES_PLAYBOOK,
  words: {
    name: 'The Standing Stones',
    nameIn: 'the Standing Stones',
    minionJob: 'chant in the ring',
    minionsLabel: 'Chanters',
    toObjective: 'into the ring',
    onObjective: 'in the ring',
    objective: 'the stones',
    minionScore: 'the stones',
  },
};

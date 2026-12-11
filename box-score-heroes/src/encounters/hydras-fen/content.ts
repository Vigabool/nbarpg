/** The Hydra's Fen's own words and plays: its cast, the horde's play, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Hydra's Fen: 'sear' cuts heads with fire or Pierce and sears every stump; 'heart' goes after
 * the Heart through its scales and lets the heads run; 'grow' takes heads down however it can, for the takedown points.
 */
export type HydraPath = 'sear' | 'heart' | 'grow';

/** The Hydra's Fen's cast: the Hydra's heads, its Tail and its Heart, and the lizardfolk who tend it. */
export const HYDRA_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Lizardfolk',
    icon: '🦎',
    job: 'Wades in with each quarter. While three or more Lizardfolk stand, they tear a seared stump open each enemy turn (two heads regrow from it unless you sear it again). Thin them below three, or Disable one. A finisher that only hits Lizardfolk scores no bucket, just their takedowns.',
  },
  hexer: {
    name: 'Venom Head',
    icon: '🐍',
    mirrors: 'top scorer',
    job: 'A head: it drips venom every enemy turn while it stands. Leads Hydra Strike, a strike on the hero who last cut a head. Cut it with fire or Pierce, or a stump is left that regrows two heads.',
  },
  sharpshooter: {
    name: 'Fang Head',
    icon: '🦷',
    mirrors: 'second scorer',
    job: 'A head that grows in Q2: it drips venom while it stands and strikes second in Hydra Strike. Cut it with fire or Pierce, or a stump is left that regrows two heads.',
  },
  shaman: {
    name: 'Mesmer Head',
    icon: '👁️',
    mirrors: 'assists leader',
    job: 'A head: it drips venom while it stands. Hypnotic Gaze opens Hydra Strike: the target is Exposed (+3 from each strike). Cut it with fire or Pierce, or a stump is left that regrows two heads.',
  },
  cutthroat: {
    name: 'Snatcher Head',
    icon: '🪝',
    mirrors: 'steals leader',
    job: 'A quick head: Dodge (the first hit on it each possession misses). It drips venom while it stands and strikes in Hydra Strike when the others can’t. Cut it with fire or Pierce, or a stump is left that regrows two heads.',
  },
  hydraHead: {
    name: 'Regrown head',
    icon: '🐍',
    job: 'A Regrown head bursts from a stump left unseared; a New head is grown by the Hydra’s body, every turn. Either way: half a head’s HP, worth 1. It drips venom like any head and strikes in Hydra Strike. Cut it with fire or Pierce, or it leaves a stump of its own.',
  },
  stump: {
    name: 'Stump',
    icon: '🩸',
    object: true,
    job: 'Left where a head was cut without fire or Pierce. Two heads regrow from it at the end of the next enemy turn but one. Any fire (Fireball, Meteor) or Piercing hit sears it shut for good, and strips a scale from the Heart; any other hit does nothing to it.',
    recapDown: 'a stump seared',
    summaryDown: { one: 'Stump seared', many: '{n} stumps seared' },
  },
  ogre: {
    name: 'The Tail',
    icon: '🌊',
    mirrors: 'leading rebounder',
    job: 'Rises from the water at halftime. Armor 1. Tail Sweep, every other enemy turn: half its hit to every hero, and nothing stops it (Armor helps). With no head standing it thrashes, and sweeps every turn.',
  },
  hydraHeart: {
    name: 'Hydra’s Heart',
    icon: '❤️',
    mirrors: 'best opposing performance',
    job: 'The boss, deep in the Hydra’s body under its scales: Armor 4, one point for each scale. Every seared stump strips a scale; Pierce ignores them outright. It never strikes. Pierce it and you win on the spot.',
    recapDown: 'the Hydra’s Heart is pierced',
  },
};

/** Every head can strike; the Mesmer Head only when no other head is left (a stand-in). */
const STRIKERS: EnemyKind[] = ['hexer', 'cutthroat', 'sharpshooter', 'hydraHead', 'shaman'];
const SECOND: EnemyKind[] = ['sharpshooter', 'hydraHead', 'cutthroat'];

/** The horde's one play: the Mesmer Head's Gaze, then two heads strike the hero who last cut a head. */
const HYDRA_PLAYS: HordePlay[] = [
  {
    id: 'hydra-strike',
    short: 'every turn',
    name: 'Hydra Strike',
    when: 'every turn: the Mesmer Head’s Gaze Exposes the hero who last cut a head, then two heads strike them',
    target: 'finisher',
    steps: [
      { actors: ['shaman'], kind: 'hex', optional: true },
      { actors: STRIKERS, kind: 'hit' },
      { actors: SECOND, kind: 'hit', optional: true },
    ],
  },
];

/** The suggested book: Critical Taunt and Kick Out (the user's core; Kick Out's Fireball sears), Split Crit Shot and Crack the Shell (Pierce). */
const HYDRA_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'crack-the-shell'];

const HYDRA_PLANS: Plan<'hydras-fen', HydraPath>[] = [
  {
    id: 'hf-sear',
    encounter: 'hydras-fen',
    name: 'Cut and burn',
    idea: 'Cut heads with fire or Pierce so no stump is left, sear any stump at once, and let the seared stumps strip the Heart’s scales.',
    playbook: HYDRA_PLAYBOOK,
    path: 'sear',
  },
  {
    id: 'hf-heart',
    encounter: 'hydras-fen',
    name: 'Pierce the Heart',
    idea: 'Piercing plays on the Heart every possession, for the buckets and the slay, and let the heads run: a race against the venom.',
    playbook: HYDRA_PLAYBOOK,
    path: 'heart',
  },
  {
    id: 'hf-grow',
    encounter: 'hydras-fen',
    name: 'Let them grow',
    idea: 'Take heads down however you can, for the takedown points, and farm the regrown heads. The venom climbs: the riskiest plan.',
    playbook: HYDRA_PLAYBOOK,
    path: 'grow',
  },
];

export const HYDRA_CONTENT: EncounterContent<'hydras-fen', HydraPath> = {
  id: 'hydras-fen',
  plans: HYDRA_PLANS,
  horde: {
    // The Heart: the dragon’s size before its multiplier (hydraHeartHp scales it). It never strikes; its hit is the dragon’s, for the shared checks.
    boss: { kind: 'hydraHeart', hp: [64, 81, 96, 112, 128], damage: [8, 9, 10, 12, 13] },
  },
  info: HYDRA_INFO,
  plays: HYDRA_PLAYS,
  playbook: HYDRA_PLAYBOOK,
  fireNote: 'Fire sears a stump shut, and a head it cuts leaves none.',
  words: {
    name: 'The Hydra’s Fen',
    nameIn: 'the Hydra’s Fen',
    minionJob: 'tend the Hydra’s wounds',
    minionsLabel: 'Lizardfolk',
    objective: 'venom',
    minionScore: 'venom',
  },
};

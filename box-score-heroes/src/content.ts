/** The prototype's content: class kits, the Goblin Raid's playbook, and suggested plays. Numbers are at Average tier. */

import { CRYPT_CONTENT } from './encounters/crypt/content';
import { RAID_CONTENT } from './encounters/goblin-raid/content';
import { LAIR_CONTENT } from './encounters/dragon-lair/content';
import { CARAVAN_CONTENT } from './encounters/caravan-run/content';
import { BRAWL_CONTENT } from './encounters/tavern-brawl/content';
import { STONES_CONTENT } from './encounters/standing-stones/content';
import { HYDRA_CONTENT } from './encounters/hydras-fen/content';
import type { EncounterContent } from './encounters/types';

/**
 * The encounters this game can play, each by its folder's one content entry (encounters/<id>/content.ts), in the order
 * the title screen, the Guide, setup and the checks list them. Adding an encounter: add its entry here, its rules to
 * encounters/index.ts and its screens to encounters/ui.ts (the type-check fails until all three have it), and
 * `box-score-heroes/tests/registry.test.ts` checks the rest.
 */
const ENCOUNTER_LIST = [RAID_CONTENT, CRYPT_CONTENT, LAIR_CONTENT, STONES_CONTENT, HYDRA_CONTENT, CARAVAN_CONTENT, BRAWL_CONTENT] as const;
/** The encounters this game can play, by id. */
export type Encounter = (typeof ENCOUNTER_LIST)[number]['id'];
/** Each encounter's own words and plays, kept with its definition in encounters/. */
const ENCOUNTER_CONTENT = Object.fromEntries(ENCOUNTER_LIST.map((c) => [c.id, c])) as Record<Encounter, EncounterContent>;
/** The encounters, in the order the title screen, the Guide and setup list them. */
export const ENCOUNTERS: Encounter[] = ENCOUNTER_LIST.map((c) => c.id);
/** The Goblin Raid: the sample week's own encounter, setup's first choice, and what a week that names none plays. */
/** The prefixes the encounters' enemy names start with (the Goblin Raid's "Goblin "). */
const NAME_PREFIXES = ENCOUNTER_LIST.flatMap((c): string[] => ('namePrefix' in c.words && c.words.namePrefix ? [c.words.namePrefix] : []));
/** An enemy's short name, without its encounter's prefix ("Chieftain" for "Goblin Chieftain"); undefined stays undefined. */
export function short<T extends string | undefined>(name: T): T {
  return (name === undefined ? name : NAME_PREFIXES.reduce((n, p) => n.replace(p, ''), name as string)) as T;
}

export const DEFAULT_ENCOUNTER: Encounter = 'goblin-raid';
/** The Champions its week brings: its boss and the role Champions' scale (setup/horde.ts). */
export const encounterHorde = (encounter: Encounter) => ENCOUNTER_CONTENT[encounter].horde;

export type Cls = 'warrior' | 'cleric' | 'rogue' | 'wizard' | 'ranger';
export type Tier = 'cold' | 'average' | 'good' | 'great' | 'elite';
export const TIERS: Tier[] = ['cold', 'average', 'good', 'great', 'elite'];
export const TIER_MULT: Record<Tier, number> = { cold: 0.75, average: 1, good: 1.15, great: 1.3, elite: 1.5 };
export const tierIndex = (t: Tier) => TIERS.indexOf(t);

export const CLASSES: Cls[] = ['warrior', 'cleric', 'rogue', 'wizard', 'ranger'];
/** Every hero defends the same way off the ball. */
const OFF_BALL =
  'Off the ball, this hero adds to the chance of stopping the horde’s play (a steal or a block): about 12% at Average, more with a better defensive night.';
export const CLASS_INFO: Record<Cls, { name: string; role: string; icon: string; hp: number; defense: string; defenseText: string }> = {
  warrior: { name: 'Warrior', role: 'the big', icon: '🛡', hp: 40, defense: 'Block', defenseText: OFF_BALL },
  cleric: { name: 'Cleric', role: 'the point guard', icon: '✚', hp: 28, defense: 'Block', defenseText: OFF_BALL },
  rogue: { name: 'Rogue', role: 'the pest', icon: '🗡', hp: 25, defense: 'Steal', defenseText: OFF_BALL },
  wizard: { name: 'Wizard', role: 'the shooter', icon: '✦', hp: 22, defense: 'Block', defenseText: OFF_BALL },
  ranger: { name: 'Ranger', role: 'the wing scorer', icon: '🏹', hp: 30, defense: 'Steal', defenseText: OFF_BALL },
};

/** What a move passes to the next hero. */
export type Enabler = (
  { kind: 'armor'; amount: number } | { kind: 'sure' } | { kind: 'crit' } | { kind: 'pierce' } | { kind: 'split' } | { kind: 'guided' }
) & {
  /** Also makes the finisher Dodge: it dodges the first horde hit this turn (Spacing). */
  quick?: boolean;
};

export type Effect =
  | 'taunt'
  | 'expose'
  | 'mark'
  | 'markAll'
  | 'strip'
  | 'slow'
  | 'partyArmor'
  | 'healAlly'
  | 'healParty'
  | 'tauntAll'
  | 'lastStand'
  | 'shadow'
  | 'revive'
  | 'assassinate'
  | 'sanctuary';

export interface Move {
  id: string;
  cls: Cls;
  name: string;
  kind: 'enabler' | 'finisher' | 'signature' | 'legendary';
  /** Damage per hit. */
  damage?: number;
  /** How targets are chosen: the primary target, several enemies, every enemy, or no enemy at all. */
  targets?: 'primary' | 'multi' | 'all' | 'none';
  /** Enemies reached by a multi-target move. */
  count?: number;
  /** Separate hits on the way (Flurry, Double Strike). */
  hits?: number;
  /** Hits move on to another enemy after each one lands (Flurry); otherwise they stay on the target. */
  spread?: boolean;
  effect?: Effect;
  amount?: number;
  /** Ignores Armor. */
  pierce?: boolean;
  /** Can't be evaded by Dodge. */
  sure?: boolean;
  /** Doubled against a Taunted or Disabled target (Backstab). */
  doubleVsShaken?: boolean;
  enabler?: Enabler;
  action: string;
  enablerText?: string;
  note?: string;
}

const M = (m: Move) => m;
export const MOVES: Move[] = [
  // Warrior
  M({
    id: 'provoke',
    cls: 'warrior',
    name: 'Provoke',
    kind: 'enabler',
    damage: 3,
    targets: 'primary',
    effect: 'taunt',
    enabler: { kind: 'armor', amount: 3 },
    action: '3 damage, and the target is Taunted',
    enablerText: 'Armor +3 on the hero the horde is aiming at',
    note: 'Pulls a dangerous hit onto the Warrior and shields the hero the horde is aiming at: their Armor raises the stop chance.',
  }),
  M({
    id: 'screen',
    cls: 'warrior',
    name: 'Screen',
    kind: 'enabler',
    targets: 'none',
    effect: 'partyArmor',
    amount: 2,
    enabler: { kind: 'sure' },
    action: 'every hero gains Armor +2 through the enemy turn',
    enablerText: 'Sure (can’t be evaded)',
    note: 'The screen frees the shooter.',
  }),
  M({
    id: 'slam',
    cls: 'warrior',
    name: 'Slam',
    kind: 'finisher',
    damage: 14,
    targets: 'primary',
    effect: 'slow',
    action: '14 damage to one enemy, and it’s Slowed',
  }),
  M({
    id: 'anchor',
    cls: 'warrior',
    name: 'Anchor',
    kind: 'finisher',
    damage: 8,
    targets: 'primary',
    effect: 'tauntAll',
    action: '8 damage, and every enemy is Taunted',
  }),
  M({
    id: 'bulwark',
    cls: 'warrior',
    name: 'Bulwark',
    kind: 'signature',
    damage: 12,
    targets: 'primary',
    effect: 'partyArmor',
    amount: 4,
    action: '12 damage, and every hero gains Armor +4 through the enemy turn',
  }),
  M({
    id: 'lastStand',
    cls: 'warrior',
    name: 'Last Stand',
    kind: 'legendary',
    damage: 16,
    targets: 'primary',
    effect: 'lastStand',
    action: '16 damage, and the Warrior can’t fall for the rest of the game',
  }),
  // Cleric
  M({
    id: 'empower',
    cls: 'cleric',
    name: 'Empower',
    kind: 'enabler',
    targets: 'none',
    effect: 'healAlly',
    amount: 6,
    enabler: { kind: 'crit' },
    action: 'heals the most injured ally 6',
    enablerText: 'Crit (+50% damage)',
    note: 'The core assist.',
  }),
  M({
    id: 'read',
    cls: 'cleric',
    name: 'Read',
    kind: 'enabler',
    targets: 'primary',
    effect: 'expose',
    enabler: { kind: 'pierce' },
    action: 'the target is Exposed (+3 from every hit this possession)',
    enablerText: 'Pierce (ignores Armor)',
  }),
  M({
    id: 'guide',
    cls: 'cleric',
    name: 'Guide',
    kind: 'enabler',
    targets: 'none',
    enabler: { kind: 'guided' },
    action: 'lights a lane: the finisher it passes to ignores Taunt',
    enablerText: 'Guided (ignores Taunt)',
    note: 'The answer to a Taunting big: the finisher hits whoever you aim at.',
  }),
  M({
    id: 'smite',
    cls: 'cleric',
    name: 'Smite',
    kind: 'finisher',
    damage: 9,
    targets: 'primary',
    pierce: true,
    effect: 'healAlly',
    amount: 5,
    action: '9 damage that Pierces, and heals the most injured hero 5',
    note: 'With Split it hits a second enemy and heals a second hero.',
  }),
  M({
    id: 'sanctuary',
    cls: 'cleric',
    name: 'Sanctuary',
    kind: 'signature',
    damage: 8,
    targets: 'primary',
    effect: 'sanctuary',
    action: '8 damage; for this and the next enemy turn the horde’s objective is frozen and every hero has Armor +3',
    note: 'Two possessions to go all in on offense: put your defenders in the play.',
  }),
  M({
    id: 'divine',
    cls: 'cleric',
    name: 'Divine Intervention',
    kind: 'legendary',
    damage: 8,
    targets: 'primary',
    effect: 'revive',
    action: '8 damage, and fallen heroes return at full HP',
  }),
  // Rogue
  M({
    id: 'strip',
    cls: 'rogue',
    name: 'Strip',
    kind: 'enabler',
    targets: 'primary',
    effect: 'strip',
    enabler: { kind: 'crit' },
    action: 'Disables a Champion: out of the horde’s next play, and it loses its Taunt or Dodge (Exposes the boss or a goblin instead)',
    enablerText: 'Crit (+50% damage)',
  }),
  M({
    id: 'feint',
    cls: 'rogue',
    name: 'Feint',
    kind: 'enabler',
    damage: 2,
    targets: 'primary',
    effect: 'expose',
    enabler: { kind: 'sure' },
    action: '2 damage, and the target is Exposed',
    enablerText: 'Sure (can’t be evaded)',
    note: 'A cheap hit that uses up a Dodge.',
  }),
  M({
    id: 'backstab',
    cls: 'rogue',
    name: 'Backstab',
    kind: 'finisher',
    damage: 9,
    targets: 'primary',
    doubleVsShaken: true,
    action: '9 damage to one enemy; ×2.5 and Sure if it’s Taunted or Disabled',
    note: 'The Warrior’s Provoke (or the Rogue’s Strip) sets it up.',
  }),
  M({
    id: 'flurry',
    cls: 'rogue',
    name: 'Flurry',
    kind: 'finisher',
    damage: 4,
    targets: 'multi',
    count: 3,
    hits: 3,
    spread: true,
    action: 'three hits of 4 across up to three enemies; a hit that misses is tried again on the same enemy',
  }),
  M({
    id: 'shadowstep',
    cls: 'rogue',
    name: 'Shadowstep',
    kind: 'signature',
    damage: 20,
    targets: 'primary',
    sure: true,
    effect: 'shadow',
    action: '20 damage that’s Sure; the Rogue can’t be targeted on the enemy turn',
  }),
  M({
    id: 'assassinate',
    cls: 'rogue',
    name: 'Assassinate',
    kind: 'legendary',
    damage: 20,
    targets: 'primary',
    sure: true,
    effect: 'assassinate',
    action: 'takes down any enemy but the boss (20 damage to the boss)',
  }),
  // Wizard
  M({
    id: 'spacing',
    cls: 'wizard',
    name: 'Spacing',
    kind: 'enabler',
    damage: 2,
    targets: 'all',
    enabler: { kind: 'split', quick: true },
    action: '2 damage to every enemy (uses up every Dodge)',
    enablerText: 'Split (+1 target), and the finisher gets Dodge (dodges the first horde hit)',
  }),
  M({
    id: 'frost',
    cls: 'wizard',
    name: 'Frost',
    kind: 'enabler',
    damage: 4,
    targets: 'primary',
    effect: 'slow',
    enabler: { kind: 'pierce' },
    action: '4 damage, and the target is Slowed (loses Dodge; its next hit deals half)',
    enablerText: 'Pierce (ignores Armor)',
  }),
  M({
    id: 'fireball',
    cls: 'wizard',
    name: 'Fireball',
    kind: 'finisher',
    damage: 8,
    targets: 'multi',
    count: 3,
    action: '8 damage to each of up to three enemies',
  }),
  M({
    id: 'lightning',
    cls: 'wizard',
    name: 'Lightning Bolt',
    kind: 'finisher',
    damage: 16,
    targets: 'primary',
    sure: true,
    action: '16 damage to one enemy, Sure',
  }),
  M({
    id: 'chain',
    cls: 'wizard',
    name: 'Chain Lightning',
    kind: 'signature',
    damage: 10,
    targets: 'all',
    sure: true,
    action: '10 damage to every enemy, Sure',
  }),
  M({
    id: 'meteor',
    cls: 'wizard',
    name: 'Meteor',
    kind: 'legendary',
    damage: 20,
    targets: 'all',
    sure: true,
    action: '20 damage to every enemy, Sure',
  }),
  // Ranger
  M({
    id: 'mark',
    cls: 'ranger',
    name: 'Mark',
    kind: 'enabler',
    targets: 'primary',
    effect: 'mark',
    enabler: { kind: 'crit' },
    action: 'the target is Exposed through the next possession too',
    enablerText: 'Crit (+50% damage)',
  }),
  M({
    id: 'hobble',
    cls: 'ranger',
    name: 'Hobble',
    kind: 'enabler',
    damage: 3,
    targets: 'primary',
    effect: 'slow',
    enabler: { kind: 'split' },
    action: '3 damage, and the target is Slowed (loses Dodge; its next hit deals half)',
    enablerText: 'Split (+1 target)',
  }),
  M({
    id: 'doubleStrike',
    cls: 'ranger',
    name: 'Double Strike',
    kind: 'finisher',
    damage: 10,
    targets: 'multi',
    count: 2,
    effect: 'markAll',
    action: '10 damage to each of two enemies, and both are Marked (Exposed through the next possession too)',
    note: 'Sets up two takedowns for the next possession.',
  }),
  M({
    id: 'aimed',
    cls: 'ranger',
    name: 'Aimed Shot',
    kind: 'finisher',
    damage: 18,
    targets: 'primary',
    pierce: true,
    action: '18 damage that Pierces: the biggest single hit',
  }),
  M({ id: 'volley', cls: 'ranger', name: 'Volley', kind: 'signature', damage: 6, targets: 'all', pierce: true, action: '6 damage to every enemy, Piercing' }),
  M({
    id: 'deadeye',
    cls: 'ranger',
    name: 'Deadeye',
    kind: 'legendary',
    damage: 18,
    targets: 'multi',
    count: 3,
    pierce: true,
    sure: true,
    action: 'three Aimed Shots (18, Piercing) at three enemies, Sure',
  }),
];
export const MOVE: Record<string, Move> = Object.fromEntries(MOVES.map((m) => [m.id, m]));
export const isFinisher = (m: Move) => m.kind === 'finisher' || m.kind === 'signature' || m.kind === 'legendary';

export interface PlayStep {
  cls: Cls;
  move: string;
}
export interface Play {
  id: string;
  name: string;
  steps: PlayStep[];
  tags: string[];
  blurb?: string;
}

/** Suggested plays. Suggest Plays picks four; the rest stay in the library. */
export const TEMPLATES: Play[] = [
  {
    id: 'critical-taunt',
    name: 'Critical Taunt',
    steps: [
      { cls: 'warrior', move: 'provoke' },
      { cls: 'cleric', move: 'empower' },
      { cls: 'rogue', move: 'backstab' },
    ],
    tags: ['vs a big'],
    blurb: 'Provoke Taunts the target and shields the Cleric; Empower’s Crit lands on a ×2.5 Backstab.',
  },
  {
    id: 'kick-out',
    name: 'Kick Out',
    steps: [
      { cls: 'ranger', move: 'hobble' },
      { cls: 'wizard', move: 'fireball' },
    ],
    tags: ['vs a swarm', 'stop the ram'],
    blurb: 'Hobble Splits the Fireball onto a fourth enemy: clears the ram crew.',
  },
  {
    id: 'frost-bolt',
    name: 'Frost Bolt',
    steps: [
      { cls: 'wizard', move: 'frost' },
      { cls: 'ranger', move: 'aimed' },
    ],
    tags: ['vs Armor'],
    blurb: 'Frost Slows the target and passes Pierce, and the Aimed Shot Pierces Armor.',
  },
  {
    id: 'shut-it-down',
    name: 'Shut It Down',
    steps: [
      { cls: 'rogue', move: 'strip' },
      { cls: 'wizard', move: 'lightning' },
    ],
    tags: ['stop their play', 'vs Dodge'],
    blurb: 'Strip takes a Champion out of the horde’s play; a Crit Lightning Bolt is Sure, so Dodge can’t avoid it.',
  },
  {
    id: 'pick-and-pop',
    name: 'Pick and Pop',
    steps: [
      { cls: 'warrior', move: 'screen' },
      { cls: 'ranger', move: 'aimed' },
    ],
    tags: ['vs Armor', 'protect the lead'],
    blurb: 'Screen braces the party and makes the Aimed Shot Sure; the shot Pierces Armor.',
  },
  {
    id: 'crack-the-shell',
    name: 'Crack the Shell',
    steps: [
      { cls: 'cleric', move: 'read' },
      { cls: 'warrior', move: 'slam' },
    ],
    tags: ['vs Armor', 'vs a big'],
    blurb: 'Read Exposes the target and the Slam Pierces its Armor.',
  },
  {
    id: 'marked-man',
    name: 'Marked Man',
    steps: [
      { cls: 'ranger', move: 'mark' },
      { cls: 'rogue', move: 'backstab' },
    ],
    tags: ['need a bucket'],
    blurb: 'The Mark’s Crit boosts the Backstab, and the target stays Exposed for the next possession.',
  },
  {
    id: 'spread-the-floor',
    name: 'Spread the Floor',
    steps: [
      { cls: 'wizard', move: 'spacing' },
      { cls: 'rogue', move: 'flurry' },
    ],
    tags: ['vs Dodge', 'vs a swarm'],
    blurb: 'Spacing uses up every Dodge, then the Flurry lands.',
  },
  {
    id: 'regroup',
    name: 'Regroup',
    steps: [
      { cls: 'warrior', move: 'screen' },
      { cls: 'cleric', move: 'smite' },
    ],
    tags: ['protect the lead'],
    blurb: 'Armor for everyone, then a Sure Smite that heals the most injured hero.',
  },
  {
    id: 'light-the-way',
    name: 'Light the Way',
    steps: [
      { cls: 'cleric', move: 'guide' },
      { cls: 'ranger', move: 'aimed' },
    ],
    tags: ['vs a big', 'vs the dead'],
    blurb: 'Guide takes the Aimed Shot past any Taunt; in the Crypt it is Blessed, so what it kills stays dead.',
  },
  {
    id: 'double-team',
    name: 'Double Team',
    steps: [
      { cls: 'warrior', move: 'screen' },
      { cls: 'ranger', move: 'doubleStrike' },
    ],
    tags: ['vs Champions', 'set up takedowns'],
    blurb: 'Screen makes Double Strike Sure through Dodge; it hits two Champions and Marks both for next possession’s takedowns.',
  },
  {
    id: 'twin-smite',
    name: 'Twin Smite',
    steps: [
      { cls: 'ranger', move: 'hobble' },
      { cls: 'cleric', move: 'smite' },
    ],
    tags: ['vs the dead', 'heal'],
    blurb: 'Hobble Splits the Smite onto a second target and heals a second hero; in the Crypt each Smite kill arcs to the next skeleton.',
  },
  {
    id: 'holy-flurry',
    name: 'Holy Flurry',
    steps: [
      { cls: 'cleric', move: 'guide' },
      { cls: 'rogue', move: 'flurry' },
    ],
    tags: ['vs the dead', 'vs a swarm'],
    blurb: 'Guide Blesses the Flurry: in the Crypt every hit is holy (×1.5 against the dead).',
  },
  {
    // The user's own play (Dec 5), added to the library for the suggested books: Double Trouble's steps under their name for it.
    id: 'split-crit-shot',
    name: 'Split Crit Shot',
    steps: [
      { cls: 'wizard', move: 'spacing' },
      { cls: 'cleric', move: 'empower' },
      { cls: 'ranger', move: 'aimed' },
    ],
    tags: ['vs Champions', 'vs Dodge'],
    blurb: 'Spacing chips every enemy and Splits the shot; Empower’s Crit makes it a Piercing Aimed Shot on two targets: two Champions in one possession.',
  },
  {
    // The user's own play (Dec 5), added to the library for the suggested books.
    id: 'provocative',
    name: 'Provocative',
    steps: [
      { cls: 'warrior', move: 'provoke' },
      { cls: 'cleric', move: 'empower' },
      { cls: 'wizard', move: 'spacing' },
      { cls: 'rogue', move: 'backstab' },
    ],
    tags: ['vs a big', 'vs a swarm'],
    blurb:
      'Critical Taunt with Spacing in the middle: every enemy takes 2, the Crit Backstab hits the Taunted target for ×2.5, and Split takes it to a second enemy.',
  },
  {
    // The user's own play (Dec 6), the Goblin Raid's fourth: it answers a horde that's after a hurt hero. The Practice
    // game's coach calls it on the second possession (the Sharpshooter and the charge).
    id: 'lockdown',
    name: 'Lockdown',
    steps: [
      { cls: 'wizard', move: 'spacing' },
      { cls: 'cleric', move: 'empower' },
      { cls: 'warrior', move: 'anchor' },
    ],
    tags: ['protect a hero', 'vs Dodge'],
    blurb:
      'Spacing clears Dodge and Splits the Anchor onto a second target; Empower heals the most injured hero and adds Crit; Anchor Taunts every enemy, so the horde’s strikes go to the Warrior.',
  },
];

/**
 * The plans each encounter should support: a playbook that commits to one way to win. Each uses all five
 * heroes' touches (a book that leaves a hero out runs dry and falls back on Isos). Picked from a search of
 * every four-play book (scripts/books.ts) and tested with the simulator (STRATEGY=<id>); see docs/concept-play-calling.md.
 */
/** A bot's path: how it plays an encounter's objective (each encounter's paths are in its content.ts). */
export type BotPath = PathOf<(typeof ENCOUNTER_LIST)[number]>;
type PathOf<C> = C extends EncounterContent<string, infer P> ? P : never;
/** A plan the bots can commit to in an encounter: a playbook and the path they play it on. */
export interface Plan<Id extends string = Encounter, Path extends string = BotPath> {
  id: string;
  encounter: Id;
  name: string;
  idea: string;
  playbook: string[];
  path?: Path;
}
/** Plays the simulator knows beyond the library: the user's own saved plays, for reference plans. */
export const REFERENCE_PLAYS: Play[] = [
  {
    id: 'double-trouble',
    name: 'Double Trouble',
    steps: [
      { cls: 'wizard', move: 'spacing' },
      { cls: 'cleric', move: 'empower' },
      { cls: 'ranger', move: 'aimed' },
    ],
    tags: [],
  },
];
/** A play by id, from the library or the reference plays. */
export const planPlay = (id: string): Play | undefined => TEMPLATES.find((t) => t.id === id) ?? REFERENCE_PLAYS.find((t) => t.id === id);
export const PLANS: Plan[] = ENCOUNTER_LIST.flatMap((c): Plan[] => c.plans);
/** The fire moves: in the Crypt they destroy the dead; in the Dragon's Lair, dragonkin take half from them (Dragonscale). */
export const FIRE_MOVES = ['fireball', 'meteor'];
/** A move's action as this encounter plays it (the Crypt adds holy and fire; the Lair's dragonkin shrug off fire). */
export const moveAction = (m: Move, encounter?: string) =>
  (encounter && ENCOUNTER_CONTENT[encounter as Encounter]?.actions?.[m.id]) ||
  (encounter && ENCOUNTER_CONTENT[encounter as Encounter]?.fireNote && FIRE_MOVES.includes(m.id)
    ? `${m.action} (${ENCOUNTER_CONTENT[encounter as Encounter]!.fireNote})`
    : m.action);
/** A move's pass as this encounter plays it. */
export const moveEnabler = (m: Move, encounter?: string) => (encounter && ENCOUNTER_CONTENT[encounter as Encounter]?.enablers?.[m.id]) || m.enablerText;
/** A pass in a word or two, for move cards: Split + Dodge for Spacing, Guided + Blessed in the Crypt. */
export function buffShort(m: Move, encounter?: string): string {
  if (!m.enabler) return '';
  if (m.enabler.kind === 'armor') return 'Armor';
  const base = (m.enablerText ?? '').split(' (')[0];
  if (m.enabler.quick) return `${base} + Dodge`;
  if (m.enabler.kind === 'guided' && encounter && ENCOUNTER_CONTENT[encounter as Encounter]?.guidedShort)
    return ENCOUNTER_CONTENT[encounter as Encounter]!.guidedShort!;
  return base;
}
export const DEFAULT_PLAYBOOK = ['critical-taunt', 'kick-out', 'frost-bolt', 'spread-the-floor'];
/*
 * Each encounter's suggested plays, the book a new game of it starts on (Dec 5). Built from the user's own books: Critical
 * Taunt, Kick Out and Split Crit Shot in all three, plus one play for the encounter. Twin Smite is the Crypt's alone (holy
 * damage). Smart bot, 32 built rosters, no path, Normal / Hard (the books they replaced in brackets): see the handoff's
 * "Suggested plays".
 */
export const suggestedPlaybook = (encounter?: string) => (ENCOUNTER_CONTENT[encounter as Encounter] ?? RAID_CONTENT).playbook;

export type EnemyKind =
  | 'minion'
  | 'shaman'
  | 'hexer'
  | 'sharpshooter'
  | 'cutthroat'
  | 'ogre'
  | 'chieftain'
  | 'lich'
  | 'phylactery'
  | 'grave'
  | 'wraith'
  | 'charge'
  | 'wolf'
  | 'brute'
  | 'firebomber'
  | 'dragon'
  | 'chest'
  | 'mimic'
  | 'trap'
  | 'vent'
  | 'gorger'
  | 'fordOgre'
  | 'bouncer'
  | 'circle'
  | 'hornedKing'
  | 'hydraHeart'
  | 'hydraHead'
  | 'stump';
export const isEncounter = (id: string): id is Encounter => (ENCOUNTERS as string[]).includes(id);
export type EnemyInfo = {
  name: string;
  /** An object on the field, not an enemy (a grave, a chest, a charge): no Champion, no bucket, and destroying the horde skips it. */
  object?: boolean;
  icon: string;
  mirrors?: string;
  job: string;
  /** The Recap's words for its takedown ("grave closed"; default: its name and "down"). */
  recapDown?: string;
  /** The summary's words for its takedowns, one and several (`{name}`: the name, counted; `{n}`: how many). Default "{name} down". */
  summaryDown?: { one: string; many?: string };
};
/**
 * The shared fallback for an enemy kind an encounter's cast doesn't name: a neutral role, never another encounter's
 * words. Every encounter names the kinds it uses (the Goblin Raid's cast is in encounters/goblin-raid/content.ts).
 */
export const ENEMY_INFO: Record<EnemyKind, EnemyInfo> = {
  minion: { name: 'Minion', icon: '👺', job: 'The horde’s minions.' },
  shaman: { name: 'Caster', icon: '🌋', mirrors: 'assists leader', job: 'A caster.' },
  hexer: { name: 'Hexer', icon: '🔮', mirrors: 'top scorer', job: 'Sets up the horde’s hits.' },
  sharpshooter: { name: 'Sharpshooter', icon: '🎯', mirrors: 'second scorer', job: 'The horde’s main hitter.' },
  cutthroat: { name: 'Raider', icon: '🧨', mirrors: 'steals leader', job: 'Goes after the objective.' },
  ogre: { name: 'Guard', icon: '🧌', mirrors: 'leading rebounder', job: 'Guards the boss.' },
  chieftain: { name: 'Chieftain', icon: '👑', mirrors: 'best opposing performance', job: 'The boss.' },
  firebomber: { name: 'Firebomber', icon: '🔥', job: 'Burns every hero in the horde’s play.' },
  brute: { name: 'Brute', icon: '🐻', job: 'Shields the horde with its Taunt.' },
  wolf: { name: 'Outrider', icon: '🐺', job: 'Arrives at halftime.' },
  charge: { name: 'Charge', icon: '💣', job: 'An explosive.' },
  lich: { name: 'Lich', icon: '☠️', mirrors: 'best opposing performance', job: 'The Crypt’s boss.' },
  wraith: { name: 'Wraith', icon: '👻', job: 'The Crypt’s Necromancer after an early takedown.' },
  phylactery: { name: 'Phylactery', icon: '⚱️', job: 'The Lich’s soul jar.' },
  grave: { name: 'Open grave', icon: '🪦', job: 'Raises a skeleton each quarter.' },
  dragon: { name: 'Dragon', icon: '🐉', mirrors: 'best opposing performance', job: 'The Dragon’s Lair’s boss.' },
  chest: { name: 'Treasure chest', icon: '🧰', job: 'The Dragon’s Lair’s treasure.' },
  mimic: { name: 'Mimic', icon: '👅', job: 'A chest with teeth.' },
  trap: { name: 'Snare', icon: '🪤', job: 'A Kobold Trapper’s snare.' },
  vent: { name: 'Fire vent', icon: '♨️', job: 'A trap built into the lair.' },
  gorger: { name: 'Gorger', icon: '🪱', job: 'A cave worm that swallows heroes.' },
  fordOgre: { name: 'Ogre', icon: '👹', mirrors: 'best opposing performance', job: 'The Caravan Run’s boss.' },
  bouncer: { name: 'Bouncer', icon: '🦍', mirrors: 'best opposing performance', job: 'The Tavern Brawl’s boss.' },
  circle: { name: 'Stone circle', icon: '🪨', job: 'The Standing Stones’ objective.' },
  hornedKing: { name: 'Horned King', icon: '🦌', mirrors: 'best opposing performance', job: 'The Standing Stones’ boss.' },
  hydraHeart: { name: 'Hydra’s Heart', icon: '❤️', mirrors: 'best opposing performance', job: 'The Hydra’s Fen’s boss.' },
  hydraHead: { name: 'Regrown head', icon: '🐍', job: 'A head regrown from a stump.' },
  stump: { name: 'Stump', icon: '🩸', job: 'The Hydra’s Fen: regrows heads unless seared.' },
};

/** An enemy kind's name, icon and description in an encounter. */
/** A hero's off-ball defense, in the words of the encounter (the Warrior and Rogue defend its objective). */
export function defenseText(cls: Cls, encounter: Encounter = DEFAULT_ENCOUNTER): string {
  void encounter;
  return CLASS_INFO[cls].defenseText;
}

/** The enemy kinds some encounter's cast marks as objects (engine/queries.ts `isObject`). */
export const objectKinds = (): Set<EnemyKind> =>
  new Set(ENCOUNTER_LIST.flatMap((c) => (Object.entries(c.info) as [EnemyKind, EnemyInfo][]).filter(([, i]) => i.object).map(([k]) => k)));
export const enemyInfo = (kind: EnemyKind, encounter: Encounter = DEFAULT_ENCOUNTER): EnemyInfo => ENCOUNTER_CONTENT[encounter]?.info[kind] ?? ENEMY_INFO[kind];
/** The encounter's words on screen and in the log (its name, its minions' job, its objective's word). */
export const encounterWords = (encounter: Encounter) => ENCOUNTER_CONTENT[encounter].words;
/** Its minions in a word, from its cast: "goblins" (or "goblin" for one; `cap`: "Goblins"). */
export const minionWord = (encounter: Encounter, n = 2, cap = false) => {
  const w = enemyInfo('minion', encounter).name;
  return `${cap ? w : w.toLowerCase()}${n === 1 ? '' : 's'}`;
};
/** The move-card multiplier the encounter shows (the Crypt's holy and fire damage). */
export const bonusDamage = (encounter?: string) => ENCOUNTER_CONTENT[encounter as Encounter]?.bonusDamage;
export const moveBadge = (id: string, encounter?: string) => ENCOUNTER_CONTENT[encounter as Encounter]?.moveBadges?.[id];

export interface HordeStep {
  actors: EnemyKind[];
  kind: 'command' | 'hex' | 'enervate' | 'firepot' | 'hit' | 'throw' | 'rite';
  /** A pass the play can do without: with no one to make it, the finisher acts alone. */
  optional?: boolean;
}
export interface HordePlay {
  id: string;
  name: string;
  when: string;
  /** The trigger in a few words, for the scouting report. */
  short: string;
  /** 'finisher': the hero who finished your last play; 'worker': the hero who last worked the Standing Stones' Sway; in the Hydra's Fen 'finisher' is the hero who last cut a head (the encounter's `heroTarget` says who). */
  target: 'disruptor' | 'cleric' | 'wounded' | 'lowest' | 'finisher' | 'worker';
  steps: HordeStep[];
}
export const hordePlays = (encounter: Encounter = DEFAULT_ENCOUNTER) => ENCOUNTER_CONTENT[encounter].plays;

/** The prototype's content: class kits, the Goblin Raid's playbook, and suggested plays. Numbers are at Average tier. */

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
  /** Also makes the finisher Quick: it dodges the first horde hit this turn (Spacing). */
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
  /** Can't be evaded by Quick. */
  sure?: boolean;
  /** Doubled against a Taunted or Disabled target (Backstab). */
  doubleVsShaken?: boolean;
  enabler?: Enabler;
  action: string;
  enablerText?: string;
  note?: string;
  /** The action in the Crypt, where it does more (holy or fire against the dead). */
  cryptAction?: string;
  /** The Dragon's Lair's wording, where the move works differently there. */
  lairAction?: string;
  /** The pass in the Crypt, when it differs. */
  cryptEnabler?: string;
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
    cryptAction: 'lights a lane: the finisher it passes to ignores Taunt and is Blessed (its hits are holy: ×1.5 against the dead)',
    enablerText: 'Guided (ignores Taunt)',
    cryptEnabler: 'Guided and Blessed (ignores Taunt; its hits are holy)',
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
    cryptAction: '9 holy damage that Pierces (×1.5 against the dead), and heals the most injured hero 5. Each kill arcs to the next skeleton, up to 3 kills',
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
    cryptAction:
      '8 holy damage (×1.5 against the dead); for this and the next enemy turn every hero has Armor +3 and the horde’s objective is frozen: the ritual before halftime, and once the ritual is over, the Lich’s Death Bolt or the Wraith’s Wail, and the loose dead',
    lairAction:
      '8 damage; for this and the next enemy turn every hero has Armor +3 and the Dragon’s sleeping breath is held back. Once it’s awake, Fire Breath still comes, less the Armor',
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
    cryptAction: '8 holy damage (×1.5 against the dead), and fallen heroes return at full HP',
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
    action: 'Disables a Champion: out of the horde’s next play, and it loses its Taunt or Quick (Exposes the boss or a goblin instead)',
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
    note: 'A cheap hit that uses up a Quick.',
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
    action: '2 damage to every enemy (uses up every Quick)',
    enablerText: 'Split (+1 target), and the finisher is Quick (dodges the first hit)',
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
    action: '4 damage, and the target is Slowed (loses Quick; its next hit deals half)',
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
    cryptAction: '8 fire damage to each of up to three enemies',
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
    cryptAction: '20 fire damage to every enemy, Sure',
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
    action: '3 damage, and the target is Slowed (loses Quick; its next hit deals half)',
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
    tags: ['stop their play', 'vs Quick'],
    blurb: 'Strip takes a Champion out of the horde’s play; a Crit Lightning Bolt is Sure, so Quick can’t dodge it.',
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
    tags: ['vs Quick', 'vs a swarm'],
    blurb: 'Spacing uses up every Quick, then the Flurry lands.',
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
    blurb: 'Screen makes Double Strike Sure through Quick; it hits two Champions and Marks both for next possession’s takedowns.',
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
    tags: ['vs Champions', 'vs Quick'],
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
    tags: ['protect a hero', 'vs Quick'],
    blurb:
      'Spacing clears Quick and Splits the Anchor onto a second target; Empower heals the most injured hero and adds Crit; Anchor Taunts every enemy, so the horde’s strikes go to the Warrior.',
  },
];

/**
 * The plans each encounter should support: a playbook that commits to one way to win. Each uses all five
 * heroes' touches (a book that leaves a hero out runs dry and falls back on Isos). Picked from a search of
 * every four-play book (scripts/books.ts) and tested with the simulator (STRATEGY=<id>); see docs/concept-play-calling.md.
 */
/**
 * The bots' path in the Crypt: 'break' takes the Necromancer down before halftime and faces his Wraith (the guard and
 * graves matter); 'lich' lets him transform and prepares for the Lich (the phylactery matters, skeletons only for their
 * points); 'moon' breaks the phylactery first and then the Necromancer, so nothing rises; 'takedown' ignores the ritual and
 * plays for takedown points, taking out the horde's current hitter first.
 */
export type BotPath = 'break' | 'lich' | 'moon' | 'takedown' | GoblinPath | LairPath;
/**
 * The bots' path in the Goblin Raid: 'gate' holds the gate (defuse, interrupt, clear the crew; the Chieftain late);
 * 'behead' pays the Troll's toll early for the rout; 'troll' takes the Troll first, then the Chieftain (no berserker);
 * 'street' lets the gate fall and races for takedowns.
 */
export type GoblinPath = 'gate' | 'behead' | 'troll' | 'street';
/**
 * The bots' path in the Dragon's Lair: 'heist' plays quietly for chests and guards and lets the dragon sleep; 'grab'
 * plays loud for takedowns and lets it wake; 'slayer' ambushes the dragon and tries to slay it.
 */
export type LairPath = 'heist' | 'grab' | 'slayer';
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
export const PLANS: { id: string; encounter: Encounter; name: string; idea: string; playbook: string[]; path?: BotPath }[] = [
  {
    id: 'gh-gate',
    encounter: 'goblin-horde',
    name: 'Hold the Gate',
    idea: 'Keep the gate standing: kill the Sappers or defuse their charges, break the Shaman’s Lightning Bolt, Fireball the ram crew, and take the Chieftain late.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'gate',
  },
  {
    id: 'gh-behead',
    encounter: 'goblin-horde',
    name: 'Behead the Horde',
    idea: 'Pay the Troll’s toll early and take the Chieftain for the rout: the goblins, the Sappers and the Shaman flee. Then beat the berserk Troll to end it.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'behead',
  },
  {
    id: 'gh-troll',
    encounter: 'goblin-horde',
    name: 'Troll First',
    idea: 'Shoot the moon: take down the Troll, then the Chieftain, so there’s no toll and no berserker, while the gate takes the full siege.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'troll',
  },
  {
    id: 'gh-street',
    encounter: 'goblin-horde',
    name: 'Street Fight',
    idea: 'Ignore the siege’s fuses and race for takedowns: clear the crew and the Champions, and let the gate take what it takes.',
    playbook: ['critical-taunt', 'kick-out', 'shut-it-down', 'twin-smite'],
    path: 'street',
  },
  {
    id: 'gh-user',
    encounter: 'goblin-horde',
    name: 'Your book (holding the gate)',
    idea: 'The user’s Crypt book in the Goblin Raid: Critical Taunt, Kick Out, Twin Smite, Double Trouble.',
    playbook: ['critical-taunt', 'kick-out', 'twin-smite', 'double-trouble'],
    path: 'gate',
  },
  {
    id: 'cr-lich',
    encounter: 'crypt',
    name: 'Face the Lich',
    idea: 'Let the ritual run and set up the showdown: take the Wight bounty and the Mass, close the graves so few skeletons are loose, chip the phylactery, then bring down the Death Knight and the Lich.',
    playbook: ['critical-taunt', 'kick-out', 'shut-it-down', 'twin-smite'],
    path: 'lich',
  },
  {
    id: 'cr-wraith',
    encounter: 'crypt',
    name: 'Face a Wraith',
    idea: 'Thin the guard and take the Necromancer before halftime, leaving the phylactery: his Wraith rises and Wails, but there is no Lich.',
    playbook: ['critical-taunt', 'kick-out', 'frost-bolt', 'twin-smite'],
    path: 'break',
  },
  {
    id: 'cr-moon',
    encounter: 'crypt',
    name: 'Stop the Ritual',
    idea: 'Shoot the moon: break the phylactery and then take the Necromancer before halftime, so nothing rises. When it falls short, it becomes a Wraith or a Lich game.',
    playbook: ['critical-taunt', 'kick-out', 'frost-bolt', 'twin-smite'],
    path: 'moon',
  },
  {
    id: 'cr-takedown',
    encounter: 'crypt',
    name: 'Takedown race',
    idea: 'Ignore the ritual and play for takedowns: the Wight bounty early, the horde’s current hitter first, Spread the Floor to clear skeletons, then the Death Knight and the Lich after halftime.',
    playbook: ['critical-taunt', 'spread-the-floor', 'shut-it-down', 'twin-smite'],
    path: 'takedown',
  },
  {
    id: 'cr-user-break',
    encounter: 'crypt',
    name: 'Your book, breaking the ritual',
    idea: 'The user’s playbook (Critical Taunt, Kick Out, Twin Smite, Spread the Floor; Double Trouble before Nov 29), played to take the Necromancer before halftime.',
    playbook: ['critical-taunt', 'kick-out', 'twin-smite', 'spread-the-floor'],
    path: 'break',
  },
  {
    id: 'cr-user-lich',
    encounter: 'crypt',
    name: 'Your book, facing the Lich',
    idea: 'The same playbook, played to let the ritual run and prepare for the Lich: the Wight bounty, the Mass, chip the phylactery, then the Death Knight and the Lich.',
    playbook: ['critical-taunt', 'kick-out', 'twin-smite', 'spread-the-floor'],
    path: 'lich',
  },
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
/** The fire moves: in the Crypt they destroy the dead; in the Dragon's Lair, dragonkin take half from them (Dragonscale). */
export const FIRE_MOVES = ['fireball', 'meteor'];
/** A move's action as this encounter plays it (the Crypt adds holy and fire; the Lair's dragonkin shrug off fire). */
export const moveAction = (m: Move, encounter?: string) =>
  (encounter === 'crypt' && m.cryptAction) ||
  (encounter === 'dragon-lair' && m.lairAction) ||
  (encounter === 'dragon-lair' && FIRE_MOVES.includes(m.id) ? `${m.action} (half against dragonkin)` : m.action);
/** A move's pass as this encounter plays it. */
export const moveEnabler = (m: Move, encounter?: string) => (encounter === 'crypt' && m.cryptEnabler) || m.enablerText;
/** A pass in a word or two, for move cards: Split + Quick for Spacing, Guided + Blessed in the Crypt. */
export function buffShort(m: Move, encounter?: string): string {
  if (!m.enabler) return '';
  if (m.enabler.kind === 'armor') return 'Armor';
  const base = (m.enablerText ?? '').split(' (')[0];
  if (m.enabler.quick) return `${base} + Quick`;
  if (m.enabler.kind === 'guided' && encounter === 'crypt') return 'Guided + Blessed';
  return base;
}
export const DEFAULT_PLAYBOOK = ['critical-taunt', 'kick-out', 'frost-bolt', 'spread-the-floor'];
/*
 * Each encounter's suggested plays, the book a new game of it starts on (Dec 5). Built from the user's own books: Critical
 * Taunt, Kick Out and Split Crit Shot in all three, plus one play for the encounter. Twin Smite is the Crypt's alone (holy
 * damage). Smart bot, 32 built rosters, no path, Normal / Hard (the books they replaced in brackets): see the handoff's
 * "Suggested plays".
 */
/** The Crypt: the user's own Crypt book. Split Crit Shot takes two Champions a possession; Twin Smite closes the graves. +15.5 / +8.3 (+12.8 / +7.9). */
export const CRYPT_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'twin-smite'];
/** The Goblin Raid: Lockdown (Dec 6, for Provocative) protects a hurt hero while it finishes a hitter and a charge. Same bots and rosters, Dec 6: +3.0 / −2.9 (Provocative there: +2.1 / −5.1). */
export const GOBLIN_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'lockdown'];
/** The Dragon's Lair: Shut It Down strips a Champion out of the horde's play. +14.3 / −0.5 (+18.0 / +3.2). */
export const LAIR_PLAYBOOK = ['critical-taunt', 'kick-out', 'shut-it-down', 'split-crit-shot'];
export const suggestedPlaybook = (encounter?: string) =>
  encounter === 'crypt' ? CRYPT_PLAYBOOK : encounter === 'dragon-lair' ? LAIR_PLAYBOOK : GOBLIN_PLAYBOOK;

/** The Goblin Raid's playbook, in priority order. */
export type EnemyKind =
  | 'goblin'
  | 'shaman'
  | 'hexer'
  | 'sharpshooter'
  | 'cutthroat'
  | 'ogre'
  | 'chieftain'
  | 'wagon'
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
  | 'gorger';
/** The encounters this prototype can play. */
export type Encounter = 'goblin-horde' | 'crypt' | 'dragon-lair';
export type EnemyInfo = { name: string; icon: string; mirrors?: string; job: string };
export const ENEMY_INFO: Record<EnemyKind, EnemyInfo> = {
  goblin: {
    name: 'Goblin',
    icon: '👺',
    job: 'Pushes the ram: each one pushing adds a quarter of its hit on the gate. Once the gate falls, every goblin on the field pillages for 1 a turn. A finisher that only hits goblins scores no bucket, just their takedowns.',
  },
  shaman: {
    name: 'Goblin Shaman',
    icon: '⚡',
    mirrors: 'assists leader',
    job: 'Lightning Bolt: it charges for an enemy turn, then strikes the gate on the next. A hit of 6 or more while it’s about to strike (⚡ 1) breaks the spell and it starts over; a splash won’t. Disabled, it doesn’t charge.',
  },
  hexer: {
    name: 'Goblin Hexer',
    icon: '🔮',
    mirrors: 'top scorer',
    job: 'Setup: Hex Exposes a hero for the finisher after it, and takes away its Quick. Hits when no one else can.',
  },
  sharpshooter: {
    name: 'Goblin Sharpshooter',
    icon: '🎯',
    mirrors: 'second scorer',
    job: 'The horde’s main hitter, from tip-off. Quick: the first hit on it each possession misses.',
  },
  cutthroat: {
    name: 'Goblin Sapper',
    icon: '🧨',
    mirrors: 'steals leader',
    job: 'Plants a charge at the gate on the enemy turn after it arrives, and another every other turn after that. Kill it and the charges stop. Disabled, it doesn’t plant.',
  },
  ogre: {
    name: 'Troll',
    icon: '🧌',
    mirrors: 'leading rebounder',
    job: 'Guards the Chieftain and never joins the horde’s plays. The toll: every finisher that damages the Chieftain or the Troll is hit back once, and Quick can’t dodge it. Disabled, it takes no toll; Taunted, it hits the Warrior instead. If the Chieftain falls while it stands, it goes berserk: it can’t be Taunted or Disabled then.',
  },
  chieftain: {
    name: 'Goblin Chieftain',
    icon: '👑',
    mirrors: 'best opposing performance',
    job: 'The boss, holding the army together from behind the lines. Rally: a goblin joins the ram every other enemy turn. Command: +3 to the horde’s play. Out of reach until no other Champion can strike or is still to come (the Bugbear Brute arrives in Q2): then the horde calls him as its finisher (+3), a possession before he strikes, and he stays in reach. Take him down and the army routs. Armor 2.',
  },
  firebomber: {
    name: 'Goblin Firebomber',
    icon: '🔥',
    job: 'Arrives in Q2 with the Bugbear Brute and hides behind its Taunt. Firepot: in the horde’s play, before the strike, 3 damage to every hero (Armor counts; Quick doesn’t dodge it). It scores nothing unless it takes a hero down, but it turns strikes into takedowns. A stop cancels it with the rest of the play.',
  },
  brute: {
    name: 'Bugbear Brute',
    icon: '🐻',
    job: 'Arrives in Q2 to shield the horde: Taunt (a single-target hit must go to it, unless Guided; a wider one must include it) and Armor 1. A hitter in the horde’s plays. Disable it to drop the Taunt.',
  },
  wolf: {
    name: 'Wolf Rider',
    icon: '🐺',
    job: 'Outriders who arrive at halftime, whatever happened to the Chieftain: they answer to no one, so the rout doesn’t send them home. While the gate stands, each torches it every enemy turn; once the gate falls or the army routs, each raids the town for 1 a turn. Quick: the first hit on each one every possession misses (a splash like Spacing’s spends it). Your defense can’t stop them.',
  },
  wagon: { name: 'Loot wagon', icon: '📦', job: 'A treasure chest: 3 points and 5 gold when broken. Armor 2. No bucket for hitting it.' },
  charge: {
    name: 'Charge',
    icon: '💣',
    job: 'A Sapper’s explosive at the gate. It blows on the next enemy turn, damaging the gate. Take its HP down first to defuse it (+1): a real hit will, a splash like Spacing’s won’t. No bucket.',
  },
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
};

/** The Dragon's Lair's cast: the same roles, guarding a sleeping dragon's hoard. */
export const LAIR_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  goblin: {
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
    job: 'Setup: Scorch Exposes a hero for the hit after it, and takes away its Quick. Hits when no one else can.',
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
    job: 'Shiny Thief: once you have gold, it snatches some and runs for the hoard. Take it down before the next enemy turn or that gold is gone. Quick: the first hit on it each possession misses. Dragonkin: fire deals half.',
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
  },
  chest: {
    name: 'Treasure chest',
    icon: '🧰',
    job: 'Locked while its kobold guards stand. Break it open for a few points and gold: you keep the gold only if you win or slay the dragon. Opening it is loud.',
  },
  mimic: {
    name: 'Mimic',
    icon: '👅',
    job: 'A chest with teeth. It bit the hero who opened it, and now it fights with the horde: a hitter in its plays.',
  },
  trap: {
    name: 'Snare',
    icon: '🪤',
    job: 'A Kobold Trapper’s snare: it springs on the next enemy turn on the hero who finished your play. Any real hit disarms it (+1); a splash won’t. Quick can’t dodge it.',
  },
  vent: {
    name: 'Fire vent',
    icon: '♨️',
    job: 'A trap built into the lair: it erupts every few turns on the hero who finished your play. Take its HP down to block it for good (+1). Quick can’t dodge it.',
  },
  gorger: {
    name: 'Gorger',
    icon: '🪱',
    job: 'A cave worm from under the lair, drawn up by the fighting at halftime: bigger for every body the first half left on the floor. It rears at the biggest meal (the hero with the most HP) and swallows them next turn unless a hit of 12 or more lands on it or it’s Disabled. Inside, the hero is out of the game and digested every turn until 15 damage on the Gorger cuts them out.',
  },
};

/** The Crypt's cast: the same roles as the Goblin Raid, with the dead's own rules. */
export const CRYPT_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  goblin: {
    name: 'Skeleton',
    icon: '💀',
    job: 'Guards the Necromancer: while 3 or more skeletons stand, he can’t be hit. Once the ritual is over, the skeletons still standing score (the loose dead).',
  },
  shaman: {
    name: 'Wight',
    icon: '🧟',
    mirrors: 'assists leader',
    job: 'Unholy Vigor (automatic): the ritual scores 1 more each turn while it stands.',
  },
  hexer: {
    name: 'Necromancer',
    icon: '🧙',
    mirrors: 'top scorer',
    job: 'Works the ritual and never attacks. Warded while 3 or more skeletons stand. Take him down before halftime and the ritual breaks (a bounty); his soul flees into the phylactery and he rises as a Wraith. Still standing at halftime, he becomes the Lich.',
  },
  sharpshooter: {
    name: 'Death Knight',
    icon: '⚔️',
    mirrors: 'second scorer',
    job: 'The Lich’s lieutenant. Arrives at halftime, on either path, and leads the horde’s plays; while the Lich stands, it passes the Death Knight Dark Command (+3). Bound to the phylactery: half damage while it stands.',
  },
  cutthroat: {
    name: 'Ghoul',
    icon: '🦴',
    mirrors: 'steals leader',
    job: 'Setup: Paralyzing Claws take a touch from a hero (and its Quick) and add 2 to the next hit.',
  },
  ogre: {
    name: 'Shambling Mass',
    icon: '🫀',
    mirrors: 'leading rebounder',
    job: 'Gathers the loose bones. It starts with a small hit, and every enemy turn it absorbs a standing skeleton: its hit grows by 4, and the Necromancer loses a guard. Disable it and it doesn’t feed that turn. Left alone, it becomes the hit that takes heroes down.',
  },
  lich: {
    name: 'Lich',
    icon: '☠️',
    mirrors: 'best opposing performance',
    job: 'The Necromancer, transformed at halftime if he was still standing. Death Bolt every enemy turn: 1.25× damage to the lowest-HP hero, ignoring Armor. Takes half damage while the phylactery stands.',
  },
  wraith: {
    name: 'Wraith',
    icon: '👻',
    job: 'What’s left of the Necromancer after an early takedown. Wail: every enemy turn it hits the lowest-HP hero, ignoring Armor. Intangible: only Wizard spells and holy hits touch it, and the first one makes it solid for the possession. Destroyed, it re-forms the next possession at half HP while the phylactery stands, and a re-formed Wraith is worth nothing: only breaking the phylactery ends it.',
  },
  phylactery: {
    name: 'Phylactery',
    icon: '⚱️',
    job: 'Holds the Necromancer’s soul. Only holy damage touches it. While it stands the Lich and the Death Knight take half damage and the Wraith keeps re-forming. Breaking it scores.',
  },
  grave: {
    name: 'Open grave',
    icon: '🪦',
    job: 'Raises a skeleton every enemy turn while the ritual lasts. Only holy damage (a Blessed finisher or a Cleric hit) consecrates it, closing it for good: +3.',
  },
};

/** An enemy kind's name, icon and description in an encounter. */
/** A hero's off-ball defense, in the words of the encounter (the Warrior and Rogue defend its objective). */
export function defenseText(cls: Cls, encounter: Encounter = 'goblin-horde'): string {
  void encounter;
  return CLASS_INFO[cls].defenseText;
}

export const enemyInfo = (kind: EnemyKind, encounter: Encounter = 'goblin-horde'): EnemyInfo =>
  (encounter === 'crypt' ? CRYPT_INFO[kind] : encounter === 'dragon-lair' ? LAIR_INFO[kind] : undefined) ?? ENEMY_INFO[kind];

export interface HordeStep {
  actors: EnemyKind[];
  kind: 'callPack' | 'warDrum' | 'command' | 'hex' | 'enervate' | 'firepot' | 'hit' | 'toss';
  /** A pass the play can do without: with no one to make it, the finisher acts alone. */
  optional?: boolean;
}
export interface HordePlay {
  id: string;
  name: string;
  when: string;
  /** The trigger in a few words, for the scouting report. */
  short: string;
  target: 'disruptor' | 'cleric' | 'wounded' | 'lowest';
  steps: HordeStep[];
}
export const HORDE_PLAYS: HordePlay[] = [
  {
    id: 'hunt',
    short: 'you stop 2+ of the siege',
    name: 'Hunt the Disruptor',
    when: 'a hero cleared 2 or more of the siege last possession (ram crew, a Sapper, a charge, the Shaman’s spell)',
    target: 'disruptor',
    steps: [
      { actors: ['hexer'], kind: 'hex' },
      { actors: ['firebomber'], kind: 'firepot', optional: true },
      { actors: ['sharpshooter', 'brute', 'hexer', 'chieftain'], kind: 'hit' },
    ],
  },
  {
    id: 'healer',
    short: 'Cleric heals 10+',
    name: 'Cut Off the Healer',
    when: 'the Cleric healed 10 or more last possession',
    target: 'cleric',
    steps: [
      { actors: ['hexer'], kind: 'hex' },
      { actors: ['firebomber'], kind: 'firepot', optional: true },
      { actors: ['sharpshooter', 'brute', 'hexer', 'chieftain'], kind: 'hit' },
    ],
  },
  {
    id: 'pound',
    short: 'default',
    name: 'Storm the Walls',
    when: 'otherwise',
    target: 'lowest',
    steps: [
      { actors: ['chieftain'], kind: 'command', optional: true },
      { actors: ['firebomber'], kind: 'firepot', optional: true },
      { actors: ['sharpshooter', 'brute', 'hexer', 'chieftain'], kind: 'hit' },
    ],
  },
];

/** The Crypt's playbook, in priority order: the Goblin Raid's plays with the dead's own moves. */
export const CRYPT_PLAYS: HordePlay[] = [
  {
    id: 'hunt',
    short: 'you take down 2+ dead',
    name: 'Hunt the Light',
    when: 'a hero took down 2 or more of the dead last possession',
    target: 'disruptor',
    steps: [
      { actors: ['cutthroat'], kind: 'enervate', optional: true },
      { actors: ['sharpshooter', 'ogre', 'cutthroat'], kind: 'hit' },
    ],
  },
  {
    id: 'healer',
    short: 'Cleric heals 10+',
    name: 'Cut Off the Healer',
    when: 'the Cleric healed 10 or more last possession',
    target: 'cleric',
    steps: [
      { actors: ['cutthroat'], kind: 'enervate', optional: true },
      { actors: ['sharpshooter', 'cutthroat'], kind: 'hit' },
    ],
  },
  {
    id: 'pound',
    short: 'default',
    name: 'Grave Assault',
    when: 'otherwise',
    target: 'lowest',
    steps: [
      { actors: ['lich'], kind: 'command', optional: true },
      { actors: ['sharpshooter', 'ogre', 'cutthroat'], kind: 'hit' },
    ],
  },
];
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
export const hordePlays = (encounter: Encounter = 'goblin-horde') =>
  encounter === 'crypt' ? CRYPT_PLAYS : encounter === 'dragon-lair' ? LAIR_PLAYS : HORDE_PLAYS;

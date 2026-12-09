/** The Crypt's own words and plays: its cast, the horde's plays, the suggested book, the bots' plans and its move wording. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Crypt: 'break' takes the Necromancer down before halftime and faces his Wraith (the guard and
 * graves matter); 'lich' lets him transform and prepares for the Lich (the phylactery matters, skeletons only for their
 * points); 'moon' breaks the phylactery first and then the Necromancer, so nothing rises; 'takedown' ignores the ritual and
 * plays for takedown points, taking out the horde's current hitter first.
 */
export type CryptPath = 'break' | 'lich' | 'moon' | 'takedown';

/** The Crypt's cast: the same roles as the Goblin Raid's, with the dead's own rules. */
export const CRYPT_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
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
    job: 'Setup: Paralyzing Claws take a touch from a hero (and its Dodge) and add 2 to the next hit.',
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
    object: true,
    name: 'Phylactery',
    icon: '⚱️',
    job: 'Holds the Necromancer’s soul. Only holy damage touches it. While it stands the Lich and the Death Knight take half damage and the Wraith keeps re-forming. Breaking it scores.',
    recapDown: 'phylactery shattered',
    summaryDown: { one: 'Phylactery shattered' },
  },
  grave: {
    object: true,
    name: 'Open grave',
    icon: '🪦',
    job: 'Raises a skeleton every enemy turn while the ritual lasts. Only holy damage (a Blessed finisher or a Cleric hit) consecrates it, closing it for good: +3.',
    recapDown: 'grave closed',
    summaryDown: { one: 'Grave closed', many: '{n} graves closed' },
  },
};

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

/** The Crypt: the user's own Crypt book. Split Crit Shot takes two Champions a possession; Twin Smite closes the graves. +15.5 / +8.3 (+12.8 / +7.9). */
export const CRYPT_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'twin-smite'];

/** The bots' plans for the Crypt (the reference run and the simulators play them). */
const CRYPT_PLANS: Plan<'crypt', CryptPath>[] = [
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
];

export const CRYPT_CONTENT: EncounterContent<'crypt', CryptPath> = {
  id: 'crypt',
  plans: CRYPT_PLANS,
  horde: {
    boss: { kind: 'lich', hp: [14, 18, 22, 25, 29], damage: [6, 7, 8, 10, 11] },
    statScale: { hp: 1.25, damage: 1.25 },
  },
  info: CRYPT_INFO,
  plays: CRYPT_PLAYS,
  playbook: CRYPT_PLAYBOOK,
  words: {
    name: 'The Crypt',
    nameIn: 'the Crypt',
    minionJob: 'guard the Necromancer',
    minionsLabel: 'Skeletons',
    objective: 'ritual',
    minionScore: 'loose dead',
  },
  // The Cleric's holy damage and fire, ×1.5 against the dead.
  bonusDamage: { v: '×1.5', cls: 'cleric', clsCap: 'Holy', moves: ['fireball', 'meteor'], movesCap: 'Fire' },
  moveBadges: { smite: { v: '3', cap: 'Arc kills' } },
  // The moves that do more here: holy or fire against the dead.
  actions: {
    guide: 'lights a lane: the finisher it passes to ignores Taunt and is Blessed (its hits are holy: ×1.5 against the dead)',
    smite: '9 holy damage that Pierces (×1.5 against the dead), and heals the most injured hero 5. Each kill arcs to the next skeleton, up to 3 kills',
    sanctuary:
      '8 holy damage (×1.5 against the dead); for this and the next enemy turn every hero has Armor +3 and the horde’s objective is frozen: the ritual before halftime, and once the ritual is over, the Lich’s Death Bolt or the Wraith’s Wail, and the loose dead',
    divine: '8 holy damage (×1.5 against the dead), and fallen heroes return at full HP',
    fireball: '8 fire damage to each of up to three enemies',
    meteor: '20 fire damage to every enemy, Sure',
  },
  enablers: {
    guide: 'Guided and Blessed (ignores Taunt; its hits are holy)',
  },
  guidedShort: 'Guided + Blessed',
};

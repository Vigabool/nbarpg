/** The Goblin Raid's own words and plays: its cast, the horde's plays, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Goblin Raid: 'gate' holds the gate (defuse, interrupt, clear the crew; the Chieftain late);
 * 'behead' pays the Troll's toll early for the rout; 'troll' takes the Troll first, then the Chieftain (no berserker);
 * 'street' lets the gate fall and races for takedowns.
 */
export type RaidPath = 'gate' | 'behead' | 'troll' | 'street';

/** The Goblin Raid's cast. */
export const RAID_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Goblin',
    icon: '👺',
    job: 'Pushes the ram: each one pushing adds a quarter of its hit on the gate. Once the gate falls, every goblin on the field pillages for 1 a turn. A finisher that only hits goblins scores no bucket, just their takedowns.',
  },
  shaman: {
    name: 'Goblin Shaman',
    icon: '🌋',
    mirrors: 'assists leader',
    job: 'Earthquake: it charges for an enemy turn, then shakes the gate on the next. A hit of 6 or more while it’s about to strike (🌋 1) breaks the spell and it starts over; a splash won’t. Disabled, it doesn’t charge.',
  },
  hexer: {
    name: 'Goblin Hexer',
    icon: '🔮',
    mirrors: 'top scorer',
    job: 'Setup: Hex Exposes a hero for the finisher after it, and takes away its Dodge. Hits when no one else can.',
  },
  sharpshooter: {
    name: 'Goblin Sharpshooter',
    icon: '🎯',
    mirrors: 'second scorer',
    job: 'The horde’s main hitter, from tip-off. Dodge: the first hit on it each possession misses.',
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
    job: 'Guards the Chieftain and never joins the horde’s plays. The toll: every finisher that damages the Chieftain or the Troll is hit back once, and Dodge can’t avoid it. Disabled, it takes no toll; Taunted, it hits the Warrior instead. If the Chieftain falls while it stands, it goes berserk: it can’t be Taunted or Disabled then.',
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
    job: 'Arrives in Q2 with the Bugbear Brute and hides behind its Taunt. Firepot: in the horde’s play, before the strike, 3 damage to every hero (Armor counts; Dodge doesn’t avoid it). It scores nothing unless it takes a hero down, but it turns strikes into takedowns. A stop cancels it with the rest of the play.',
  },
  brute: {
    name: 'Bugbear Brute',
    icon: '🐻',
    job: 'Arrives in Q2 to shield the horde: Taunt (a single-target hit must go to it, unless Guided; a wider one must include it) and Armor 1. A hitter in the horde’s plays. Disable it to drop the Taunt.',
  },
  wolf: {
    name: 'Wolf Rider',
    icon: '🐺',
    job: 'Outriders who arrive at halftime, whatever happened to the Chieftain: they answer to no one, so the rout doesn’t send them home. While the gate stands, each torches it every enemy turn; once the gate falls or the army routs, each raids the town for 1 a turn. Dodge: the first hit on each one every possession misses (a splash like Spacing’s spends it). Your defense can’t stop them.',
  },
  charge: {
    object: true,
    name: 'Charge',
    icon: '💣',
    job: 'A Sapper’s explosive at the gate. It blows on the next enemy turn, damaging the gate. Take its HP down first to defuse it (+1): a real hit will, a splash like Spacing’s won’t. No bucket.',
    recapDown: 'charge defused',
    summaryDown: { one: 'Charge destroyed', many: '{n} charges destroyed' },
  },
};

/** The horde's plays, in priority order. */
const RAID_PLAYS: HordePlay[] = [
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

/** The Goblin Raid: Lockdown (Dec 6, for Provocative) protects a hurt hero while it finishes a hitter and a charge. Same bots and rosters, Dec 6: +3.0 / −2.9 (Provocative there: +2.1 / −5.1). */
const RAID_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'lockdown'];

/** The bots' plans for the Goblin Raid (their paths in goblin-raid/bot.ts). */
const RAID_PLANS: Plan<'goblin-raid', RaidPath>[] = [
  {
    id: 'gh-gate',
    encounter: 'goblin-raid',
    name: 'Hold the Gate',
    idea: 'Keep the gate standing: kill the Sappers or defuse their charges, break the Shaman’s Earthquake, Fireball the ram crew, and take the Chieftain late.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'gate',
  },
  {
    id: 'gh-behead',
    encounter: 'goblin-raid',
    name: 'Behead the Horde',
    idea: 'Pay the Troll’s toll early and take the Chieftain for the rout: the goblins, the Sappers and the Shaman flee. Then beat the berserk Troll to end it.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'behead',
  },
  {
    id: 'gh-troll',
    encounter: 'goblin-raid',
    name: 'Troll First',
    idea: 'Shoot the moon: take down the Troll, then the Chieftain, so there’s no toll and no berserker, while the gate takes the full siege.',
    playbook: ['critical-taunt', 'spread-the-floor', 'twin-smite', 'kick-out'],
    path: 'troll',
  },
  {
    id: 'gh-street',
    encounter: 'goblin-raid',
    name: 'Street Fight',
    idea: 'Ignore the siege’s fuses and race for takedowns: clear the crew and the Champions, and let the gate take what it takes.',
    playbook: ['critical-taunt', 'kick-out', 'shut-it-down', 'twin-smite'],
    path: 'street',
  },
  {
    id: 'gh-user',
    encounter: 'goblin-raid',
    name: 'Your book (holding the gate)',
    idea: 'The user’s Crypt book in the Goblin Raid: Critical Taunt, Kick Out, Twin Smite, Double Trouble.',
    playbook: ['critical-taunt', 'kick-out', 'twin-smite', 'double-trouble'],
    path: 'gate',
  },
];

export const RAID_CONTENT: EncounterContent<'goblin-raid', RaidPath> = {
  id: 'goblin-raid',
  plans: RAID_PLANS,
  horde: {
    boss: { kind: 'chieftain', hp: [36, 45, 54, 63, 72], damage: [10, 12, 14, 16, 19] },
    statScale: { hp: 1.15, damage: 1.15 },
  },
  info: RAID_INFO,
  plays: RAID_PLAYS,
  playbook: RAID_PLAYBOOK,
  words: {
    name: 'Goblin Raid',
    nameIn: 'Goblin Raid',
    namePrefix: 'Goblin ',
    minionJob: 'crew the ram',
    toObjective: 'to the ram',
    onObjective: 'on the ram',
    objective: 'ram',
    minionScore: 'pillage',
  },
};

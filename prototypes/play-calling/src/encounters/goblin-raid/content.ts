/** The Goblin Raid's own plays: the horde's plays, the suggested book and the bots' plans. Its cast is the shared one (ENEMY_INFO in content.ts). Data only. */
import type { EncounterContent } from '../types';
import type { BotPath, HordePlay } from '../../content';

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

export const RAID_CONTENT: EncounterContent = {
  info: {},
  plays: RAID_PLAYS,
  playbook: RAID_PLAYBOOK,
  words: { name: 'Goblin Raid', nameIn: 'Goblin Raid', minionJob: 'crew the ram', toObjective: 'to the ram', objective: 'ram', minionScore: 'pillage' },
};

/** The bots' plans for the Goblin Raid (their paths in goblin-raid/bot.ts). */
export const RAID_PLANS: { id: string; encounter: 'goblin-horde'; name: string; idea: string; playbook: string[]; path?: BotPath }[] = [
  {
    id: 'gh-gate',
    encounter: 'goblin-horde',
    name: 'Hold the Gate',
    idea: 'Keep the gate standing: kill the Sappers or defuse their charges, break the Shaman’s Earthquake, Fireball the ram crew, and take the Chieftain late.',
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
];

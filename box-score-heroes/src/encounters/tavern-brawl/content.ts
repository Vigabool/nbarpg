/** The Tavern Brawl's own words and plays: its cast, the horde's plays, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Tavern Brawl: 'race' goes after the rivals with the items; 'clear' takes the brawlers down so
 * the damages stop; 'bouncer' saves its touches for Grog at halftime.
 */
export type BrawlPath = 'race' | 'clear' | 'bouncer';

/** The Tavern Brawl's cast: a rival adventuring party, the drunks who join in, and the Bouncer. */
export const BRAWL_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Brawler',
    icon: '🍻',
    job: 'A drunk who joined the fight. Each one standing breaks something every enemy turn: 1 point to the horde (the damages). More stagger in every turn until the Bouncer falls. A finisher that only hits brawlers scores no bucket, just their takedowns.',
  },
  hexer: {
    name: 'Brick',
    icon: '🥊',
    mirrors: 'top scorer',
    job: 'The rival Fighter. Leads Haymaker, a swing at the hero most hurt. Each turn he eyes an item on the floor: if it’s still there on his turn, he grabs it and swings with it (+4). Use it first.',
  },
  cutthroat: {
    name: 'Pickpocket',
    icon: '🫳',
    mirrors: 'steals leader',
    job: 'Slips in on the second possession: swings in Haymaker when Brick can’t. Dodge: the first hit on him each possession misses.',
  },
  ogre: {
    name: 'Arm-Wrestler',
    icon: '💪',
    mirrors: 'leading rebounder',
    job: 'Arrives in Q2. Armor 3: every hit on him deals 3 less, unless it Pierces (the Poker). Never joins the horde’s plays, but he’s worth a Champion’s points.',
  },
  shaman: {
    name: 'Lute',
    icon: '🎻',
    mirrors: 'assists leader',
    job: 'The rival Bard, from Q3. The Ballad: he strikes it up on one turn and plays it the next, when every rival’s strike is +3 and every brawler breaks twice as much, unless he takes any damage or is Disabled first.',
  },
  sharpshooter: {
    name: 'Knives',
    icon: '🔪',
    mirrors: 'second scorer',
    job: 'The rival Rogue, from Q2: another swing in the horde’s plays, so Brick’s fall doesn’t end them.',
  },
  bouncer: {
    name: 'Grog the Bouncer',
    icon: '🦍',
    mirrors: 'best opposing performance',
    job: 'The boss. Wades in at halftime and leads Throw Out: he grabs the hero who finished your last play and throws them out the door. No damage, but they sit out your next possession and the horde scores 4. It’s the called play, so your defense can stop it, and Armor on that hero (the Pot lid) raises the stop. Disabled, he throws nobody. Take him down and no more brawlers come.',
    recapDown: 'Grog down, the brawl winds down',
  },
};

const RIVALS: EnemyKind[] = ['hexer', 'cutthroat', 'sharpshooter'];

/** The horde's plays: Throw Out once Grog is in, otherwise Haymaker. */
const BRAWL_PLAYS: HordePlay[] = [
  {
    id: 'throw-out',
    short: 'from halftime',
    name: 'Throw Out',
    when: 'from halftime: a rival swings, and Grog throws the hero who finished your last play out the door',
    target: 'finisher',
    steps: [
      { actors: RIVALS, kind: 'hit', optional: true },
      { actors: ['bouncer'], kind: 'throw' },
    ],
  },
  {
    id: 'haymaker',
    short: 'every turn',
    name: 'Haymaker',
    when: 'every turn: a swing at the hero most hurt',
    target: 'wounded',
    steps: [{ actors: RIVALS, kind: 'hit' }],
  },
];

/** The suggested book: the user's core (Critical Taunt, Kick Out, Split Crit Shot) and Spread the Floor for the brawlers. */
const BRAWL_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'spread-the-floor'];

const BRAWL_PLANS: Plan<'tavern-brawl', BrawlPath>[] = [
  {
    id: 'tb-race',
    encounter: 'tavern-brawl',
    name: 'Win the race',
    idea: 'Use the item Brick has his eye on before he can grab it, on the enemy it answers: the Chair on Brick, the Poker on the Arm-Wrestler, the Bottle on Lute.',
    playbook: BRAWL_PLAYBOOK,
    path: 'race',
  },
  {
    id: 'tb-clear',
    encounter: 'tavern-brawl',
    name: 'Clear the room',
    idea: 'Keep the brawlers down with area moves so the damages stop; the Rug in Q4 makes the room easy.',
    playbook: BRAWL_PLAYBOOK,
    path: 'clear',
  },
  {
    id: 'tb-bouncer',
    encounter: 'tavern-brawl',
    name: 'Bounce the Bouncer',
    idea: 'Take Grog down as soon as he wades in: no more throws, and no more brawlers.',
    playbook: BRAWL_PLAYBOOK,
    path: 'bouncer',
  },
];

export const BRAWL_CONTENT: EncounterContent<'tavern-brawl', BrawlPath> = {
  id: 'tavern-brawl',
  plans: BRAWL_PLANS,
  horde: {
    boss: { kind: 'bouncer', hp: [40, 50, 60, 70, 80], damage: [9, 11, 13, 15, 17] },
  },
  info: BRAWL_INFO,
  plays: BRAWL_PLAYS,
  playbook: BRAWL_PLAYBOOK,
  words: {
    name: 'The Tavern Brawl',
    nameIn: 'the Tavern Brawl',
    minionJob: 'break the furniture',
    minionsLabel: 'Brawlers',
    objective: 'damages',
    minionScore: 'damages',
  },
};

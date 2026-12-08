/** The Caravan Run's own words and plays: its cast, the horde's plays, the suggested book and the bots' plans. Data only. */
import type { EncounterContent } from '../types';
import type { EnemyInfo, EnemyKind, HordePlay, Plan } from '../../content';

/**
 * The bots' path in the Caravan Run: 'road' clears the raiders so the wagon rolls; 'ford' saves its touches for the Ogre
 * at halftime and opens the road early; 'gun' goes after the Champions for takedowns and lets the wagon roll when it can.
 */
export type CaravanPath = 'road' | 'ford' | 'gun';

/** The Caravan Run's cast: bandits on the King's Road, and the Ogre at the Ford. */
export const CARAVAN_INFO: Partial<Record<EnemyKind, EnemyInfo>> = {
  minion: {
    name: 'Raider',
    icon: '🗡️',
    job: 'Stands in the road. While any raider stands, the wagon can’t roll, and each one scores 1 every enemy turn (Stalled). Take them all down and the wagon rolls a mile on your play: +2. A finisher that only hits raiders scores no bucket, just their takedowns.',
  },
  hexer: {
    name: 'Bandit Captain',
    icon: '🏴',
    mirrors: 'top scorer',
    job: 'Leads the ambush: Command (+3 to the strike after it), and he strikes when no one else can. Every other enemy turn he whistles up another raider. His fall routs nobody, but the whistling stops.',
  },
  cutthroat: {
    name: 'Axe Thrower',
    icon: '🪓',
    mirrors: 'steals leader',
    job: 'A skirmisher from the treeline who joins on the second possession: the second striker in the horde’s ambush, so the Captain’s fall doesn’t end it.',
  },
  ogre: {
    name: 'Bruiser',
    icon: '🪨',
    mirrors: 'leading rebounder',
    job: 'Arrives on the Ridge (Q2) to shield the band: Taunt (a single-target hit must go to him, unless Guided; a wider one must include him) and Armor 1. Never joins the horde’s plays. Disable him to drop the Taunt.',
  },
  shaman: {
    name: 'Firebrand',
    icon: '🔥',
    mirrors: 'assists leader',
    job: 'Arrives at the Ford (Q3) with his torch lit. Torch: a lit torch is thrown at the wagon on the enemy turn, rolling it back a mile and scoring 3, unless a solid hit (4 or more) lands on him first; a light splash doesn’t knock it away. Then he lights another. Disabled, he doesn’t throw or light one.',
  },
  sharpshooter: {
    name: 'Crossbowman',
    icon: '🏹',
    mirrors: 'second scorer',
    job: 'Arrives at the City Gates (Q4): a striker in the horde’s ambush. Dodge: the first hit on him each possession misses.',
  },
  fordOgre: {
    name: 'Ogre at the Ford',
    icon: '👹',
    mirrors: 'best opposing performance',
    job: 'The boss. Steps onto the bridge at halftime and commands nobody: while he stands, the wagon can’t roll and he scores every enemy turn for holding the bridge (your defense can’t stop it). He leads the horde’s ambush with his Club. Take him down and the road opens; everyone else keeps coming.',
    recapDown: 'the Ogre down, the road opens',
  },
};

/** The horde's play: one ambush, led by whoever is on the road. */
const CARAVAN_PLAYS: HordePlay[] = [
  {
    id: 'ambush',
    short: 'every turn',
    name: 'Ambush',
    when: 'every turn: the band goes after the hero most hurt',
    target: 'wounded',
    steps: [
      { actors: ['hexer'], kind: 'command', optional: true },
      { actors: ['fordOgre', 'sharpshooter', 'cutthroat', 'hexer'], kind: 'hit' },
    ],
  },
];

/** The suggested book: the user's core (Critical Taunt, Kick Out, Split Crit Shot) and Spread the Floor to clear the road. */
const CARAVAN_PLAYBOOK = ['critical-taunt', 'kick-out', 'split-crit-shot', 'spread-the-floor'];

const CARAVAN_PLANS: Plan<'caravan-run', CaravanPath>[] = [
  {
    id: 'cv-road',
    encounter: 'caravan-run',
    name: 'Clear the road',
    idea: 'Keep the road clear so the wagon rolls every possession: raiders first with area moves, the Firebrand before he throws, the Ogre once the road behind him is clear.',
    playbook: CARAVAN_PLAYBOOK,
    path: 'road',
  },
  {
    id: 'cv-ford',
    encounter: 'caravan-run',
    name: 'Break the Ford',
    idea: 'Take the Ogre down as soon as he steps onto the bridge, so the wagon rolls through the second half.',
    playbook: CARAVAN_PLAYBOOK,
    path: 'ford',
  },
  {
    id: 'cv-gun',
    encounter: 'caravan-run',
    name: 'Run and gun',
    idea: 'Buckets and takedowns on the Champions every possession; the wagon rolls when the road happens to be clear.',
    playbook: CARAVAN_PLAYBOOK,
    path: 'gun',
  },
];

export const CARAVAN_CONTENT: EncounterContent<'caravan-run', CaravanPath> = {
  id: 'caravan-run',
  plans: CARAVAN_PLANS,
  horde: {
    // The Ogre: a big target, slower to hit hard than the Chieftain (placeholders for the simulator).
    boss: { kind: 'fordOgre', hp: [40, 50, 60, 70, 80], damage: [9, 11, 13, 15, 17] },
  },
  info: CARAVAN_INFO,
  plays: CARAVAN_PLAYS,
  playbook: CARAVAN_PLAYBOOK,
  words: {
    name: 'The Caravan Run',
    nameIn: 'the Caravan Run',
    minionJob: 'stand in the road',
    minionsLabel: 'Raiders',
    toObjective: 'into the road',
    onObjective: 'in the road',
    objective: 'stalled',
    minionScore: 'stalled',
  },
};

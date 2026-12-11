/** Each encounter's own screens and words on the board, beside its rules (index.ts) and its content (content.ts). */
import type { ReactNode } from 'react';
import type { Encounter, EnemyKind } from '../content';
import type { First } from '../firsts';
import type { Enemy, Frame, Game, HordeCall, Tuning } from '../engine';
import type { Sim } from '../build';
import type { CallRow, HordeLine } from '../board';
import { caravanUI } from './caravan-run/ui';
import { brawlUI } from './tavern-brawl/ui';
import { cryptUI } from './crypt/ui';
import { lairUI } from './dragon-lair/ui';
import { raidUI } from './goblin-raid/ui';
import { stonesUI } from './standing-stones/ui';
import { hydraUI } from './hydras-fen/ui';

/** A field in the Menu's tuning panel. */
export interface TuningField {
  k: keyof Tuning;
  label: string;
  step: number;
}

export interface EncounterUI {
  /** The title screen's Quick-game tile: an icon, its name and a line under it. */
  tile: { icon: string; name: string; line: string };
  /** The Guide's entry: its row's name and paragraph (the ? help's Guide link opens it). */
  guide: { name: string; text: string };
  /** The setup's Choose your encounter card: the line under its name, the boss line, and Foes and rules. */
  pick: {
    blurb: string;
    boss: () => ReactNode;
    rules: () => ReactNode;
    /** The Pick games screen's line on the horde the picked games bring: `minions` of them, and the opponents' shooting. */
    horde: (minions: number, fg: number) => ReactNode;
  };
  /** Its first-sight cards (firsts.ts), shown only in this encounter, after the shared ones. */
  firsts?: First[];
  /** The plan screen's scouting report: three lines on how they score, how you stop it, and what to watch for. */
  scouting?: (g: Game, practice?: boolean) => [string, string][];
  /** When a champion arrives, if not at the start of its quarter (the Caravan Run's Axe Thrower: "P2"). */
  arrives?: (g: Game, e: Enemy) => string | undefined;
  /** The plan screen's objectives (the tiles that open a paragraph each). */
  Plan?: (props: { game: Game; open: string | null; toggle: (id: string) => void }) => ReactNode;
  /** The objectives panel above the court. */
  Objectives?: (props: { game: Game; setGame?: (g: Game) => void }) => ReactNode;
  /** The builder's notes on what a play does here (`after` is the game once it has run). */
  builderNotes?: (g: Game, after: Game, primary: string | undefined, ctx: { fin: boolean; guided: boolean }) => { t: string; ok: boolean }[];
  /** The board's rows for the encounter's own actions, taken from the projected horde turn before the shared rows. */
  callRows?: (g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]) => CallRow[];
  /** The objective's row on the board in place of the ram's (the Crypt's Ritual): its label and details, and whether it's hidden. */
  objectiveRow?: (g: Game, horde: Sim['horde'] | undefined, lines: HordeLine[]) => { label: string; detail: string[]; hidden: boolean };
  /** The board's rows for the encounter's own actions after the called play (the Crypt: the Wight, the Mass, the Death Bolt…). */
  laterRows?: (g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]) => CallRow[];
  /** The objectives panel's region in the ? help: its name and what it says. */
  help?: { label: string; text: string };
  /** "How the horde scores": the turnover line, and the encounter's own scoring rows. */
  turnoverRule?: string;
  scoringRules?: (t: Tuning) => [string, string][];
  /** Lines in the called play's row (the Goblin Raid: the Chieftain steps in himself). */
  callNotes?: (g: Game, call: HordeCall) => string[];
  /** Your points that land at the start of the horde's turn but come from your play (the Caravan Run: the wagon rolls), for its projection. */
  playPoints?: (frames: Frame[]) => number;
  /** Short lines on what a play does beyond its points (the Tavern Brawl's item), for the plan bar and the summary: the game before the play and after it. */
  playExtras?: (g: Game, after: Game) => string[];
  /** The builder's notes on the play's outcome, after the turnover note (`prior`: the notes so far). */
  outcomeNotes?: (g: Game, after: Game, frames: Frame[], prior: { t: string; ok: boolean }[]) => { t: string; ok: boolean }[];
  /** The possession summary's words on a takedown's points: the takedown box (default Takedown) and any bonus on top (default Bounty). */
  koWords?: (e: Enemy) => { label?: string; bonus?: string };
  /** Status chips on an enemy's card. */
  chips?: (g: Game, e: Enemy) => { t: string; c: string }[];
  /**
   * The line under an enemy card's name when no player is behind it (a charge, a chest, the graves…). `n`: how many
   * cards it stands for (see `cardGroup`).
   */
  cardLine?: (g: Game, e: Enemy, n: number) => string | undefined;
  /** Enemies of this kind are identical and share one card with a count (the Crypt's open graves): its name for `n`. */
  cardGroup?: { kind: EnemyKind; name: (n: number) => string };
  /** An enemy card's bar in the objective's color (the Lair's chests), in place of the horde's. */
  objectBar?: (e: Enemy) => boolean;
  /** A card's bar and numbers show this meter instead of HP (the Standing Stones' Circle: the Sway). */
  cardMeter?: (g: Game, e: Enemy) => { now: number; max: number; unit: string } | undefined;
  /** Why an enemy can't be targeted right now (the Crypt's warded Necromancer, the Raid's aloof Chieftain); none if it can. */
  untargetable?: (g: Game, e: Enemy) => string | undefined;
  /** Kinds on the field with no player behind them, left out of the plan's Champions (the Crypt's graves). */
  notChampions?: EnemyKind[];
  /** The builder's "no bucket" note when the finisher's target is one of its objects (a grave, a charge, a chest…). */
  noBucketNote?: (g: Game, target: Enemy) => string | undefined;
  /** The objective's projected hit and points from the horde's turn after your play, for its MinionPanel. */
  objectiveProjection?: (horde: NonNullable<Sim['horde']>) => { d: number; pts: number };
  /** Horde-call lines that go in the objective's row besides those aimed at the objective and pillage (the Raid's Rally once the gate is down). */
  objectiveLine?: (x: HordeLine) => boolean;
  /** A called-play actor's lines that belong to the encounter's own rows, not the called play's (the Chieftain's Rally, the Troll's Rampage, the Crypt's Death Bolt…). */
  outsideCall?: (x: HordeLine) => boolean;
  /** Added when your play leaves no one to run the horde's play (the Raid: the Chieftain won't strike from out of reach). */
  noPlayNote?: (g: Game) => string | undefined;
  /** The Play designer's preview: the enemies to try a play against (the first is the default), the board it sets, and a note on a target. */
  designer?: { vs: EnemyKind[]; setup?: (g: Game) => void; note?: (kind: EnemyKind) => string | undefined };
  /** The Menu's tuning fields for this encounter's own settings. */
  tuning?: TuningField[];
  /**
   * Its pieces of the Guide's shared Rules entries: who has Armor and Dodge, more defenses, what your defense can't stop
   * (a phrase joined with the others), the objective in a phrase ("the ritual in the Crypt"), and what Hard adds.
   */
  rules?: { armor?: string; dodge?: string; defenses?: string; unstoppable?: string; objective?: string; hard?: string };
  /** The minions' panel under the enemy cards (the Lair's kobolds by chest), in place of the Raid's ram crew. */
  MinionPanel?: (props: {
    game: Game;
    field: Enemy[];
    stacks: (list: Enemy[]) => Enemy[][];
    stack: (members: Enemy[]) => ReactNode;
    /** The objective's projected hit this turn, when the board has one. */
    projected?: { d: number; pts: number };
  }) => ReactNode;
  /** The plan's minion card: how many come (default: 1 per 40 opposing points). */
  minionCount?: (t: Tuning) => string;
  /** The box score: the objectives row's name, and the horde's own scoring rows (in place of pillage). */
  objectivesLabel?: string;
  boxRows?: (g: Game) => [string, number][];
  /** Halftime's first word on the second half, in place of who arrives in Q3 (the Goblin Raid's rout). */
  halftimeLead?: (g: Game) => string | undefined;
  /** Halftime's word on the encounter for the second half. */
  halftime?: (g: Game) => ReactNode;
  /** The final screen: the eyebrow when it ends early, the headline, and notes under it. */
  finalEyebrow?: (g: Game) => string | undefined;
  headline?: (g: Game, won: boolean) => string | undefined;
  EndNotes?: (props: { game: Game }) => ReactNode;
  /** The builder's note when a play wins the game outright. */
  wonNote?: (g: Game) => string | undefined;
  /** The game log: lines under its heading, and its status when the game ends early. */
  logLines?: (g: Game) => string[];
  finalStatus?: (g: Game) => string | undefined;
}

const UI: Record<Encounter, EncounterUI> = {
  'goblin-raid': raidUI,
  crypt: cryptUI,
  'dragon-lair': lairUI,
  'caravan-run': caravanUI,
  'tavern-brawl': brawlUI,
  'standing-stones': stonesUI,
  'hydras-fen': hydraUI,
};
export const encounterUI = (id: Encounter): EncounterUI | undefined => UI[id];

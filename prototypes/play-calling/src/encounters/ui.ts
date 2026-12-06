/** Each encounter's own screens and words on the board, beside its rules (index.ts) and its content (content.ts). */
import type { ReactNode } from 'react';
import type { Encounter } from '../content';
import type { Game } from '../engine';
import type { Sim } from '../App';
import type { CallRow, HordeLine } from '../board';
import { lairUI } from './dragon-lair/ui';

export interface EncounterUI {
  /** The plan screen's scouting report: three lines on how they score, how you stop it, and what to watch for. */
  scouting?: (g: Game, practice?: boolean) => [string, string][];
  /** The plan screen's objectives (the tiles that open a paragraph each). */
  Plan?: (props: { game: Game; open: string | null; toggle: (id: string) => void }) => ReactNode;
  /** The objectives panel above the court. */
  Objectives?: (props: { game: Game }) => ReactNode;
  /** The builder's notes on what a play does here (`after` is the game once it has run). */
  builderNotes?: (g: Game, after: Game, primary: string | undefined) => { t: string; ok: boolean }[];
  /** The board's rows for the encounter's own actions, taken from the projected horde turn before the shared rows. */
  callRows?: (g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]) => CallRow[];
}

const UI: Partial<Record<Encounter, EncounterUI>> = { 'dragon-lair': lairUI };
export const encounterUI = (id: Encounter): EncounterUI | undefined => UI[id];

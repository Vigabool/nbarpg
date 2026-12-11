/**
 * What each move's effect does (content.ts's `Effect`), keyed by effect. A step (step.ts) calls an effect's hooks at
 * set points: `party` before the strike, `strike` in place of the strike's damage, `onHits` once the strike's hits are
 * in, then `floor` or `status` after the strike. The type-check fails if an effect has no entry here.
 */
import { CLASSES, CLASS_INFO, type Effect, type Move } from '../content';
import { encounterDef } from '../encounters';
import type { Enemy, Game, Hero } from './state';
import { activeHeroes, isChampion, onField, shortName } from './queries';
import type { Carry } from './step';

/** The step an effect acts in: the hero, the move, the hero's tier multiplier, the buffs on it, and the step's text so far. */
export interface EffectCtx {
  g: Game;
  h: Hero;
  m: Move;
  mult: number;
  buff: Carry;
  parts: string[];
}

export interface EffectDef {
  /** Before the strike, whether or not there's a target: on the party (Armor, heals, Sanctuary, Last Stand, Shadow, Revive). */
  party?(c: EffectCtx): void;
  /** In place of the strike's damage (Assassinate): whether it took the target out. If not, the move strikes as usual. */
  strike?(c: EffectCtx, primary: Enemy): boolean;
  /** Once the strike's hits are in, on the enemies it hit (`d` -1: cancelled or evaded). */
  onHits?(c: EffectCtx, res: { x: Enemy; d: number }[], note: (s: string) => void): void;
  /** After the strike, on the whole floor, whether or not it connected (Taunt All). */
  floor?(c: EffectCtx): void;
  /**
   * After the strike, on its main target, if the move connected and the target still stands. `shrugged`: the word for
   * the status where the encounter has enemies that shrug statuses off (the Goblin Raid's berserk Troll).
   */
  status?: { shrugged?: string; apply(c: EffectCtx, e: Enemy): void };
}

const heal = (x: Hero, amount: number) => {
  const healed = Math.min(x.maxHp - x.hp, amount);
  x.hp += healed;
  return healed;
};

const expose = (c: EffectCtx, e: Enemy) => {
  e.exposed = Math.max(e.exposed, 1);
  c.parts.push('Exposed');
};

export const EFFECTS: Record<Effect, EffectDef> = {
  partyArmor: {
    party: ({ g, m, mult, parts }) => {
      const a = Math.round((m.amount ?? 0) * mult);
      for (const x of activeHeroes(g)) x.armor += a;
      parts.push(`every hero Armor +${a}`);
    },
  },
  healAlly: {
    party: ({ g, m, mult, buff, parts }) => {
      // The most injured heroes; a Split finisher heals a second one.
      const ts = [...activeHeroes(g)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, buff.split ? 2 : 1);
      const healedText: string[] = [];
      for (const t of ts) {
        const healed = heal(t, Math.round((m.amount ?? 0) * mult));
        g.last.clericHealed += healed;
        if (healed) healedText.push(`the ${CLASS_INFO[t.cls].name} ${healed}`);
      }
      if (ts.length) parts.push(healedText.length ? `heals ${healedText.join(' and ')}` : 'no one needs healing');
    },
  },
  healParty: {
    party: ({ g, m, mult, parts }) => {
      let total = 0;
      for (const x of activeHeroes(g)) total += heal(x, Math.round((m.amount ?? 0) * mult));
      g.last.clericHealed += total;
      parts.push(`heals the party ${total}`);
    },
  },
  sanctuary: {
    party: ({ g, parts }) => {
      g.sanctuary = 2;
      parts.push(encounterDef(g.encounter).sanctuaryText?.(g) ?? 'the horde’s objective is frozen and every hero has Armor +3, this enemy turn and the next');
    },
  },
  lastStand: {
    party: ({ h, parts }) => {
      h.lastStand = true;
      parts.push("can't fall for the rest of the game");
    },
  },
  shadow: {
    party: ({ h }) => {
      h.untargetable = true;
    },
  },
  revive: {
    party: ({ g, parts }) => {
      for (const x of CLASSES.map((c) => g.heroes[c]))
        if (x.benched > 0 && !x.out) {
          x.benched = 0;
          x.hp = x.maxHp;
          parts.push(`the ${CLASS_INFO[x.cls].name} returns`);
        }
    },
  },
  assassinate: {
    // A boss can't be assassinated: the move strikes it instead.
    strike: ({ g, h, parts }, e) => {
      if (e.boss || e.unkillable) return false;
      g.stats.heroes[h.cls].dmg += e.hp;
      e.hp = 0;
      parts.push(`assassinates the ${shortName(e)}`);
      return true;
    },
  },
  markAll: {
    onHits: (_c, res, note) => {
      const marked = res.filter((r) => r.d >= 0 && r.x.hp > 0);
      for (const r of marked) r.x.exposed = 2;
      if (marked.length) note(`${marked.length > 1 ? 'both' : 'the target'} Marked`);
    },
  },
  tauntAll: {
    floor: ({ g, parts }) => {
      // An enemy out of reach (the aloof Chieftain) or that shrugs off statuses (the berserk Troll) isn't Taunted.
      const enc = encounterDef(g.encounter);
      for (const e of onField(g)) if (!enc.statusProof?.(g, e) && !enc.outOfReach?.(g, e)) e.taunted = true;
      parts.push('every enemy Taunted');
    },
  },
  taunt: {
    status: {
      shrugged: 'Taunted',
      apply: ({ parts }, e) => {
        e.taunted = true;
        parts.push('Taunted');
      },
    },
  },
  expose: { status: { apply: expose } },
  mark: {
    status: {
      apply: ({ parts }, e) => {
        e.exposed = 2;
        parts.push('Marked');
      },
    },
  },
  strip: {
    // Disables a Champion (not a boss); anything else is Exposed instead.
    status: {
      shrugged: 'Disabled',
      apply: (c, e) => {
        if (isChampion(e) && !e.boss) {
          e.disabled = true;
          c.parts.push('Disabled');
        } else expose(c, e);
      },
    },
  },
  slow: {
    status: {
      apply: ({ parts }, e) => {
        e.slowed = true;
        parts.push('Slowed');
      },
    },
  },
};

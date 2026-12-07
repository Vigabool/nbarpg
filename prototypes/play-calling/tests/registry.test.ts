// The encounter registry: every encounter the game lists is complete. Each encounter is one entry per layer: its content
// (ENCOUNTER_LIST in content.ts, which gives the `Encounter` union, PLANS and BotPath), its rules (encounters/index.ts)
// and its screens (encounters/ui.ts). The type-check fails when one of those three lacks an encounter; this test checks
// what the types can't.
import { describe, expect, it } from 'vitest';
import { ENCOUNTERS, PLANS, encounterHorde, encounterWords, enemyInfo, hordePlays, planPlay, suggestedPlaybook, ENEMY_INFO } from '../src/content';
import { encounterDef } from '../src/encounters';
import { DEFAULT_TUNING } from '../src/engine';
import { encounterUI } from '../src/encounters/ui';
import { ENCOUNTER_TAG_WORDS } from '../src/encounters/tags';

describe('the encounter registry', () => {
  it('lists each encounter once', () => {
    expect(ENCOUNTERS.length).toBeGreaterThan(0);
    expect(new Set(ENCOUNTERS).size).toBe(ENCOUNTERS.length);
  });

  describe.each(ENCOUNTERS)('%s', (id) => {
    it('has rules under its own id', () => {
      expect(encounterDef(id)?.id).toBe(id);
    });

    it('has its screens: a title tile, a Guide entry and a setup card', () => {
      const ui = encounterUI(id);
      expect(ui).toBeDefined();
      expect(ui!.tile.name).toBeTruthy();
      expect(ui!.guide.name).toBeTruthy();
      expect(ui!.guide.text).toBeTruthy();
      expect(ui!.pick.blurb).toBeTruthy();
    });

    it('has words', () => {
      const w = encounterWords(id);
      expect(w.name).toBeTruthy();
      expect(w.nameIn).toBeTruthy();
    });

    it('has a suggested book of four plays the game knows', () => {
      const book = suggestedPlaybook(id);
      expect(book).toHaveLength(4);
      for (const p of book) expect(planPlay(p), `play ${p}`).toBeDefined();
    });

    it('has bot plans, each on its own encounter with plays the game knows', () => {
      const plans = PLANS.filter((p) => p.encounter === id);
      expect(plans.length).toBeGreaterThan(0);
      for (const plan of plans) for (const p of plan.playbook) expect(planPlay(p), `${plan.id}: play ${p}`).toBeDefined();
    });

    it('names every enemy kind its horde plays use, and its minions', () => {
      const kinds = new Set(hordePlays(id).flatMap((p) => p.steps.flatMap((s) => s.actors)));
      kinds.add('goblin');
      for (const k of kinds) expect(enemyInfo(k, id), `${k} is named`).not.toBe(ENEMY_INFO[k]);
    });

    it('has a boss, named in its cast, with HP and damage for every tier', () => {
      const { boss, statScale } = encounterHorde(id);
      expect(enemyInfo(boss.kind, id), `${boss.kind} is named`).not.toBe(ENEMY_INFO[boss.kind]);
      for (const stat of [boss.hp, boss.damage]) {
        expect(stat).toHaveLength(5);
        for (const [i, v] of stat.entries()) {
          expect(v).toBeGreaterThan(0);
          if (i > 0) expect(v).toBeGreaterThanOrEqual(stat[i - 1]);
        }
      }
      if (statScale) expect(Math.min(statScale.hp, statScale.damage)).toBeGreaterThan(0);
    });
  });

  it('gives the Menu tuning fields that name real settings, each once', () => {
    const keys = ENCOUNTERS.flatMap((id) => (encounterUI(id)?.tuning ?? []).map((f) => f.k));
    for (const k of keys) expect(DEFAULT_TUNING, `${k} is a setting`).toHaveProperty(k);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('gives each encounter its own event kinds (each tags.ts), none shared with another', () => {
    const kinds = ENCOUNTER_TAG_WORDS.flatMap((w) => Object.keys(w));
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it('gives every bot plan its own id', () => {
    const ids = PLANS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

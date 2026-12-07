import { planPlay, type BotPath } from '../src/content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  bestCall,
  halftimeAdjustment,
  holdPossession,
  isoPlay,
  newGame,
  playAvailable,
  runPossession,
  startSecondHalf,
} from '../src/engine';
import { wardCount } from '../src/encounters/crypt/rules';
import { loadSeasonFile } from '../../../scripts/load-season';
import { setWeek, type WeekData } from '../src/week';
const full = loadSeasonFile('2025-26');
const { builtRosters } = await import('../src/setup/auto');
const weeks: WeekData[] = builtRosters(full, 'crypt').map((s) => s.week);
const runs: [string, string, BotPath][] = JSON.parse(process.env.RUNS!);
const tune = { ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') };
for (const [name, ids, path] of runs) {
  const book = ids.split(',').map((id) => planPlay(id)!);
  const c: Record<string, number> = {};
  let mN = 0,
    mH = 0,
    openAt = 0,
    opened = 0;
  for (const diff of ['normal', 'hard'] as const)
    for (const w of weeks) {
      setWeek(w);
      let g = newGame(tune, diff);
      let phylBeforeNecro = false;
      let first = 0;
      while (g.phase !== 'final') {
        if (g.phase === 'halftime') {
          g = startSecondHalf(g, halftimeAdjustment(g, book));
          continue;
        }
        let pool = book.filter((p) => playAvailable(g, p).ok);
        if (!pool.length)
          pool = activeHeroes(g)
            .map((h) => isoPlay(h.cls))
            .filter((p) => playAvailable(g, p).ok);
        const best = pool.length ? bestCall(g, pool, path) : null;
        const pl = best ? pool.find((p) => p.id === best.playId)! : null;
        const before = g;
        g = (pl ? runPossession(g, pl, best!.targetId, autoDefense(g, new Set(pl.steps.map((s) => s.cls)))) : holdPossession(g, autoDefense(g, new Set())))
          .game;
        if (before.crypt?.ritual.phase === 'ritual' && !g.enemies.some((e) => e.kind === 'phylactery' && e.hp > 0) && g.crypt?.ritual.phase === 'ritual')
          phylBeforeNecro = true;
        if (before.crypt?.ritual.phase === 'ritual' && g.crypt?.ritual.phase === 'broken' && !before.enemies.some((e) => e.kind === 'phylactery' && e.hp > 0))
          phylBeforeNecro = true;
        if (!first && g.crypt?.ritual.phase === 'ritual' && g.possession <= 6 && wardCount(g) < 3) first = g.possession;
      }
      if (diff === 'normal') mN += g.score.party - g.score.horde;
      else mH += g.score.party - g.score.horde;
      if (diff === 'hard') {
        const k = g.crypt?.ritual.phase === 'lich' ? 'Lich' : phylBeforeNecro ? 'moon' : 'Wraith';
        c[k] = (c[k] ?? 0) + 1;
        if (first) {
          opened++;
          openAt += first;
        }
      }
    }
  const n = weeks.length;
  const pc = (k: string) => `${Math.round((100 * (c[k] ?? 0)) / n)}%`;
  console.log(
    `${name.padEnd(18)} ${(mN / n).toFixed(1)} / ${(mH / n).toFixed(1)} | Hard: Lich ${pc('Lich')}, Wraith ${pc('Wraith')}, moon ${pc('moon')} | guard opened before half ${Math.round((100 * opened) / n)}% (at P${opened ? (openAt / opened).toFixed(1) : '—'})`,
  );
}

import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('../../public/data/', import.meta.url));
/** The sample week's season (src/week.json): always bundled, and the one the simulators tune on. */
const SAMPLE_SEASON = '2025-26';

/**
 * `virtual:seasons`: the seasons the game can be played in, from `npm run data:build`
 * (public/data/seasons.json). Bundles the newest season (live during the year, refreshed every
 * Monday) and the sample week's season, as raw JSON strings decoded on first use.
 */
function seasons(): Plugin {
  const id = 'virtual:seasons';
  return {
    name: 'play-calling-seasons',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return;
      const manifestPath = `${dataDir}seasons.json`;
      if (!existsSync(manifestPath)) throw new Error('No public/data/seasons.json. Run `npm run data:build` first.');
      this.addWatchFile(manifestPath);
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        current: string;
        seasons: { season: string; live: boolean; weeks: number; throughDate?: string }[];
      };
      const ids = [...new Set([manifest.current, SAMPLE_SEASON])];
      const list = ids.map((s) => {
        const info = manifest.seasons.find((x) => x.season === s);
        if (!info) throw new Error(`Season ${s} isn't in public/data/seasons.json. Is data/raw/${s}.json there?`);
        this.addWatchFile(`${dataDir}${s}.json`);
        return { ...info, raw: readFileSync(`${dataDir}${s}.json`, 'utf8') };
      });
      return [
        `export const CURRENT_SEASON = ${JSON.stringify(manifest.current)};`,
        `export const SAMPLE_SEASON = ${JSON.stringify(SAMPLE_SEASON)};`,
        `export const SEASONS = ${JSON.stringify(list)};`,
      ].join('\n');
    },
  };
}

/**
 * `virtual:coach-text`: the Practice coach's words, from coach-text.yaml (the user edits that file directly). The build
 * stops if a tip the code looks up (`tip('id')`, `coach('id.field')`) isn't there, or an entry has no text.
 */
function coachText(): Plugin {
  const id = 'virtual:coach-text';
  const file = fileURLToPath(new URL('./coach-text.yaml', import.meta.url));
  const srcDir = fileURLToPath(new URL('./src/', import.meta.url));
  return {
    name: 'play-calling-coach-text',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return;
      this.addWatchFile(file);
      let text: Record<string, Record<string, unknown>>;
      try {
        text = parseYaml(readFileSync(file, 'utf8')) as Record<string, Record<string, unknown>>;
      } catch (e) {
        throw new Error(`coach-text.yaml doesn't read as YAML: ${(e as Error).message}`);
      }
      const problems: string[] = [];
      for (const [key, entry] of Object.entries(text ?? {})) {
        if (!entry || typeof entry !== 'object' || typeof entry.text !== 'string') problems.push(`${key}: needs a text: line`);
        else for (const [f, v] of Object.entries(entry)) if (typeof v !== 'string') problems.push(`${key}.${f}: should be words, not a list or a number`);
      }
      // Every lookup in the code must find its words.
      for (const name of readdirSync(srcDir).filter((f) => /\.tsx?$/.test(f))) {
        const src = readFileSync(srcDir + name, 'utf8');
        for (const m of src.matchAll(/\b(?:tip|coach)\('([\w-]+)(?:\.([\w-]+))?'/g)) {
          const [, key, field = 'text'] = m;
          if (typeof text?.[key]?.[field] !== 'string') problems.push(`${key}${field === 'text' ? '' : `.${field}`}: the game needs it (${name})`);
        }
      }
      if (problems.length) throw new Error(`coach-text.yaml:\n  ${[...new Set(problems)].join('\n  ')}`);
      return `export default ${JSON.stringify(text)};`;
    },
  };
}

// Builds the Play Calling prototype on its own, separate from the game.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), seasons(), coachText()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'app.js', assetFileNames: '[name][extname]' } },
  },
});

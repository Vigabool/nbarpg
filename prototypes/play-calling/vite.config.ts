import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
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

// Builds the Play Calling prototype on its own, separate from the game.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), seasons()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'app.js', assetFileNames: '[name][extname]' } },
  },
});

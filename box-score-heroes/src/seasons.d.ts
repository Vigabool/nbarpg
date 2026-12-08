/** Made by the `seasons` plugin in vite.config.ts from public/data (run `npm run data:build` first). */
declare module 'virtual:seasons' {
  /** The newest season: new runs start here. Live during the year, with a new week every Monday. */
  export const CURRENT_SEASON: string;
  /** The sample week's season (week.json), always bundled. */
  export const SAMPLE_SEASON: string;
  /** The bundled seasons, newest first; `raw` is the compact season file (src/data/format.ts) as text. */
  export const SEASONS: { season: string; live: boolean; weeks: number; throughDate?: string; raw: string }[];
}

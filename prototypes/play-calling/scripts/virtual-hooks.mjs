// Module hooks for virtual-modules.mjs.
import { readFileSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';

const IDS = new Set(['virtual:seasons', 'virtual:coach-text']);

export async function resolve(specifier, context, next) {
  if (IDS.has(specifier)) return { url: specifier, shortCircuit: true };
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url === 'virtual:coach-text') {
    const text = parseYaml(readFileSync(new URL('../coach-text.yaml', import.meta.url), 'utf8'));
    return { format: 'module', source: `export default ${JSON.stringify(text)};`, shortCircuit: true };
  }
  if (url === 'virtual:seasons')
    return {
      format: 'module',
      source: 'export const CURRENT_SEASON = "2025-26"; export const SAMPLE_SEASON = "2025-26"; export const SEASONS = [];',
      shortCircuit: true,
    };
  const out = await next(url, context);
  // Vite fills in import.meta.env (VITE_PLAYTEST); in Node it's empty, which is the default build.
  if (url.includes('/prototypes/play-calling/src/') && out.source) {
    const src = String(out.source);
    if (src.includes('import.meta.env')) return { ...out, source: src.replaceAll('import.meta.env', '({})') };
  }
  return out;
}

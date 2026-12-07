// Lets Node scripts (scripts/reference.ts) import the game's modules: it stands in for what Vite provides: the two virtual modules
// (see vite.config.ts) and import.meta.env. `virtual:coach-text` is the real coach text; `virtual:seasons` is empty (nothing at import
// time reads it). Use: tsx --import ./prototypes/play-calling/scripts/virtual-modules.mjs …
import { register } from 'node:module';

register('./virtual-hooks.mjs', import.meta.url);

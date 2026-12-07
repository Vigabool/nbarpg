#!/bin/bash
# $1 label, $2 tuning JSON: one line per call, each encounter's suggested book (smart bot, 32 built rosters, SALTS seeds
# each: default 4), with the paired difference from the default tuning (Δ, its ± paired). Good for sweeping a grid in
# parallel (SALTS=1 then, one core each). ENCS=goblin-raid,crypt narrows it. Results are cached (report.ts, books.ts).
cd "$(dirname "$0")/../../.."
LABEL="$1" TUNE="$2" BASE_TUNE='{}' ONELINE=1 npx tsx prototypes/play-calling/scripts/report.ts

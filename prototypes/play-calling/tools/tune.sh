#!/bin/bash
# $1 label, $2 tuning JSON: the Goblin Siege's suggested book (Hold the Gate) + the Crypt's suggested book (smart bot, built rosters)
cd /home/user/nbarpg
gh=$(BOTPATH=gate BOOKS=critical-taunt,spread-the-floor,twin-smite,kick-out TUNE="$2" npx tsx prototypes/play-calling/scripts/books.ts | sed -E 's/.*built normal ([-0-9.]+) \(([0-9]+)\/32\) hard ([-0-9.]+).*close ([0-9]+)%.*/\1 \/ \3 (close \4%)/')
cr=$(ENC=crypt BOTPATH=lich BOOKS=critical-taunt,kick-out,shut-it-down,twin-smite TUNE="$2" npx tsx prototypes/play-calling/scripts/books.ts | sed -E 's/.*built normal ([-0-9.]+) \(([0-9]+)\/32\) hard ([-0-9.]+).*close ([0-9]+)%.*/\1 \/ \3 (close \4%)/')
echo "$1 | GH $gh | Crypt $cr"

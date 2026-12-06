#!/bin/bash
# $1 label, $2 tuning JSON: the Goblin Raid's suggested book (Hold the Gate) + the Crypt's suggested book (smart bot, built rosters, SALTS seeds each: default 4)
cd /home/user/nbarpg
gh=$(BOTPATH=gate BOOKS=critical-taunt,spread-the-floor,twin-smite,kick-out TUNE="$2" npx tsx prototypes/play-calling/scripts/books.ts | sed -E 's/.*built normal ([-0-9.]+( ±[0-9.]+)?) \(([0-9]+)\/[0-9]+\) hard ([-0-9.]+( ±[0-9.]+)?).*close ([0-9]+)%.*/\1 \/ \4 (close \6%)/')
cr=$(ENC=crypt BOTPATH=lich BOOKS=critical-taunt,kick-out,shut-it-down,twin-smite TUNE="$2" npx tsx prototypes/play-calling/scripts/books.ts | sed -E 's/.*built normal ([-0-9.]+( ±[0-9.]+)?) \(([0-9]+)\/[0-9]+\) hard ([-0-9.]+( ±[0-9.]+)?).*close ([0-9]+)%.*/\1 \/ \4 (close \6%)/')
echo "$1 | GH $gh | Crypt $cr"

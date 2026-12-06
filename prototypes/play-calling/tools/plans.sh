#!/bin/bash
# Each plan (and the default playbook as a baseline) on the sample week and 32 built rosters, both bots.
# Every plan plays its own bot path (PLANS in content.ts). About 15 minutes at SALTS=1, four times that at the default
# 4 seeds (sim.ts): past the 30-minute limit on a background command, so run it in parts or with SALTS=2.
cd /home/user/nbarpg
run() { # $1 label, $2 encounter, $3 strategy (may be empty)
  echo "=== $1 ($2)"
  ENC=$2 STRATEGY=$3 npx tsx prototypes/play-calling/scripts/sim.ts 2>&1 | grep -E "^(normal|hard) (expert|smart)" | sed -E 's/ breach.*//; s/ \(every saved play and Iso, best defense\)//; s/^/  sample /'
  ROSTERS=8 MODES=balance,offense,defense,flexibility ENC=$2 STRATEGY=$3 npx tsx prototypes/play-calling/scripts/sim.ts 2>&1 | grep -E "wins" | sed 's/^/  built  /'
}
run "baseline (default playbook)" goblin-horde ""
run "Hold the Gate" goblin-horde gh-gate
run "Behead the Horde" goblin-horde gh-behead
run "Troll First" goblin-horde gh-troll
run "Street Fight" goblin-horde gh-street
run "Your book, holding the gate" goblin-horde gh-user
run "Face the Lich" crypt cr-lich
run "Face a Wraith" crypt cr-wraith
run "Stop the Ritual" crypt cr-moon
run "Takedown race" crypt cr-takedown
run "Your book, breaking the ritual" crypt cr-user-break
run "Your book, facing the Lich" crypt cr-user-lich
echo DONE

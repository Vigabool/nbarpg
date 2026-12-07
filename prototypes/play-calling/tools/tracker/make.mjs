// Builds the Strategy Tracker's data from the simulator's results (JSON): node make.mjs <folder>
// Plays each plan with scripts/books.ts (BOOKS=<the plan's book>, BOTPATH=<its path>, 32 built rosters × SALTS seeds)
// for the smart bot (the tuning reference) and the player bot (about a skilled player; bots.ts), unless
// <folder>/results/<plan>-<bot>.json is already there. books.ts caches its results, so a rerun on the same code is
// quick. SMART_ONLY=1 skips the player bot (it takes about a minute and a half a plan). Writes <folder>/tracker/plans.json
// and ideas.json.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const dir = process.argv[2];
if (!dir) throw new Error('node make.mjs <folder>');
const root = new URL('../../../../', import.meta.url).pathname;
const self = fs.readFileSync(new URL(import.meta.url), 'utf8');
const plans = [
  [
    'goblin-raid',
    'gh-gate',
    'Hold the Gate',
    'Kill the Sappers or defuse their charges, break the Shaman’s Lightning Bolt, Fireball the ram crew, clear the hitters (Hexer, Sharpshooter, then the Q2 Bugbear Brute and its Firebomber) until the Chieftain has to come into reach, and the Wolf Riders before they torch the gate. Its book was the Goblin Raid’s suggested playbook until Dec 5. Below the +16 / +6 targets on purpose since Dec 1–3: the user asked for a harder siege and beats the bots by 15–25 on Hard.',
    'critical-taunt,spread-the-floor,twin-smite,kick-out',
    'Thin on Hard',
    'gate',
  ],
  [
    'goblin-raid',
    'gh-behead',
    'Behead the Horde',
    'Clear the three hitters until the Chieftain steps in (he’s out of reach until then), pay the Troll’s toll for the rout, then survive the berserk Troll and the Wolf Riders, who still ride in at halftime and raid.',
    'critical-taunt,spread-the-floor,twin-smite,kick-out',
    'Thin on Hard',
    'behead',
  ],
  [
    'goblin-raid',
    'gh-troll',
    'Troll First',
    'Shoot the moon: the Troll, then the hitters, then the Chieftain, so no toll and no berserker, while the gate takes the full siege. The bots never reach the rout on this path since the Chieftain went out of reach.',
    'critical-taunt,spread-the-floor,twin-smite,kick-out',
    'Not working',
    'troll',
  ],
  [
    'goblin-raid',
    'gh-street',
    'Street Fight',
    'Ignore the fuses and race for takedowns; the gate takes what it takes.',
    'critical-taunt,kick-out,shut-it-down,twin-smite',
    'Thin on Hard',
    'street',
  ],
  [
    'goblin-raid',
    'gh-user',
    'Your book, holding the gate',
    'The user’s Crypt book in the siege. Double Trouble’s Quick no longer dodges the Troll (Dec 1).',
    'critical-taunt,kick-out,twin-smite,double-trouble',
    'Reference',
    'gate',
  ],
  [
    'goblin-raid',
    'gh-user-behead',
    'Your playtest book, beheading',
    'The user’s Behead line (56–37, 59–42 on Nov 30; 68–40, 80–72, 71–46 on Dec 3), with Spread the Floor standing in for their Quick Clear and Stab. Before the Troll change it was +24.5 / +13.2 and destroyed the horde around P9 in 81% of Hard games; with the Chieftain out of reach it routs around P10 and no longer ends early.',
    'critical-taunt,kick-out,double-trouble,spread-the-floor',
    'Reference',
    'behead',
  ],
  [
    'crypt',
    'cr-lich',
    'Face the Lich',
    'Let the ritual run and set up the showdown: the Wight bounty and the Mass, close the graves before halftime (they sink then) so few skeletons are loose, chip the phylactery, then the Death Knight and the Lich. Its book was the Crypt’s suggested playbook until Dec 5. The user wins it by 17–18 on Hard.',
    'critical-taunt,kick-out,shut-it-down,twin-smite',
    'Works',
    'lich',
  ],
  [
    'crypt',
    'cr-wraith',
    'Face a Wraith',
    'Thin the guard and take the Necromancer before halftime, leaving the phylactery: his Wraith rises and Wails, but there is no Lich. The bots break the ritual in 94% of games; the user won two Hard games by 14 and 26.',
    'critical-taunt,kick-out,frost-bolt,twin-smite',
    'Works',
    'break',
  ],
  [
    'crypt',
    'cr-moon',
    'Stop the Ritual',
    'Shoot the moon: break the phylactery, then take the Necromancer before halftime, so nothing rises. The bots pull it off in 25% of Hard games and fall back to a Wraith or the Lich otherwise.',
    'critical-taunt,kick-out,frost-bolt,twin-smite',
    'Works',
    'moon',
  ],
  [
    'crypt',
    'cr-takedown',
    'Takedown race',
    'Ignore the ritual and play for takedowns: the Wight bounty early, the horde’s current hitter first, Spread the Floor (Spacing → Flurry) to clear skeletons, then the Death Knight and the Lich. With Regroup instead of Spread the Floor the loose dead sank it (−4.3 / −16.2); with 7-HP skeletons, Spacing → Flurry clears four at a time.',
    'critical-taunt,spread-the-floor,shut-it-down,twin-smite',
    'Thin on Hard',
    'takedown',
  ],
  [
    'crypt',
    'cr-user-break',
    'Your book, breaking the ritual',
    'The user’s playbook: Critical Taunt, Kick Out, Twin Smite, Spread the Floor (Double Trouble before Nov 29), on the bots’ Face a Wraith path.',
    'critical-taunt,kick-out,twin-smite,spread-the-floor',
    'Works',
    'break',
  ],
  [
    'crypt',
    'cr-user-lich',
    'Your book, facing the Lich',
    'The same playbook on the bots’ Lich path.',
    'critical-taunt,kick-out,twin-smite,spread-the-floor',
    'Works',
    'lich',
  ],
];
fs.mkdirSync(`${dir}/results`, { recursive: true });
fs.mkdirSync(`${dir}/tracker`, { recursive: true });
/** A plan's results for one bot: books.ts's JSON (read from the folder, or played now). */
function results(encounter, id, playbook, path, bot) {
  const file = `${dir}/results/${id}-${bot}.json`;
  if (!fs.existsSync(file)) {
    console.error(`${id}: the ${bot} bot…`);
    execFileSync('npx', ['tsx', 'prototypes/play-calling/scripts/books.ts'], {
      cwd: root,
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, ENC: encounter, BOOKS: playbook, BOTPATH: path ?? '', BOTKIND: bot, JSON_OUT: file, QUIET: '1' },
    });
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')).books[0];
}
const names = { wa: 'Warrior', cl: 'Cleric', ro: 'Rogue', wi: 'Wizard', ra: 'Ranger' };
const round = (x) => (x == null ? null : Math.round(x * 10) / 10);
const rows = plans.map(([encounter, id, name, idea, playbook, status, path]) => {
  const s = results(encounter, id, playbook, path, 'smart');
  const p = process.env.SMART_ONLY ? null : results(encounter, id, playbook, path, 'player');
  const top = Object.entries(s.heroes).sort((a, b) => b[1] - a[1]);
  return {
    encounter: encounter === 'crypt' ? 'The Crypt' : 'Goblin Raid',
    id,
    plan: name,
    idea,
    playbook: playbook
      .split(',')
      .map((x) =>
        x
          .split('-')
          .map((w) => w[0].toUpperCase() + w.slice(1))
          .join(' '),
      )
      .join(' · '),
    status,
    smart_normal: round(s.normal.mean),
    smart_hard: round(s.hard.mean),
    smart_normal_err: round(s.normal.err),
    smart_hard_err: round(s.hard.err),
    smart_wins_normal: s.normal.wins,
    smart_games: s.normal.n,
    smart_close: Math.round(s.close * 100),
    smart_hard_lost: Math.round(s.hard.loss * 100),
    smart_hard_p10: s.hard.p10,
    player_normal: round(p?.normal.mean),
    player_hard: round(p?.hard.mean),
    top_scorer: `${names[top[0][0]]} ${top[0][1]}, ${names[top[1][0]]} ${top[1][1]}`,
  };
});
const meta = [
  { label: 'make.mjs', value: self, type: 'code', lang: 'javascript' },
  { label: 'Rosters', value: '32 built rosters: weeks 1–8 of 2025-26, four auto-draft modes, suggested heroes, Smart-picked games' },
  {
    label: 'Margins',
    value: 'Average heroes minus horde a game over 32 built rosters × 4 dice seeds (± the standard error across seeds); wins out of those games on Normal',
  },
  {
    label: 'Bots',
    value:
      'Smart: the plan’s four plays, the best call one turn ahead (the tuning reference). Player: Coach’s Call’s builder played like a person (a narrower search, one of its best few plays at random), calibrated to about the user’s lead over the smart bot.',
  },
  {
    label: 'Bot paths',
    value:
      'Each plan’s bots follow its path (Crypt: lich, break, moon or takedown; Goblin Raid: gate, behead, troll or street). Since Nov 29 the bots also see the horde’s turn (BOT in the engine).',
  },
];
fs.writeFileSync(`${dir}/tracker/plans.json`, JSON.stringify({ rows, meta }, null, 1));
const ideas = [
  [
    'Armor counts toward the stop (Dec 6)',
    'Hero Armor was worth about 1 point a game: a horde hit scores the same whatever its size, and Provoke’s Armor went to the finisher, rarely the horde’s target. Now Armor on the hero the horde’s play is aimed at adds 5% a point to the stop chance (armorStop), and Provoke’s Armor goes to that hero, the Warrior if the striker is Taunted (armorGuard). Smart bot, Normal / Hard: suggested books Goblin Raid +6.5 / −4.9 → +9.0 / −2.3, Crypt +15.5 / +8.3 → +17.5 / +8.5, Lair +14.3 / −0.5 → +17.5 / +2.8; the plans here (all with Critical Taunt) gained more, Hold the Gate −6.8 → +0.3 and Face the Lich +8.1 → +14.4 on Hard. Watch: the Crypt plans are now well over the +16 / +6 targets, and the Lair’s close games fell from 45% to 34%.',
    'Hold the Gate',
    'Testing',
  ],
  [
    'Suggested books per encounter, built from the user’s plays (Dec 5)',
    'Each encounter starts on its own suggested book (the player’s own for it once they change a play; Suggest plays goes back). Critical Taunt, Kick Out and Split Crit Shot in all three, Twin Smite only in the Crypt (holy damage), plus one play for the encounter. Smart bot, 32 built rosters, Normal / Hard: Goblin Raid + Provocative +4.9 / −6.8 (was +5.4 / −6.8); Crypt + Twin Smite +15.5 / +8.3 (was +12.8 / +7.9); Lair + Shut It Down +14.3 / −0.5 (was +18.0 / +3.2). Split Crit Shot and Provocative are now library plays. The plans here keep their own books.',
    '',
    'Testing',
  ],
  [
    'The builder bot: plays designed on the fly (Dec 5)',
    'The user’s idea: a bot that builds each possession’s play from the heroes’ moves (a beam search over finishers and enablers in any order, with a touch cost for scarce heroes) instead of picking from a book. Built rosters, Normal / Hard: Goblin Raid +42.4 / +36.8, Crypt +52.7 / +44.3, Lair +27.6 / +15.1, with 2–11% close games. About the user’s level in the Crypt and the Lair, well above it in the Siege, where it clears the hitters by P5 and never routs. Not the tuning reference: the user doesn’t want the difficulty set by optimal play.',
    '',
    'Answered',
  ],
  [
    '✨ Suggest builds a play (Dec 5)',
    'The in-game Suggest now runs the builder bot, seeded with the player’s library, instead of picking from the four-play book; a play that matches a saved one lights up its chip. About 0.8 seconds a tap in a headless browser.',
    '',
    'Testing',
  ],
  [
    'The Goblin Firebomber (Dec 3)',
    'The user’s idea: a splash enemy, the horde’s Spacing, arriving with the Brute behind its Taunt. Its Firepot is a setup step in the horde’s play: 3 to every hero before the strike, scoring only the takedowns it causes; a stop cancels it. Hold the Gate −4.5 → −6.8 on Hard; off nights unchanged on the sample week. Watch: does firepot plus strike make the Wizard (22 HP) a takedown too often, and does Screen earn a slot?',
    'Hold the Gate',
    'Testing',
  ],
  [
    'The hunt: the second half goes after your top scorer (Dec 3)',
    'Difficulty that spares an average night: Storm the Walls aims at the hero who has scored the most, and a hit on them scores 3 more. Without the bounty it made the game easier (fewer takedowns than hitting the most hurt hero). The Brute arriving as soon as the hitters fall was measured and left off: it cost a cold-Ranger night the most.',
    'Hold the Gate',
    'Testing',
  ],
  [
    'The Chieftain out of reach, the Bugbear Brute, a +5 breach (Dec 1–3)',
    'The user’s design after three early routs (P5–P7): the Chieftain leads from behind the lines until the horde calls him as its finisher, a possession before he strikes, and only once the Hexer, the Sharpshooter and the Q2 Bugbear Brute (Taunt, Armor 1) have fallen. The gate falling scores +5, a change of phase rather than a loss. The rout moved from P6.5 to about P10. Rejected: keeping the ram going after the rout (the Chieftain holds the army together).',
    'Behead the Horde',
    'Testing',
  ],
  [
    'The Wolf Riders (Dec 1)',
    'The user’s idea for a harder siege and a second half that matters. Three Quick outriders (12 HP, worth 2) arrive at halftime on every path and survive the rout: each torches the gate for 1 a turn until a breach or a rout, then raids for 1 a turn. Gate levers alone (gate 50 HP, 1 point per 2 damage, Rally 2, stronger fuses, a 4th Sapper) cost the gate plans 4–9 on Hard and Behead at most 2. Hold the Gate +14.8 / +4.4 → +13.2 / +3.3; the user’s Behead book +19.3 / +5.6 → +6.9 / −9.3. Watch whether the riders plus the berserk Troll are too much after an early rout.',
    'Behead the Horde',
    'Testing',
  ],
  [
    'Quick can’t dodge the Troll (Dec 1)',
    'Two Hard Behead wins ended after P7 and P8; Spacing’s Quick had dodged the toll four times (12 points). The toll and the Rampage are now Sure. The user’s Behead book +24.5 / +13.2 → +19.3 / +5.6; Hold the Gate +15.4 / +6.7 → +14.8 / +4.4.',
    'Behead the Horde',
    'Testing',
  ],
  [
    'Horde calls follow a switch (Dec 1)',
    'A playtest timeout came from a Fireball that took out the Hexer: Horde calls still showed the old call, and the switched play (the Chieftain’s strike) took down the Wizard. Horde calls, the builder’s call line and the badges now show the play the horde would switch to.',
    '',
    'Answered',
  ],
  [
    'The loose dead up to 4, and the graves sink at halftime (Nov 29)',
    'From playtests where ignoring the skeletons cost only 12 points (24 standing, capped at 2 a turn) and the open graves paid +6 to +9 late. Now each skeleton beyond the first 3 scores 1 a turn, up to 4 (raised to 8 later on Nov 29, after two blowouts ignoring the skeletons: 68–50 and 85–48), and the open graves sink at halftime, so closing them only scores in the first half. Replaying two of those games by hand: 73–56 becomes 64–68, 70–52 becomes 64–64. The bots clear skeletons, so their plans barely move, except the Takedown race (−4.3 / −16.2).',
    'Takedown race',
    'Testing',
  ],
  [
    'A timeout shows you the stop roll',
    'A timeout replays the same roll, so retaking a possession tells you whether the first roll was low (a stop at 34% then again at 18%). Kept: timeouts are for undoing a bad decision, and a fresh roll would let you fish for stops instead.',
    '',
    'Answered',
  ],
  [
    'Destroy the horde (replaces the mercy rule, Nov 29)',
    'Clearing the board still ends the game, now with a bonus: +2 for each possession left (at least +2). The objectives panel advertises it once two enemies are left, and the builder says when a play would do it. It ended 4 of the user’s 6 Hard Crypt games (the bots: 1 in 32), so it barely moves bot margins (+0.1 to +1.0). Watch it in week-over-week testing with real rosters.',
    '',
    'Testing',
  ],
  [
    'Skeletons reknit (Nov 29)',
    'Wounded skeletons heal to full at the end of every possession, so Spacing’s chip damage can’t stack into a late board wipe (a playtest took 15 in one possession, +15, and won 91–59). The bots don’t move. Next, if Q4 feels empty once the Lich falls: a Q4 hitter.',
    'Face the Lich',
    'Testing',
  ],
  [
    'Bots that see the horde’s turn (Nov 29)',
    'The bots now play out the horde’s turn after each candidate play and count its hits, hero takedowns, Death Bolt and Wail at half weight, minions count by the kill rather than by HP, and taking the Shambling Mass early costs the skeletons it would eat. Every plan gained (Face the Lich +14.0 / +3.9 → +16.2 / +8.3; Clear the Ram +10.3 / +1.4 → +12.4 / +3.4). The game is unchanged: the targets moved instead, to about +16 on Normal and +6 on Hard for the smart bot, until different players play the full game.',
    '',
    'Answered',
  ],
  [
    'No bone piles, and skeletons at 7 HP (Nov 29)',
    'Every kill sticks (the Wight’s Raise Dead is gone with the piles), and skeletons have their own HP, 7 (goblins stay at 9). Spacing → Flurry now clears about four skeletons, as many as a Fireball, and puts the Takedown race back in play (−19.5 → −1.1 on Hard). Removing the piles only moved books that kill skeletons with weapons.',
    'Takedown race',
    'Testing',
  ],
  [
    'Faster possessions: stacked minions and projected play chips (Nov 29)',
    'Identical skeletons and goblins share one chip (“💀 9 ×12”), and open graves one card. Each saved play shows its best target, your points and the horde’s turn on its chip, on the plan bar too: tap a chip, then Run. Nov 29 playtests ran 42–76 seconds a possession; measure again.',
    '',
    'Testing',
  ],
  [
    'The dead are loose, and four Crypt strategies (Nov 29)',
    'Once the ritual ends, 4 standing skeletons scored 1 a turn and 5 or more 2 (raised to up to 4 the same day), so ignoring them costs points. The Crypt’s plans are now Face the Lich, Face a Wraith, Stop the Ritual (shoot the moon) and a Takedown race, each with its own bot path. Fire Volume is no longer a listed plan.',
    'Face the Lich',
    'Testing',
  ],
  [
    'A 4th grave (Nov 28)',
    'Three playtests broke the phylactery with a Smite split plus a fast-break Crit split (12 + 18 = 30) and cleared the board by P9. Four graves now start open; the phylactery went to 40 HP for one playtest and is back at 30 to try four graves alone. Fire Volume, with no holy damage, falls to +5.3 / −8.2.',
    'Fire Volume',
    'Testing',
  ],
  [
    'The Shambling Mass and the Death Knight (Nov 28)',
    'From a playtest where every hit on the Wizard was a one-shot and the second half was the Lich alone. The Mass absorbs a skeleton each turn (hit +4, one guard fewer); the Death Knight arrives at halftime, halved while the phylactery stands. Horde hits ×0.75 in both encounters: a landed hit takes a hero down 24–40% of the time, was 39–57%.',
    'Stop the Ritual',
    'Testing',
  ],
  [
    'The Crypt reworked (Nov 28)',
    'The Necromancer’s transformation ritual: a flat clock to halftime (now 4 a turn, 5 on Hard), skeletons ward him while 3 or more stand, graves raise one a turn, an early takedown breaks the ritual and leaves a Wraith, otherwise the Lich rises at halftime; the phylactery halves the Lich and keeps the Wraith re-forming.',
    'Stop the Ritual',
    'Testing',
  ],
  [
    'Defense by count (Nov 28)',
    'Each hero off the ball adds about 12% × its defensive tier to the chance of stopping the horde’s play (cap 60%), rolled once a possession. Replaced Protect, Ward, Close Out, the Steal, Strip the Ball and Triage.',
    'Lockdown',
    'Testing',
  ],
  [
    'Horde halftime adjustments',
    'The double-team was too obscure and is gone. What should the horde do at halftime, and how does the player see it coming?',
    '',
    'Open',
  ],
  [
    'Stops and fast breaks (superseded)',
    'Built: Help Defense (Protect Armor 8), the Steal, Spacing passes Quick, a stop gives the next finisher Crit. No defender stops a hit alone. Goblin Raid stops went from 18% to 30% of hits; Lockdown (expert) from −2.8 to +5.5 on Normal.',
    'Lockdown',
    'Testing',
  ],
  [
    'Ward never makes a stop',
    'Fixed: Ward is Armor 8 × tier like Protect. With Close Out it stops 17–20% of hits; Blink (Quick) was rejected as a one-defender sure stop.',
    'Holy Chain',
    'Answered',
  ],
  ['Is Spacing’s Quick too good?', 'No: at most 14 dodges in 64 games, even in Spacing books. Hex and Enervate now take a hero’s Quick away.', '', 'Answered'],
  [
    'Holy Chain was the Crypt’s best plan by far',
    'Superseded by the rework: the Crypt’s plans are now Stop the Ritual, Face the Lich and Fire Volume.',
    '',
    'Answered',
  ],
  [
    'Re-tune difficulty after the defense changes',
    'Done without extra HP: +1 each turn the ram hits or the Ritual grows, and Champion hits score 3 on Hard. Smart bot, default book: Goblin Raid +11.3 / +2.9 (44% close games), Crypt +14.6 / +0.2 (39% close).',
    '',
    'Answered',
  ],
  [
    'A phylactery that hardens before halftime',
    'Starts around 25 HP and gains 3 at each enemy turn up to 40 at halftime (damage stays): cheap to focus early at the cost of other threats, out of easy Smite range later. Variant: starts at 40 and heals 3–4 a turn until halftime. Waiting on a playtest of the 40-HP phylactery first.',
    'Stop the Ritual',
    'Open',
  ],
  ['Full-court press', 'Run one possession with all five heroes and no defenders: big offense, an unopposed horde turn.', '', 'Open'],
  [
    'Specials as plans',
    'Each double-double or triple-double special unlocks a plan: Volley as the Ranger’s crew clear, Chain Lightning Exposing every Champion.',
    '',
    'Open',
  ],
  [
    'A Lich that matters',
    'Done in the Crypt rework: 3× the boss’s HP, a Death Bolt every turn, the phylactery’s shield, and now the Death Knight beside it.',
    'Face the Lich',
    'Answered',
  ],
  [
    'A cold shooter in the Crypt',
    'Sample week with a cold Wizard, smart bot: the default book loses 52–76 (Normal) and 50–86 (Hard); Holy Chain wins 56–28 and 56–46. Holy Chain is the answer when the shooter is cold.',
    'Holy Chain',
    'Answered',
  ],
  ['Hoard and Hearth objectives', 'The Dragon’s Lair’s Hoard (push your luck) and the Giant’s Hall’s Hearth (a tug-of-war scored each quarter).', '', 'Open'],
  [
    'Possession time',
    'Playtests ran 80–120 seconds a possession, 42–76 in the Nov 29 Crypt games, and 26 in the last one (after stacked minions, play chips and the tuckable plan bar). The goal of about 20 may itself change.',
    '',
    'Open',
  ],
  [
    'Critical Taunt is in five of six plans',
    'With Backstab ×2.5 against a Taunt, the Rogue scores 22–29 a game in every book that has it. Without it the best Goblin Raid book is +13 on Normal and +1 on Hard.',
    'Clear the Ram',
    'New',
  ],
  ['The Ritual runs away when untended', 'Fixed, then replaced: the reworked ritual scores a flat clock until halftime, whatever the crowd.', '', 'Answered'],
].map(([idea, detail, plan, status]) => ({ idea, detail, plan, status }));
fs.writeFileSync(
  `${dir}/tracker/ideas.json`,
  JSON.stringify(
    { rows: ideas, meta: [{ label: 'Source', value: 'docs/backlog.md, “Play-calling prototype: ideas to come back to”, and the plan search' }] },
    null,
    1,
  ),
);
console.log(JSON.stringify(rows.map((r) => [r.plan, r.smart_normal, r.smart_hard, r.expert_normal, r.top_scorer])));

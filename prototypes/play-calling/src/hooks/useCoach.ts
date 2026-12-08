import { useState } from 'react';
import { CLASS_INFO, encounterWords, short } from '../content';
import { defenders, onField, stopChance, type Game } from '../engine';
import { encounterUI } from '../encounters/ui';
import { coach, tip } from '../coachText';
import { type CoachStep, type HelpRegion } from '../coach';
import { nextFirst } from '../firsts';
import { type BuildStep, playWhy } from '../build';
import { type Replay } from '../replay';
import { type Modal, type Screen } from '../nav';
import { type Builder } from './useBuilder';

// Teaching: the Practice game's coach (which tip shows, from the screen and the play being built), the ? overlay and the
// first-sight cards.

export function useCoach(args: {
  practice: boolean;
  coachDone: boolean;
  screen: Screen;
  modal: Modal | null;
  game: Game;
  replay: Replay | null;
  builder: Builder;
  seen: string[];
  seenOff: boolean;
}) {
  const { practice, coachDone, screen, modal, game, replay, seen, seenOff } = args;
  const { slots, planOpen, sim, aimSlot, presetName, anyTouches, aim } = args.builder;
  /** The coach's tips the player has moved past with their button. */
  const [coachAck, setCoachAck] = useState<string[]>([]);
  /** The ? overlay is open. */
  const [helpOpen, setHelpOpen] = useState(false);
  const coachStep: CoachStep | null = (() => {
    if (!practice || coachDone || helpOpen) return null;
    // Words come from coach-text.yaml: `tip(key, vars, button)`.
    const acked = (id: string) => coachAck.includes(id);
    // The card tour opens the Wizard's details: the one pop-up the coach talks over.
    if (modal) {
      if (modal.kind === 'hero' && modal.cls === 'warrior' && screen === 'game' && game.possession === 0 && acked('tour-hero') && !acked('tour-detail')) {
        const w = game.heroes.warrior;
        return {
          id: 'tour-detail',
          sel: '.modal',
          low: true,
          ...tip('tour-detail', { player: w.player, specials: coach(w.td ? 'tour-detail.td' : w.dd ? 'tour-detail.dd' : 'tour-detail.none') }, true),
        };
      }
      return null;
    }
    if (screen === 'plan') {
      // The overview: the heroes, the horde (its tab and scouting report), how a game goes, then the playbook.
      if (!acked('overview-heroes')) return { id: 'overview-heroes', sel: '.hero-grid', ...tip('overview-heroes', {}, true) };
      if (!acked('overview-horde-tab')) return { id: 'overview-horde-tab', sel: '#tab-horde', ...tip('overview-horde-tab') };
      if (!acked('overview-scout')) return { id: 'overview-scout', sel: '.scout', ...tip('overview-scout', {}, true) };
      if (!acked('overview-game')) return { id: 'overview-game', sel: '#tab-heroes', ...tip('overview-game') };
      return { id: 'plan', sel: '.tipoff', ...tip('plan') };
    }
    if (screen === 'halftime') return acked('half') ? null : { id: 'half', ...tip('half', {}, true) };
    if (screen !== 'game') return null;
    if (replay) {
      // The second possession's summary reads Lockdown's lines, says why it worked, then explains a stop.
      if (replay.possession === 1) {
        if (replay.play?.id === 'lockdown' && !(acked('off1-score') && acked('off1-why'))) {
          // Read the numbers off the replay: the Wizard's HP after Empower, and the Anchor's points.
          const after = (si: number) => [...replay.frames].reverse().find((f) => f.step === si)?.game;
          const wiz = after(1)?.heroes.wizard;
          const fin = replay.frames.filter((f) => f.step === 2 && f.side === 'party' && f.pts);
          const bucket = fin.find((f) => f.kind === 'step')?.pts ?? 0;
          const kos = fin.filter((f) => f.kind === 'ko');
          const koName = (f: (typeof kos)[number]) => {
            const e = replay.before.enemies.find((x) => x.id === f.target);
            return e?.kind === 'charge' ? 'the charge' : `the ${short(e?.name ?? 'enemy')}`;
          };
          const total = fin.reduce((t, f) => t + (f.pts ?? 0), 0);
          if (!acked('off1-score'))
            return {
              id: 'off1-score',
              sel: '.csum-you',
              ...tip(
                'off1-score',
                {
                  total,
                  hp: wiz?.hp,
                  bucket: bucket ? coach('off1-score.bucket', { points: bucket }) : '',
                  takedowns: kos.length ? coach('off1-score.takedowns', { list: kos.map((f) => `+${f.pts} for ${koName(f)}`).join(' and ') }) : '',
                },
                true,
              ),
            };
          return { id: 'off1-why', sel: '.csum-you', ...tip('off1-why', {}, true) };
        }
        if (!replay.after.fastBreak) return null;
        const dodged = replay.frames.some((f) => f.tag.ev === 'hit' && !!f.tag.dodged);
        return {
          id: 'summary-stop',
          sel: '.csum-stop',
          allow: '.sum-next',
          ...tip('summary-stop', { how: coach(dodged ? 'summary-stop.dodged' : 'summary-stop.defense') }),
        };
      }
      if (replay.possession !== 0) return null;
      return !acked('summary-offense')
        ? { id: 'summary-offense', sel: '.csum-you', ...tip('summary-offense', {}, true) }
        : { id: 'summary-defense', sel: '.csum-them', allow: '.sum-next', ...tip('summary-defense') };
    }
    if (game.phase !== 'party' || !anyTouches) return null;
    const p = game.possession;
    // The third possession: the coach walks the player through building Spacing → Aimed Shot on the Sapper and the Shaman,
    // with the fast break's free Crit standing in for Empower.
    if (p === 2 && game.fastBreak) {
      const fin = slots[3];
      const spacing = slots.slice(0, 3).some((x) => x?.move === 'spacing');
      const picks = fin?.picks ?? (fin?.target ? [fin.target] : []);
      const kindOf = (id: string) => game.enemies.find((e) => e.id === id)?.kind;
      if (!planOpen && !sim.ready) return { id: 'build2', sel: '.plantile.build', ...tip('build2') };
      if (planOpen && aimSlot === null && !spacing) return { id: 'build-spacing', sel: '.qcard[data-move="spacing"]', ...tip('build-spacing') };
      if (planOpen && aimSlot === null && spacing && !fin)
        return {
          id: 'build-finisher',
          sel: '.pickfin, .qcard[data-move="aimed"]',
          allow: '.pickfin, .qtabs [role="tab"], .qcard[data-move="aimed"]',
          scrollTo: '.qcard[data-move="aimed"]',
          ...tip('build-finisher'),
        };
      if (aimSlot === 3 && fin?.move === 'aimed') {
        const want = ['cutthroat', 'shaman'];
        const cards = want.map((k) => `.ecard[data-kind="${k}"]`).join(', ');
        return want.every((k) => picks.some((id) => kindOf(id) === k))
          ? { id: 'build-aim', sel: '.aimdone.primary', ...tip('build-aim-done') }
          : { id: 'build-aim', sel: cards, allow: cards, ...tip('build-aim') };
      }
      if (planOpen && aimSlot === null && sim.ready) {
        const inPlay = new Set(slots.filter((x): x is BuildStep => !!x).map((x) => x.cls));
        return {
          id: 'build-run',
          sel: '.runfoot',
          ...tip('build-run', {
            points: sim.shot.points,
            defenders: defenders(game, inPlay).length,
            stop: Math.round((sim.horde?.stop ?? stopChance(game, inPlay)) * 100),
          }),
        };
      }
    }
    if (aimSlot !== null) return { id: 'aim', sel: '.enemies', allow: '.enemies, .aimdone', ...tip('aim') };
    if (planOpen) return acked('builder') ? null : { id: 'builder', sel: '.sheet.builder', ...tip('builder', {}, true) };
    if (p === 0) {
      if (!sim.ready) {
        // The card tour: a hero card, the hero's details (a pop-up, above), an enemy card and the Chieftain.
        if (!acked('tour-hero')) return { id: 'tour-hero', sel: '.hcard[data-cls="wizard"]', ...tip('tour-hero', {}, true) };
        if (!acked('tour-detail')) return { id: 'tour-hero-tap', sel: '.hcard[data-cls="warrior"]', ...tip('tour-hero-tap') };
        if (!acked('tour-enemy')) return { id: 'tour-enemy', sel: '.ecard[data-kind="sharpshooter"]', ...tip('tour-enemy', {}, true) };
        if (!acked('tour-chief')) return { id: 'tour-chief', sel: '.ecard[data-kind="chieftain"]', ...tip('tour-chief', {}, true) };
        return { id: 'suggest0', sel: '.chipbtn.suggest', ...tip('suggest0') };
      }
      // The coach's first call is Split Crit Shot on the Sharpshooter and the Hexer (see suggest()): first the play, then Run.
      const firstCall = presetName === 'Split Crit Shot';
      if (firstCall && !acked('play0')) {
        const left = (kind: string) => {
          const e = onField(game).find((x) => x.kind === kind);
          const h = e && sim.hits.find((x) => x.id === e.id);
          return h ? (h.ko ? 'down' : `at ${h.after} HP`) : '';
        };
        return {
          id: 'play0',
          sel: '.playchip[data-play="split-crit-shot"]',
          ...tip('play0', { points: sim.shot.points, sharpshooter: left('sharpshooter'), hexer: left('hexer') }, true),
        };
      }
      return { id: 'run0', sel: '.plantile', ...(firstCall ? tip('run0') : tip('run-why', { why: playWhy(game, slots, sim) })) };
    }
    if (p === 1) {
      if (!acked('timeouts')) return { id: 'timeouts', sel: '.timeoutbtn', ...tip('timeouts', { timeouts: game.timeouts }, true) };
      if (!acked('calls')) return { id: 'calls', sel: '.call', ...tip('calls', {}, true) };
      if (!acked('calls-objective'))
        return {
          id: 'calls-objective',
          sel: ['ram', 'charges', 'plant', 'bolt', 'shaman'].map((k) => `.callrowwrap[data-call="${k}"]`).join(', '),
          ...tip('calls-objective', {}, true),
        };
      if (!acked('calls-attack')) {
        const call = sim.horde ? sim.horde.call : game.call;
        const striker = call && game.enemies.find((e) => e.id === [...call.actors].reverse().find((x) => !!x));
        const victim = aim ?? call?.target ?? undefined;
        return {
          id: 'calls-attack',
          sel: '.callrowwrap[data-call="call"]',
          ...tip('calls-attack', { striker: short(striker?.name), hero: victim ? CLASS_INFO[victim].name : undefined }, true),
        };
      }
      if (!acked('calls-stop')) return { id: 'calls-stop', sel: '.callrow.called .cbadge', ...tip('calls-stop', {}, true) };
      if (!sim.ready) return { id: 'suggest1', sel: '.chipbtn.suggest', ...tip('suggest1') };
      // The coach's second call is Lockdown on the Sharpshooter and the charge (see suggest()): the play, then Run.
      const lockdown = presetName === 'Lockdown';
      if (lockdown && !acked('play1')) return { id: 'play1', sel: '.playchip[data-play="lockdown"]', ...tip('play1', {}, true) };
      return { id: 'run1', sel: '.plantile', ...(lockdown ? tip('run1') : tip('run-why', { why: playWhy(game, slots, sim) })) };
    }
    if (p === 2)
      return sim.ready
        ? { id: 'run2', sel: '.plantile', allow: '.plantile, .planline', ...tip('run2') }
        : { id: 'chips', sel: '.planrow .presetrow', allow: '.planrow .presetrow, .plantile', ...tip('chips') };
    if (p === 3 && !acked('help')) return { id: 'help', sel: '.helpbtn', allow: '.helpbtn', ...tip('help', {}, true) };
    return null;
  })();
  // A first-sight card when nothing else is talking (the coach, the ? overlay, a summary); it can sit under a wave banner.
  const firstCard = screen === 'game' && !replay && !coachStep && !helpOpen && !seenOff ? nextFirst(game, seen) : null;
  return { coachStep, setCoachAck, helpOpen, setHelpOpen, firstCard };
}

/** The ? overlay's regions on the game screen. */
export function helpRegions(game: Game): HelpRegion[] {
  return [
    {
      sel: '.board-inner',
      label: 'Score',
      frame: true,
      guide: 'Scoring',
      text: 'Heroes against the horde, four quarters of three possessions (12 in all; halftime after 6). The small +N under each side is what the play you’ve set scores, and what the horde’s turn after it would score.',
    },
    {
      sel: '.board-tools',
      label: 'Timeouts · Log · Menu',
      frame: true,
      guide: 'Timeouts',
      text: 'A timeout takes back your last possession (two a game). Log is the play-by-play. Menu has How it works, the board and summary settings, difficulty and starting over.',
    },
    {
      sel: '.board-heroes',
      label: 'Your heroes',
      frame: true,
      guide: 'Touches',
      text: 'Each hero’s HP and 🏀 touches left: every play a hero is in uses one, and out of touches they can’t play. Ball = in your play, D = on defense, 🎯 = the horde’s target. Tap a hero for their moves.',
    },
    {
      sel: '.objectives',
      label: encounterUI(game.encounter)?.help?.label ?? 'Objectives',
      guide: encounterUI(game.encounter)?.guide.name,
      text: encounterUI(game.encounter)?.help?.text ?? '',
    },
    {
      sel: '.call',
      label: 'Horde calls',
      guide: 'Defense',
      text: 'What the horde will do on its turn, and what each part scores. Its called play (a Champion’s strike) can be stopped: heroes not in your play defend, and the % is their chance. Tap a row for details.',
    },
    {
      sel: '.enemies',
      label: 'The horde',
      guide: 'Defenses',
      text: 'Each card: HP, the points (pts) for taking it down, and its statuses. Your finisher scores 2 for damaging a Champion, plus each takedown. Tap a card for details.',
    },
    {
      sel: '.panel.goblins',
      label: encounterWords(game.encounter).minionsLabel ?? 'Minions',
      guide: 'Takedowns',
      text: 'Small enemies, stacked by HP. Hitting them makes no bucket, but each takedown scores, and some of them feed the horde’s objective.',
    },
    {
      sel: '.planbar',
      label: 'Your play',
      frame: true,
      guide: 'A possession',
      text: '✨ Coach’s Call: the coach builds a good play from your heroes’ moves, and you can use it every possession. Your saved plays show what they’d score on their best target: + for you, then + for them (the horde’s turn after). Build makes your own. Then Run.',
    },
  ];
}

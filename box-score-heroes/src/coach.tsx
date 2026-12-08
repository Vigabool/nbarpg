import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Rich } from './terms';

/*
 * Teaching layers for new players (Dec 5):
 * - `Coach`: the Practice game's tips. One bubble at a time points at the thing to tap next (a ring around it), and the
 *   player can still tap anything. The App decides the step from the game's state.
 * - `HelpLayer`: the ? button's overlay. It labels each area of the game screen; tap a label for what it is.
 */

/** Where an element is on screen, or null when it isn't rendered. */
function rectOf(sel: string): DOMRect | null {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width || r.height ? r : null;
}

/** Every rendered element a selector matches, on screen. */
function rectsOf(sel: string): DOMRect[] {
  return [...document.querySelectorAll<HTMLElement>(sel)].map((el) => el.getBoundingClientRect()).filter((r) => r.width || r.height);
}

/** Re-render every animation frame while mounted, so overlays follow the page as it scrolls and re-lays out. */
function useFrame(on = true) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!on) return;
    let id = 0;
    const loop = () => {
      tick((t) => (t + 1) % 1_000_000);
      id = window.requestAnimationFrame(loop);
    };
    id = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [on]);
}

export interface CoachStep {
  /** Steps with the same id are the same tip (it scrolls its target into view once). */
  id: string;
  /** The element to point at; without one the bubble sits at the bottom of the screen. */
  sel?: string;
  /** What to scroll into view when it's there (a move card that shows up once a tab is picked); otherwise `sel`. */
  scrollTo?: string;
  title?: string;
  text: string;
  /** A button that moves on (for tips that don't wait for a tap on the game). */
  ok?: string;
  /**
   * What the player may tap on the game while the tip is up; every other tap is held back so the walkthrough stays on
   * script. Defaults to `sel` for tips without an `ok` button (they wait for that tap) and to nothing for tips with one.
   */
  allow?: string;
  /**
   * Keep the bubble at the bottom of the screen, whatever the room beside the target: for a summary card, so the bubble
   * never covers the summary's Next ▸ at the top.
   */
  low?: boolean;
}

/** Taps that always go through: the tip itself and the rule pop-up a term in it opens. */
const ALWAYS = '.coach-bubble, .termback';

/** One coaching tip: a ring around the target and a bubble beside it. */
export function Coach(props: { step: CoachStep; onOk: () => void; onSkip: () => void }) {
  useFrame();
  const { step } = props;
  const scrolled = useRef<Element | null>(null);
  // Each frame: scroll the tip's element into view once, and again when a different element takes its place.
  useEffect(() => {
    if (!step.sel) return;
    const el = (step.scrollTo && document.querySelector<HTMLElement>(step.scrollTo)) || document.querySelector<HTMLElement>(step.sel);
    if (!el || scrolled.current === el) return;
    scrolled.current = el;
    // A play button can sit off the side of the play bar's scrolling row.
    if (el.closest('.presetrow')) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    // A card in the possession summary, or a move in the builder, scrolls inside its sheet.
    if (el.closest('.sheet.replay, .sheet.builder .qgrid')) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // Fixed and sticky parts of the screen are always in view; anything else is brought to the middle if it's hidden.
    const r = el.getBoundingClientRect();
    const sheet = rectOf('.sheet');
    const bottom = sheet ? sheet.top : window.innerHeight;
    const top = rectOf('.board-heroes')?.bottom ?? 0;
    if (!el.closest('.sheet, .board, .board-heroes, .board-toolbar') && (r.top < top || r.bottom > bottom)) {
      window.scrollBy({ top: r.top - top - 16, behavior: 'smooth' });
    }
  });
  const bubble = useRef<HTMLDivElement>(null);
  // Hold back every tap the tip doesn't ask for (scrolling still works), and nudge the tip so the player sees why.
  const allow = step.allow ?? (step.ok ? undefined : step.sel);
  useEffect(() => {
    const guard = (e: MouseEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || t.closest(ALWAYS) || (allow && t.closest(allow))) return;
      e.preventDefault();
      e.stopPropagation();
      const b = bubble.current;
      if (b) {
        b.classList.remove('nudge');
        void b.offsetWidth;
        b.classList.add('nudge');
      }
    };
    window.addEventListener('click', guard, true);
    return () => {
      window.removeEventListener('click', guard, true);
    };
  }, [allow]);
  // A selector can match several elements (a few rows of Horde calls): each gets a ring, and the bubble sits by them all.
  const rings = step.sel ? rectsOf(step.sel) : [];
  const r = rings.length
    ? new DOMRect(
        Math.min(...rings.map((x) => x.left)),
        Math.min(...rings.map((x) => x.top)),
        Math.max(...rings.map((x) => x.right)) - Math.min(...rings.map((x) => x.left)),
        Math.max(...rings.map((x) => x.bottom)) - Math.min(...rings.map((x) => x.top)),
      )
    : null;
  const vh = window.innerHeight;
  // The bubble goes beside the target, on the side with room for it (its height from the last frame); a target too tall for
  // either side (the builder sheet) gets the bubble over its top edge.
  const h = (bubble.current?.offsetHeight ?? 180) + 20;
  const roomAbove = r ? r.top : 0;
  const roomBelow = r ? vh - r.bottom : 0;
  const side: 'above' | 'below' | 'over' | 'none' =
    !r || step.low ? 'none' : roomAbove >= h && (roomAbove >= roomBelow || roomBelow < h) ? 'above' : roomBelow >= h ? 'below' : 'over';
  const pos =
    side === 'above'
      ? { bottom: vh - r!.top + 12 }
      : side === 'below'
        ? { top: r!.bottom + 12 }
        : side === 'over'
          ? { top: Math.max(8, Math.min(r!.top + 12, vh - h)) }
          : { bottom: 16 };
  return (
    <>
      {rings.length > 1 && <div className="coach-dim" aria-hidden />}
      {rings.map((x, i) => (
        <div
          key={i}
          className={`coach-ring ${rings.length > 1 ? 'multi' : ''}`}
          aria-hidden
          style={{ left: x.left - 4, top: x.top - 4, width: x.width + 8, height: x.height + 8 }}
        />
      ))}
      <div ref={bubble} className={`coach-bubble ${side}`} style={pos} role="dialog" aria-label="Coach’s tip">
        <div className="coach-head">
          <span className="eyebrow">📋 Coach{step.title ? ` · ${step.title}` : ''}</span>
          <button className="linkish small" onClick={props.onSkip}>
            Skip tips
          </button>
        </div>
        <p className="small">
          <Rich>{step.text}</Rich>
        </p>
        {step.ok && (
          <button className="btn primary small coach-ok" onClick={props.onOk}>
            {step.ok}
          </button>
        )}
      </div>
    </>
  );
}

export interface HelpRegion {
  sel: string;
  label: string;
  text: string;
  /** Part of the fixed or sticky frame (the scoreboard, the play bar): never clipped by it. */
  frame?: boolean;
  /** The Guide's rule for this area (a row of its Rules tab): the card links to it. */
  guide?: string;
}

/** The ? overlay: a labelled box around each area of the screen; tap a label to read what it is. */
export function HelpLayer(props: {
  regions: HelpRegion[];
  onClose: () => void;
  /** Open the Guide, at one rule when given. */
  onGuide: (focus?: string) => void;
  /** Other help the overlay leads to (the scouting report, the last possession). */
  links?: { label: string; run: () => void }[];
  footer?: ReactNode;
}) {
  useFrame();
  const [open, setOpen] = useState<string | null>(null);
  const vh = window.innerHeight;
  // Areas that scroll are clipped to the space between the sticky header and the play bar.
  const clipTop = rectOf('.board-heroes')?.bottom ?? 0;
  const clipBottom = rectOf('.sheet')?.top ?? rectOf('.planfab')?.top ?? vh;
  const boxes = props.regions.flatMap((reg) => {
    const r = rectOf(reg.sel);
    if (!r) return [];
    const top = reg.frame ? r.top : Math.max(r.top, clipTop);
    const bottom = reg.frame ? r.bottom : Math.min(r.bottom, clipBottom);
    if (bottom - top < 28) return [];
    return [{ reg, left: r.left, top, width: r.width, height: bottom - top }];
  });
  const shown = props.regions.find((x) => x.label === open);
  return (
    <div className="help-layer" role="dialog" aria-label="What’s on the screen">
      {/* The dim lets taps and scrolling through, so the page still scrolls under the labels. */}
      <div className="help-dim" />
      {boxes.map(({ reg, left, top, width, height }) => (
        <div key={reg.label} className={`help-box ${open === reg.label ? 'on' : ''}`} style={{ left, top, width, height }}>
          <button className="help-tag" onClick={() => setOpen(open === reg.label ? null : reg.label)}>
            {reg.label}
          </button>
        </div>
      ))}
      <div className="help-card">
        {shown ? (
          <>
            <div className="coach-head">
              <strong>{shown.label}</strong>
              <button className="linkish small" onClick={() => setOpen(null)}>
                Back
              </button>
            </div>
            <p className="small">
              <Rich>{shown.text}</Rich>
            </p>
            {shown.guide && (
              <button className="linkish small" onClick={() => props.onGuide(shown.guide)}>
                The rule: {shown.guide} ▸
              </button>
            )}
          </>
        ) : (
          <>
            <p className="small">
              <strong>What’s on the screen.</strong> Tap a label to see what it is, and its rule. Scroll to see the rest.
            </p>
            {!!props.links?.length && (
              <div className="row help-links" style={{ gap: 8 }}>
                {props.links.map((l) => (
                  <button key={l.label} className="btn small quiet" onClick={l.run}>
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div className="row" style={{ gap: 8, justifyContent: 'space-between' }}>
          <button className="btn small" onClick={() => props.onGuide()}>
            How it works
          </button>
          <button className="btn primary small" onClick={props.onClose}>
            Done
          </button>
        </div>
        {props.footer}
      </div>
    </div>
  );
}

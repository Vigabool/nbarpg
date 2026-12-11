import { CLASS_INFO, MOVE, type Cls, type Move, type Play } from '../content';
import { armorOf, hasQuick, type Enemy, type Game } from '../engine';
import { encounterUI } from '../encounters/ui';

// Small pieces several screens use.

export const isSpecial = (m: Move) => m.kind === 'signature' || m.kind === 'legendary';

/** A chip saying which big night unlocked this move. */
export function SpecialChip(props: { m: Move }) {
  if (!isSpecial(props.m)) return null;
  const td = props.m.kind === 'legendary';
  return <span className={`chip special ${td ? 'td' : ''}`}>{td ? '★★ Triple-double special' : '★ Double-double special'}</span>;
}

export const chainText = (p: Play) => p.steps.map((s) => `${CLASS_INFO[s.cls].icon} ${MOVE[s.move].name}`).join(' → ');

/** A player's last name, skipping suffixes ("Michael Porter Jr." is "Porter"). */
export const lastName = (n: string) => {
  const parts = n.split(' ');
  while (parts.length > 1 && /^(Jr\.?|Sr\.?|II|III|IV|V)$/.test(parts[parts.length - 1])) parts.pop();
  return parts[parts.length - 1];
};

export function statusChips(g: Game, e: Enemy) {
  const out: { t: string; c: string }[] = [];
  // The defenses in the way, then the statuses heroes have put on it.
  if (e.taunts && !e.disabled) out.push({ t: '🛡 Taunt', c: 'cont' });
  const armor = armorOf(g, e);
  if (armor > 0) out.push({ t: `Armor ${armor}`, c: 'cont' });
  if (hasQuick(e)) out.push({ t: '💨 Dodge', c: 'cont' });
  out.push(...(encounterUI(g.encounter)?.chips?.(g, e) ?? []));
  if (e.taunted) out.push({ t: 'Taunted', c: 'ball' });
  if (e.disabled) out.push({ t: 'Disabled', c: 'ball' });
  if (e.exposed > 1) out.push({ t: 'Marked', c: 'ball' });
  else if (e.exposed > 0) out.push({ t: 'Exposed', c: 'ball' });
  if (e.slowed) out.push({ t: 'Slowed', c: 'ball' });
  return out;
}

/** A roster-style tag for each class, shown beside its symbol on the hero strip and the Plan screen's hero chips. */
export const TAG: Record<Cls, string> = { warrior: 'WAR', cleric: 'CLR', rogue: 'ROG', wizard: 'WIZ', ranger: 'RNG' };

/** The line that says this is a fan game, for the title screen and the Guide. */
export function Disclaimer() {
  return (
    <p className="disclaimer">
      Box Score Heroes is an unofficial fan game. Not affiliated with or endorsed by the NBA, any team or any player. Stats are from public box scores.
    </p>
  );
}

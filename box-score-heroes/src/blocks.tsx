/** Small screen blocks the App and the encounters' screens share. */
import { destroyBonus, enemiesLeft, type Game } from './engine';
import { Rich } from './terms';

/** The horde nearly destroyed: how many are left, and the bonus for finishing it this possession. */
export function DestroyLine(props: { game: Game }) {
  const g = props.game;
  const left = enemiesLeft(g);
  if (g.phase !== 'party' || left < 1 || left > 2) return null;
  return (
    <span className="destroy">
      <Rich>{`💥 Destroy the horde: ${left} ${left === 1 ? 'enemy' : 'enemies'} left, +${destroyBonus(g, g.possession + 1)} this possession`}</Rich>
    </span>
  );
}

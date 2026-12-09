import type { Cls } from '../../content';

/** The items on the tavern floor. Each is one of the game's own keywords. */
export type ItemId = 'chair' | 'mug' | 'poker' | 'lid' | 'bottle' | 'rug';

/** The Tavern Brawl's own fields on an enemy. (It has none: the Ballad is Lute's countdown, `fuse`.) */
export type BrawlEnemy = object;

/**
 * The Tavern Brawl. floor: the items lying around (oldest first). pick: the item your finisher grabs this possession
 * ('none': none; unset: the default, see `itemFor`). eyed: the item Brick has his eye on. met: the kinds already
 * dropped. armed: Brick's grab this enemy turn. ballad: the Ballad plays this enemy turn. bottle: the finisher grabbed
 * the Bottle (its target is Disabled after the shot). lastFinisher: who finished your last play (Haymaker and Throw Out
 * go after them). out: heroes thrown out, by the possession (0-based) they miss. The rest are for the final screen and
 * the simulator.
 */
export interface BrawlState {
  floor: ItemId[];
  pick?: ItemId | 'none';
  eyed?: ItemId;
  /** The rival who eyes it: whoever swings in the horde's called play (Brick first). */
  eyer?: string;
  /** The rival who grabbed an item this enemy turn (his swing gets `armed`). */
  armedBy?: string;
  met: ItemId[];
  rot: number;
  armed: number;
  ballad: boolean;
  bottle?: boolean;
  lastFinisher?: Cls;
  /** The item your finisher used this possession, and what it did (for the summary and the plan bar). */
  grab?: { item: ItemId; cls: Cls; what: string };
  out: Partial<Record<Cls, number>>;
  grogDownAt?: number;
  used: Partial<Record<ItemId, number>>;
  brickGot: number;
  damagesPts: number;
  balladPts: number;
  throwPts: number;
  throws: number;
  thrown: number;
  broken: number;
}

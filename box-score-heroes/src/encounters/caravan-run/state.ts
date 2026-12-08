/** The Caravan Run's own fields on an enemy. (It has none yet: the Torch is the Firebrand's countdown, `fuse`.) */
export type CaravanEnemy = object;

/**
 * The Caravan Run's wagon. miles: how far it has rolled (the city is at `city`). inCity: it made it (then the raiders
 * can't stall it). The rest are for the simulator and the final screen: the possession (0-based) it reached the city,
 * the possession the Ogre fell, torches thrown, and the points the stall, the Ford and the torches scored.
 */
export interface WagonState {
  miles: number;
  city: number;
  inCity: boolean;
  cityAt?: number;
  ogreDownAt?: number;
  rolls: number;
  torches: number;
  stallPts: number;
  fordPts: number;
  torchPts: number;
}

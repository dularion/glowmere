import { Object3D } from 'three';

/**
 * three.js works out the place of every object anew in every frame, whether it moved or not. This game has more
 * than twenty thousand objects (every land that was ever entered, every creature with its bones), and nearly all
 * of them stand still: working out their places took a third of each frame's time, on a tablet more than a frame
 * may take in all.
 *
 * Here an object's place is only worked out again when its position, its turn or its size has changed since the
 * last time, or when it was put under another parent. For everything else the answer is the one from before. What
 * moves, moves exactly as it did; nothing has to say that it stands still.
 *
 * Imported once, first, by the game (src/main.ts). It changes how three.js behaves for the whole page.
 */
type Kept = Object3D & { still?: Float64Array };

const compose = Object3D.prototype.updateMatrix;
Object3D.prototype.updateMatrix = function (this: Kept): void {
  const { position: p, quaternion: q, scale: s } = this;
  let was = this.still;
  if (was) {
    if (was[0] === p.x && was[1] === p.y && was[2] === p.z && was[3] === q.x && was[4] === q.y && was[5] === q.z && was[6] === q.w && was[7] === s.x && was[8] === s.y && was[9] === s.z) return;
  } else was = this.still = new Float64Array(10);
  was[0] = p.x;
  was[1] = p.y;
  was[2] = p.z;
  was[3] = q.x;
  was[4] = q.y;
  was[5] = q.z;
  was[6] = q.w;
  was[7] = s.x;
  was[8] = s.y;
  was[9] = s.z;
  compose.call(this);
};

/**
 * Shows a thing or puts it away. What is put away is not only not drawn: three.js does not walk through it at all,
 * neither to draw nor to work out places, until it is shown again. For what there is a great deal of and what is
 * mostly out of sight: the creatures of the whole world with their bones, the people of other lands.
 */
export function shown(thing: Object3D, on: boolean): void {
  if (thing.visible === on && thing.matrixWorldAutoUpdate === on) return;
  thing.visible = on;
  thing.matrixWorldAutoUpdate = on;
  // Whatever moved in it while it was away is put in its place before it is drawn again.
  if (on) thing.matrixWorldNeedsUpdate = true;
}

// Under another parent an object stands somewhere else in the world although nothing about itself has changed.
const add = Object3D.prototype.add;
Object3D.prototype.add = function (this: Object3D, ...objects: Object3D[]): Object3D {
  add.apply(this, objects);
  for (const object of objects) if (object) object.matrixWorldNeedsUpdate = true;
  return this;
};

// Asked for one object's place alone (`getWorldPosition`, `localToWorld`, `updateWorldMatrix(true, false)`),
// three.js works out the places of that object's parents on the way and takes away their mark that the place has
// to be passed on (`matrixWorldNeedsUpdate`), without telling their other children. Unchanged three.js sets every
// mark anew in every frame, so nothing is lost there. Here a parent that has not moved since is never marked
// again, and its other children kept the place they had: a figure's hair asks where the head is in every frame,
// and the body, which hangs on the chest beside the head, stayed where the figure had stood or hung in the air
// above it (Antonia, 2026-12-29: "why do i have no upper body anymore?"). So the mark is put back wherever a
// place was worked out anew and the children were not told.
const place = Object3D.prototype.updateWorldMatrix;
Object3D.prototype.updateWorldMatrix = function (this: Object3D, updateParents?: boolean, updateChildren?: boolean, force = false): boolean {
  const moved = place.call(this, updateParents, updateChildren, force);
  if (moved && !updateChildren) this.matrixWorldNeedsUpdate = true;
  return moved;
};

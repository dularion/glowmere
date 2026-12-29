import * as THREE from 'three';
import type { Beast } from './beasts.ts';
import { Gait, type Beat } from './gait.ts';

export interface SpiderLook {
  size: number;
  /** The queen: purple, with a back that glows. */
  royal?: boolean;
}

/** How many spiders there are so far: none of a nest steps in time with another. */
let spiders = 0;

/** A leg from its joint on the body up to the knee, and from the knee down to the foot, in the spider's own measure. */
const THIGH = 0.68;
const SHANK = 1.08;
/** How far a foot travels over the ground in one step at a walk, measured as a leg that swings: see `Gait`. */
const STEP = 0.9;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * A cave spider that walks as a spider does. Its legs are what one sees of it: eight thick legs that rise to a high
 * knee and come down far from the body. Each foot is set on the ground and stays there while the body passes over
 * it, then is lifted and set down ahead; the knee goes wherever thigh and shank must meet. The legs step in two
 * sets of four, each leg with the second leg along on the other side, so four feet always stand. The body rides
 * between its knees, sways and dips with the steps and pulses as it breathes; it rears with its forelegs high and
 * its fangs open to strike, and drops flat with its legs spread when it is struck.
 */
export function spider(look: SpiderLook): Beast {
  const nth = spiders++;
  const royal = !!look.royal;
  const hide = new THREE.MeshStandardMaterial({ color: royal ? '#2a1838' : '#2b2a24', roughness: 0.9, flatShading: true });
  const joint = new THREE.MeshStandardMaterial({ color: royal ? '#4a2c5e' : '#4a4436', roughness: 0.9, flatShading: true });
  const glare = new THREE.MeshStandardMaterial({ color: '#201808', emissive: royal ? '#ff5a8a' : '#ffe27a', emissiveIntensity: 2.4 });
  const sheen = royal ? new THREE.MeshStandardMaterial({ color: '#3a1c4a', emissive: '#a03cff', emissiveIntensity: 0.6, flatShading: true }) : hide;
  // The body: a head with a row of eyes and two fangs, and a great back behind it. It all rides on `trunk`.
  const trunk = new THREE.Group();
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), hide);
  head.position.set(0, 0.5, 0.3);
  const back = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), sheen);
  back.position.set(0, 0.56, -0.38);
  trunk.add(head, back);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), glare);
      eye.position.set(side * (0.07 + i * 0.08), 0.56 + i * 0.05, 0.54 - i * 0.04);
      trunk.add(eye);
    }
  }
  const fangs = [-1, 1].map((side) => {
    // A fang hangs from the front of the head and swings out to bite.
    const fang = new THREE.Group();
    fang.position.set(side * 0.09, 0.4, 0.52);
    fang.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.14, 5).translate(0, -0.07, 0), joint), new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5).rotateX(Math.PI).translate(0, -0.2, 0), new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.5 })));
    trunk.add(fang);
    return { fang, side };
  });
  const feelers = [-1, 1].map((side) => {
    // A short feeler to each side of the fangs, never still.
    const feeler = new THREE.Group();
    feeler.position.set(side * 0.17, 0.46, 0.5);
    feeler.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.3, 5).translate(0, -0.15, 0).rotateX(-1.1), hide));
    trunk.add(feeler);
    return { feeler, side };
  });

  // Legs: where each joins the body, where its foot rests, and when in a step it comes down.
  const piece = (thick: number, thin: number): THREE.Mesh => new THREE.Mesh(new THREE.CylinderGeometry(thin, thick, 1, 5).translate(0, 0.5, 0), hide);
  const legs = [-1, 1].flatMap((side) => [0.4, 1.0, 1.65, 2.3].map((spread, at) => {
    const turn = side * spread;
    const reach = 1.5 + (at === 0 || at === 3 ? 0.15 : 0);
    // Two sets of four: a leg steps with the second leg along on the other side. Within a set the hind ones come down a little later.
    const set = (at % 2 === 0) === (side > 0) ? 0 : 0.5;
    const beat: Beat = { walk: set + at * 0.05, trot: set + at * 0.03 };
    const knee = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), joint);
    return { side, at, beat, hip: new THREE.Vector3(Math.sin(turn) * 0.26, 0.5, Math.cos(turn) * 0.26 - 0.05), rest: new THREE.Vector3(Math.sin(turn) * reach, 0.02, Math.cos(turn) * reach - 0.05), thigh: piece(0.12, 0.095), shank: piece(0.095, 0.05), knee };
  }));
  const group = new THREE.Group();
  group.add(trunk, ...legs.flatMap((leg) => [leg.thigh, leg.shank, leg.knee]));
  group.scale.setScalar(look.size);
  const wrapper = new THREE.Group();
  wrapper.add(group);

  // Its feet go by how fast it is going: more steps the faster it runs, and longer ones (src/gait.ts).
  const gait = new Gait(STEP * look.size, 4, [0.3, 0.38]);
  const [hip, foot, bend, along, rise] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** Lays a piece of leg from one point to another. */
  const lay = (part: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3): void => {
    along.copy(to).sub(from);
    const long = along.length();
    part.position.copy(from);
    part.quaternion.setFromUnitVectors(UP, along.divideScalar(long || 1));
    part.scale.y = long;
  };
  return {
    group: wrapper,
    // It walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const t = time + nth * 1.9;
      const strike = Math.sin(attack * Math.PI);
      // The body rides between its knees: it dips and sways with the steps, breathes, rears to strike and drops when struck.
      trunk.position.set(Math.sin(gait.strides * Math.PI * 2) * 0.035 * going, Math.sin(t * 1.6) * 0.012 * (1 - going) - (0.015 + run * 0.02) * going * (0.5 + 0.5 * gait.pulse) + strike * 0.16 - hurt * 0.17, strike * 0.28 - hurt * 0.1);
      trunk.rotation.set(-strike * 0.5 + hurt * 0.08, Math.sin(gait.strides * Math.PI * 2) * 0.05 * going, Math.sin(gait.strides * Math.PI * 2 + 1.2) * 0.03 * going);
      const breath = 1 + Math.sin(t * 1.6) * 0.035;
      back.scale.set(breath, 0.85 * breath, 1.25);
      if (royal) sheen.emissiveIntensity = 0.6 + Math.sin(t * 2.2) * 0.25 + strike * 0.9;
      for (const { fang, side } of fangs) fang.rotation.set(-strike * 0.9 - Math.max(Math.sin(t * 2.7), 0) * 0.08, 0, side * (strike * 0.5 + 0.08));
      for (const { feeler, side } of feelers) feeler.rotation.set(Math.sin(t * 3.3 + side) * 0.25 - strike * 0.6, side * Math.sin(t * 2.1) * 0.15, 0);
      trunk.updateMatrix();
      const step = Math.sin(gait.swing) * STEP;
      for (const leg of legs) {
        // The foot: where it rests, carried back under the body while it stands and swung forward while it is lifted.
        const stride = gait.limb(leg.beat, 0);
        foot.copy(leg.rest);
        foot.z += stride.reach * step;
        foot.y += stride.lift * 0.26;
        // Now and then, standing, it lifts a foreleg and feels the air with it.
        const feel = leg.at === 0 ? Math.max(Math.sin(t * 0.47 + leg.side * 1.3) - 0.93, 0) / 0.07 * (1 - going) * (1 - strike) : 0;
        foot.y += feel * 0.35;
        foot.z += feel * 0.15;
        // Rearing, the two front pairs are thrown up and forward; struck, all legs slide out from under it.
        const raised = strike * (leg.at === 0 ? 1 : leg.at === 1 ? 0.45 : 0);
        foot.y += raised * 1.0;
        foot.z += raised * 0.35;
        foot.x *= 1 - raised * 0.35 + hurt * 0.1;
        foot.z *= 1 + hurt * 0.08;
        // The knee: where a thigh from the body and a shank from the foot meet, bent upwards.
        hip.copy(leg.hip).applyMatrix4(trunk.matrix);
        along.copy(foot).sub(hip);
        const far = Math.min(Math.max(along.length(), SHANK - THIGH + 0.02), THIGH + SHANK - 0.02);
        along.normalize();
        foot.copy(hip).addScaledVector(along, far);
        const part = (THIGH * THIGH - SHANK * SHANK + far * far) / (2 * far);
        rise.copy(UP).addScaledVector(along, -UP.dot(along)).normalize();
        bend.copy(hip).addScaledVector(along, part).addScaledVector(rise, Math.sqrt(Math.max(THIGH * THIGH - part * part, 0)));
        leg.knee.position.copy(bend);
        lay(leg.thigh, hip, bend);
        lay(leg.shank, bend, foot);
      }
    },
  };
}

import * as THREE from 'three';
import type { Beast } from './beasts.ts';

export interface SludgeLook {
  slime: string;
  size?: number;
}

/** How many sludges there are so far: none quivers in time with another. */
let sludges = 0;

/**
 * A cellar sludge: a slumped mound of wet slime that one can half see through. Its skin never keeps still, bubbles
 * rise in it and burst, the bones of what it has swallowed turn slowly inside it, and a dark mouth rides on its
 * front. It has no eyes. It lies in a puddle of itself. It crawls like a worm, reaching out in front and pulling its
 * hind end after, slower or faster with its speed; it rears up into a wave and falls on its prey to strike, and
 * splashes flat when it is struck.
 */
export function sludge(look: SludgeLook): Beast {
  const nth = sludges++;
  const slime = new THREE.Color(look.slime);
  const [around, up] = [16, 9];
  const shape = new THREE.SphereGeometry(1, around, up);
  const spots = shape.attributes.position as THREE.BufferAttribute;
  const rest = Float32Array.from(spots.array as Float32Array);
  // Wet and see-through, with a little light of its own so it shows in a dark cellar.
  const skin = new THREE.MeshStandardMaterial({ color: slime, roughness: 0.22, transparent: true, opacity: 0.8, flatShading: true, emissive: slime, emissiveIntensity: 0.18 });
  const body = new THREE.Mesh(shape, skin);
  // The body's bounds change with every quiver: it is always drawn.
  body.frustumCulled = false;
  // What it lies in: a puddle that spreads and draws in again.
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: slime.clone().multiplyScalar(0.55), roughness: 0.15, transparent: true, opacity: 0.6 }));
  puddle.position.y = 0.012;
  // What it has swallowed: a skull and two long bones.
  const pale = new THREE.MeshStandardMaterial({ color: '#d8d2b8', roughness: 0.9, flatShading: true });
  const skull = new THREE.Group();
  skull.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0).scale(1, 1.05, 1.15), pale), new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.12).translate(0, -0.12, 0.05), pale));
  for (const side of [-1, 1]) skull.add(new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 4).translate(side * 0.05, 0.01, 0.13), new THREE.MeshBasicMaterial({ color: '#141a10' })));
  const bone = (): THREE.Group => {
    const made = new THREE.Group();
    made.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 5), pale));
    for (const end of [-1, 1]) made.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 0).translate(0, end * 0.18, 0), pale));
    return made;
  };
  const swallowed = [skull, bone(), bone()];
  // Bubbles that rise through it.
  const bubbles = Array.from({ length: 6 }, () => new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: slime.clone().lerp(new THREE.Color('#ffffff'), 0.45), roughness: 0.1, transparent: true, opacity: 0.55, flatShading: true })));
  // A mouth that rides on its skin.
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 5).scale(1.3, 0.35, 0.5), new THREE.MeshBasicMaterial({ color: '#0c1408' }));
  const group = new THREE.Group();
  group.add(puddle, ...swallowed, ...bubbles, body, mouth);
  group.scale.setScalar(look.size ?? 1.3);
  const wrapper = new THREE.Group();
  wrapper.add(group);

  // The moment's shape, kept so that the mouth and what is inside can ask where the skin is.
  let now = 0, reach = 0, rear = 0, splash = 0, crawl = 0;
  /** Where a spot of the resting ball lies on the living body. */
  const place = (x: number, y: number, z: number, into: THREE.Vector3): THREE.Vector3 => {
    // From the ball to a slumped mound: flat underneath, widest at the foot.
    const tall = (y + 1) / 2;
    const quiver = 1 + 0.07 * Math.sin(now * 2.6 + x * 4 + z * 3) + 0.05 * Math.sin(now * 3.7 + y * 6 + x * 2);
    const wide = (0.62 + 0.42 * (1 - tall) ** 2) * quiver * (1 + splash * 0.3 - rear * 0.18);
    // The crawl: a swell that runs from its hind end to its front, and a reach forward that follows it.
    const swell = Math.sin(crawl - z * 2.4) * 0.11 * reach;
    const high = 0.86 * (1 - splash * 0.4 + rear * 0.75) * (1 + swell) * (0.94 + 0.06 * Math.sin(now * 2.1 + x * 3));
    // Rearing, its upper part leans out over its prey.
    return into.set(x * wide, Math.max(y + 1, 0) * 0.5 * high * (tall > 0.12 ? 1 : tall / 0.12), z * wide * (1 + 0.16 * Math.sin(crawl) * reach) + tall * tall * rear * 0.75 + Math.cos(crawl) * 0.06 * reach * tall);
  };
  const spot = new THREE.Vector3();
  let pace = 0;
  let last = 0;
  return {
    group: wrapper,
    // It crawls by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      pace += ((moving ? speed ?? 1.1 : 0) - pace) * Math.min(step * 5, 1);
      now = time + nth * 2.3;
      reach = Math.min(pace / 1.2, 1);
      // It takes more crawls in a second the faster it goes.
      crawl += step * (1.5 + pace * 2.2) * (reach > 0.02 ? 1 : 0);
      rear = Math.sin(attack * Math.PI);
      splash = hurt;
      for (let i = 0; i < spots.count; i++) {
        place(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], spot);
        spots.setXYZ(i, spot.x, spot.y, spot.z);
      }
      spots.needsUpdate = true;
      puddle.scale.set(1.12 + 0.06 * Math.sin(now * 1.3) + splash * 0.45, 1, 1.12 + 0.06 * Math.cos(now * 1.1) + splash * 0.45 + reach * 0.12);
      puddle.position.z = -0.18 * reach;
      // The mouth gapes as it falls on its prey.
      place(0, 0.02, 0.98, mouth.position);
      mouth.position.z += 0.02;
      mouth.scale.set(1 + rear * 0.3, 0.5 + rear * 4 + Math.max(Math.sin(now * 1.7), 0) * 0.6, 1);
      // What it swallowed drifts and turns inside it.
      swallowed.forEach((thing, at) => {
        const round = now * 0.25 + at * 2.1;
        place(Math.cos(round) * 0.3, -0.25 + at * 0.12 + Math.sin(now * 0.6 + at) * 0.08, Math.sin(round) * 0.3 - 0.1, thing.position);
        thing.rotation.set(now * 0.21 + at, now * 0.17 + at * 2, Math.PI / 2.4 + now * 0.13 * (at % 2 ? 1 : -1));
      });
      // Each bubble grows as it rises, and is gone at the top.
      bubbles.forEach((bubble, at) => {
        const life = (now * (0.22 + at * 0.035) + at * 0.37) % 1;
        const round = at * 2.4 + nth;
        place(Math.cos(round) * 0.42, -0.85 + life * 1.5, Math.sin(round) * 0.42, bubble.position);
        bubble.scale.setScalar((0.03 + life * 0.05) * (life > 0.93 ? (1 - life) / 0.07 : 1));
      });
    },
  };
}

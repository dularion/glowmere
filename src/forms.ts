import * as THREE from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import { bear } from './bear.ts';
import { wolf } from './wolf.ts';
import { tree } from './treekinds.ts';
import { sparkle, twinkle } from './sparks.ts';
import type { Beast } from './beasts.ts';

/**
 * The shapes a druid takes (src/druid.ts): its own, a bear, a wolf, for a few seconds an old tree that stands
 * guard, and at its greatest a spirit bear the height of a house. The bear and the wolf are the game's own
 * creatures' shapes in the druid's colours: their fur is the colour of the druid's hair, and their eyes shine
 * green, which no wild animal's do. On the wire a form is its place in `FORMS`.
 */
export const FORMS = ['natural', 'bear', 'wolf', 'ancient', 'primal'] as const;
export type Form = (typeof FORMS)[number];
export type Beastly = Exclude<Form, 'natural'>;

/** A shape in place of a figure: it is moved and turned with the figure and only acts out what the figure does. */
export interface Shape {
  group: THREE.Group;
  /** A blow struck. */
  strike(): void;
  /** A blow taken. */
  flinch(): void;
  /** `speed` in metres a second over the ground, for the legs. */
  update(dt: number, moving: boolean, speed: number): void;
  /** The shape is taken anew: it grows out of the motes of the change again. */
  appear(): void;
  dispose(): void;
}

/** How long a blow takes: as long as a creature's lunge. */
const BLOW = 0.6;
/** How long a shape takes to come out of the motes of the change. */
const GROWN = 0.28;
const EYES = '#9dffb8';
const SPIRIT = '#7df0c4';

/** The fur of a druid's animal shapes: the colour of their hair, a little towards an animal's brown, and its pale parts. */
function furOf(look: Look): { coat: string; pale: string } {
  const coat = new THREE.Color(choices.hair[look.hair]).lerp(new THREE.Color('#5a4a3c'), 0.3);
  return { coat: `#${coat.getHexString()}`, pale: `#${coat.clone().lerp(new THREE.Color('#efe6d4'), 0.55).getHexString()}` };
}

/** Gives back what a shape held on the graphics card. A tree's materials are every tree's, and stay. */
function scrap(group: THREE.Object3D): void {
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh || part instanceof THREE.Points)) return;
    part.geometry.dispose();
    if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
    if (!part.userData.shared) for (const used of [part.material].flat()) used.dispose();
  });
}

/** A creature's shape acted out for a figure: it walks when the figure walks and strikes when the figure strikes. */
function animal(beast: Beast, more?: (time: number) => void): Shape {
  let time = Math.random() * 10;
  let blow = 0;
  let hurt = 0;
  let grown = 0;
  return {
    group: beast.group,
    strike: () => void (blow = BLOW),
    flinch: () => void (hurt = 1),
    update(dt, moving, speed) {
      time += dt;
      blow = Math.max(blow - dt, 0);
      hurt = Math.max(hurt - dt * 2.2, 0);
      grown = Math.min(grown + dt / GROWN, 1);
      beast.group.scale.setScalar(0.55 + 0.45 * grown);
      beast.pose(time, { moving, attack: blow > 0 ? 1 - blow / BLOW : 0, hurt, near: true, speed });
      more?.(time);
    },
    appear: () => void (grown = 0),
    dispose: () => scrap(beast.group),
  };
}

/**
 * The old tree that stands guard: an oak of the game's own woods, a good deal larger than life, with a face in
 * its bark (two green lights under heavy brows, a knot for a mouth) and roots that grip the ground. It cannot
 * walk: it sways, and shudders when it is struck.
 */
function ancient(): Shape {
  const group = new THREE.Group();
  const oak = tree('oak', 5);
  oak.traverse((part) => void (part.userData.shared = true));
  oak.scale.setScalar(1.2);
  const bark = new THREE.MeshStandardMaterial({ color: '#4c3a2c', roughness: 1, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: '#1c140e', roughness: 1 });
  const light = new THREE.MeshStandardMaterial({ color: '#0c1a10', emissive: EYES, emissiveIntensity: 2.4 });
  const face = new THREE.Group();
  for (const side of [-1, 1]) {
    // Each eye is a light deep in a dark hollow of the bark, under a heavy brow.
    const hollow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), dark);
    hollow.position.set(side * 0.2, 2.3, 0.34);
    hollow.scale.set(1.15, 0.8, 0.7);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), light);
    eye.position.set(side * 0.2, 2.29, 0.43);
    eye.scale.set(1.2, 0.75, 0.5);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.3), bark);
    brow.position.set(side * 0.22, 2.46, 0.36);
    brow.rotation.set(0.3, 0, side * 0.2);
    face.add(hollow, eye, brow);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), dark);
  mouth.position.set(0, 1.78, 0.36);
  mouth.scale.set(1.2, 0.42, 0.6);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 5), bark);
  nose.position.set(0, 2.1, 0.46);
  nose.rotation.x = 0.42;
  face.add(mouth, nose);
  // Roots that run out from the foot and into the ground.
  const roots = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const turn = (i / 7) * Math.PI * 2 + 0.3;
    const long = 1.5 + (i % 3) * 0.35;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.2, long, 5), bark);
    root.position.set(Math.sin(turn) * (0.35 + long * 0.42), 0.14, Math.cos(turn) * (0.35 + long * 0.42));
    root.rotation.set(Math.PI / 2 + 0.16, 0, 0);
    root.rotation.order = 'YXZ';
    root.rotation.y = turn;
    roots.add(root);
  }
  group.add(oak, face, roots);
  let time = 0;
  let hurt = 0;
  let grown = 0;
  return {
    group,
    strike() {},
    flinch: () => void (hurt = 1),
    update(dt) {
      time += dt;
      hurt = Math.max(hurt - dt * 2.5, 0);
      grown = Math.min(grown + dt / (GROWN * 1.6), 1);
      // It grows out of the ground where the druid stood.
      group.scale.set(0.5 + 0.5 * grown, 0.25 + 0.75 * grown, 0.5 + 0.5 * grown);
      oak.rotation.set(Math.sin(time * 0.7) * 0.012 + Math.sin(time * 31) * 0.012 * hurt, 0, Math.sin(time * 0.9 + 1) * 0.016 + Math.sin(time * 27) * 0.012 * hurt);
      light.emissiveIntensity = 2 + Math.sin(time * 2.2) * 0.5 + hurt * 2;
    },
    appear: () => void (grown = 0),
    dispose: () => scrap(group),
  };
}

/**
 * The spirit bear: the bear's shape more than twice its size, pale green, lit from within and half see-through,
 * with motes of light rising round it.
 */
function primal(look: Look): Shape {
  const { pale } = furOf(look);
  const beast = bear({ coat: pale, muzzle: '#f4fff8', eyes: '#ffffff', size: 2.3 });
  beast.group.traverse((part) => {
    if (!(part instanceof THREE.SkinnedMesh)) return;
    const skin = part.material as THREE.MeshStandardMaterial;
    Object.assign(skin, { transparent: true, opacity: 0.62, side: THREE.FrontSide, emissiveIntensity: 0.75 });
    skin.color.set('#c9ffe6');
    skin.emissive.set(SPIRIT);
  });
  const motes = sparkle(SPIRIT);
  motes.scale.setScalar(3.4);
  beast.group.add(motes);
  return animal(beast, (time) => twinkle(motes, time));
}

/** The shape of a form for a figure of this look. */
export function shapeOf(form: Beastly, look: Look): Shape {
  const { coat, pale } = furOf(look);
  if (form === 'bear') return animal(bear({ coat, muzzle: pale, eyes: EYES, size: 1.02 }));
  if (form === 'wolf') return animal(wolf({ coat, belly: pale, eyes: EYES, size: 0.95 }));
  return form === 'ancient' ? ancient() : primal(look);
}

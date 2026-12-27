import * as THREE from 'three';

/**
 * The creatures beyond the glade. Each is built from a few plain shapes and moves by itself: it breathes and looks
 * about while it idles, swings its legs or wings while it walks, strikes when it attacks and jerks back when hit.
 */

export interface Pose {
  /** Whether it is walking somewhere. */
  moving: boolean;
  /** How far through an attack it is, from 0 (not attacking) up to 1. */
  attack: number;
  /** How fresh the last blow it took is, from 1 (just now) down to 0. */
  hurt: number;
}

export interface Beast {
  group: THREE.Group;
  /** Moves the parts for this moment. `time` in seconds; every beast gets its own offset so a pack does not move as one. */
  pose(time: number, state: Pose): void;
}

const hide = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
const glow = (colour: string, strength = 2.4): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: '#161008', emissive: colour, emissiveIntensity: strength });

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const made = new THREE.Mesh(geometry, material);
  made.position.set(x, y, z);
  return made;
}

/** A limb that swings from its top end: the group sits at the joint, the shape hangs below it. */
function limb(length: number, thick: number, material: THREE.Material, x: number, y: number, z: number): THREE.Group {
  const joint = new THREE.Group();
  joint.position.set(x, y, z);
  joint.add(mesh(new THREE.CylinderGeometry(thick, thick * 0.75, length, 5).translate(0, -length / 2, 0), material));
  return joint;
}

interface FourLegs {
  coat: string;
  belly?: string;
  eyes: string;
  /** Length of the body, its height at the shoulder and its girth. */
  long: number;
  tall: number;
  girth: number;
  snout: number;
  ears: number;
  tail: number;
  tusks?: boolean;
  antlers?: boolean;
  size?: number;
}

/** Anything on four legs: a wolf, a boar, a rat, a stag. */
function fourLegs(look: FourLegs): Beast {
  const group = new THREE.Group();
  const coat = hide(look.coat);
  const dark = hide(look.belly ?? look.coat);
  const trunk = new THREE.Group();
  trunk.position.y = look.tall;
  trunk.add(mesh(new THREE.DodecahedronGeometry(0.5, 0).scale(look.girth, look.girth * 0.92, look.long), coat));
  const neck = new THREE.Group();
  neck.position.set(0, look.girth * 0.18, look.long * 0.42);
  neck.add(mesh(new THREE.DodecahedronGeometry(0.26, 0).scale(look.girth * 1.5, look.girth * 1.4, 1.2), coat, 0, 0.06, 0.14));
  neck.add(mesh(new THREE.ConeGeometry(0.13 * look.girth * 1.6, look.snout, 5).rotateX(Math.PI / 2), dark, 0, -0.02, 0.3 + look.snout / 2));
  for (const side of [-1, 1]) {
    neck.add(mesh(new THREE.SphereGeometry(0.035, 6, 4), glow(look.eyes), side * 0.11 * look.girth * 1.5, 0.12, 0.32));
    if (look.ears) neck.add(mesh(new THREE.ConeGeometry(0.07, look.ears, 4), coat, side * 0.13, 0.26 + look.ears / 2, 0.06));
    if (look.tusks) neck.add(mesh(new THREE.ConeGeometry(0.035, 0.22, 4), hide('#e8dfc8'), side * 0.12, 0.02, 0.36 + look.snout * 0.6));
    if (look.antlers) {
      const antler = mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.6, 4), hide('#d8c8a0'), side * 0.14, 0.52, 0.02);
      antler.rotation.z = side * -0.5;
      neck.add(antler, mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 4).rotateZ(side * 1.1), hide('#d8c8a0'), side * 0.3, 0.66, 0.02));
    }
  }
  trunk.add(neck);
  const tail = limb(look.tail, 0.05, coat, 0, look.girth * 0.2, -look.long * 0.46);
  tail.rotation.x = -1.1;
  trunk.add(tail);
  const legs = [-1, 1].flatMap((side) => [1, -1].map((end) => limb(look.tall * 0.98, 0.07 * look.girth * 1.5, dark, side * look.girth * 0.3, 0, end * look.long * 0.33)));
  for (const leg of legs) leg.position.y = look.tall;
  group.add(trunk, ...legs);
  group.scale.setScalar(look.size ?? 1);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  return {
    group: wrapper,
    pose(time, { moving, attack, hurt }) {
      const stride = moving ? Math.sin(time * 11) : 0;
      legs.forEach((leg, i) => (leg.rotation.x = stride * 0.7 * (i === 0 || i === 3 ? 1 : -1)));
      // Idle: slow breath, the head looks about, the tail sways. An attack snaps the head forward; a blow throws it back.
      const strike = Math.sin(attack * Math.PI);
      trunk.position.y = look.tall + Math.sin(time * 2.2) * 0.015 + Math.abs(stride) * 0.04;
      trunk.rotation.x = -strike * 0.25 + hurt * 0.3;
      neck.rotation.set(-strike * 0.7 + hurt * 0.5 + (moving ? 0 : Math.sin(time * 0.9) * 0.08), moving ? 0 : Math.sin(time * 0.6) * 0.35, 0);
      tail.rotation.z = Math.sin(time * (moving ? 7 : 2.5)) * 0.4;
    },
  };
}

interface TwoLegs {
  skin: string;
  cloth: string;
  eyes: string;
  /** What it holds in its right hand. */
  weapon: 'club' | 'blade' | 'none';
  hood?: boolean;
  crown?: boolean;
  /** Bare ribs instead of a filled chest: a husk. */
  bony?: boolean;
  size?: number;
}

/** Anything upright: a robber, a husk risen from the barrow, a hulking cellar brute, the Hollow King. */
function twoLegs(look: TwoLegs): Beast {
  const group = new THREE.Group();
  const skin = hide(look.skin);
  const cloth = hide(look.cloth);
  const torso = new THREE.Group();
  torso.position.y = 0.95;
  if (look.bony) for (let i = 0; i < 4; i++) torso.add(mesh(new THREE.TorusGeometry(0.2 - i * 0.012, 0.025, 4, 8).rotateX(Math.PI / 2), skin, 0, 0.08 + i * 0.13, 0));
  torso.add(mesh(new THREE.CylinderGeometry(look.bony ? 0.05 : 0.27, look.bony ? 0.05 : 0.21, 0.66, 6), look.bony ? skin : cloth, 0, 0.3, 0));
  const head = new THREE.Group();
  head.position.y = 0.76;
  head.add(mesh(new THREE.DodecahedronGeometry(0.19, 0), skin));
  for (const side of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.035, 6, 4), glow(look.eyes), side * 0.07, 0.03, 0.16));
  if (look.hood) head.add(mesh(new THREE.ConeGeometry(0.26, 0.42, 6), cloth, 0, 0.14, -0.03));
  if (look.crown) for (let i = 0; i < 5; i++) head.add(mesh(new THREE.ConeGeometry(0.04, 0.2, 4), glow('#b98cff', 1.6), Math.sin(i * 1.257) * 0.16, 0.24, Math.cos(i * 1.257) * 0.16));
  torso.add(head);
  const arms = [-1, 1].map((side) => limb(0.62, 0.06, skin, side * 0.33, 0.58, 0));
  if (look.weapon !== 'none') {
    const held = look.weapon === 'club' ? mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.8, 5), hide('#6a4a30'), 0, -0.62, 0.3) : mesh(new THREE.BoxGeometry(0.05, 0.9, 0.12), new THREE.MeshStandardMaterial({ color: '#b8c0c8', roughness: 0.35, metalness: 0.7 }), 0, -0.62, 0.36);
    held.rotation.x = Math.PI / 2;
    arms[1].add(held);
  }
  torso.add(...arms);
  const legs = [-1, 1].map((side) => limb(0.92, 0.085, look.bony ? skin : cloth, side * 0.13, 0.95, 0));
  group.add(torso, ...legs);
  group.scale.setScalar(look.size ?? 1);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  return {
    group: wrapper,
    pose(time, { moving, attack, hurt }) {
      const stride = moving ? Math.sin(time * 9) : 0;
      legs[0].rotation.x = stride * 0.75;
      legs[1].rotation.x = -stride * 0.75;
      // The weapon arm winds up over the shoulder and comes down; the other arm swings with the walk.
      const windup = attack > 0 ? (attack < 0.45 ? -2.6 * (attack / 0.45) : -2.6 + 3.5 * ((attack - 0.45) / 0.55)) : 0;
      arms[0].rotation.x = -stride * 0.6 + (moving ? 0 : Math.sin(time * 1.3) * 0.06);
      arms[1].rotation.x = attack > 0 ? windup : stride * 0.6 - 0.25;
      torso.position.y = 0.95 + Math.sin(time * 2) * 0.012 + Math.abs(stride) * 0.03;
      torso.rotation.x = hurt * -0.35 + (attack > 0.45 ? 0.3 * Math.sin(((attack - 0.45) / 0.55) * Math.PI) : 0);
      torso.rotation.y = moving ? stride * 0.12 : Math.sin(time * 0.7) * 0.12;
      head.rotation.y = moving ? 0 : Math.sin(time * 0.5 + 1) * 0.4;
    },
  };
}

/** A lump of mud or sludge that pulls itself along: it squashes and stretches. */
function blob(colour: string, eyes: string, size: number): Beast {
  const group = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.6, 8, 6, 0, 6.28, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.35, flatShading: true }));
  group.add(body);
  for (const side of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.07, 6, 4), glow(eyes), side * 0.2, 0.36, 0.42));
  group.scale.setScalar(size);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  return {
    group: wrapper,
    pose(time, { moving, attack, hurt }) {
      const pulse = Math.sin(time * (moving ? 7 : 2.4));
      const strike = Math.sin(attack * Math.PI);
      body.scale.set(1 - pulse * 0.1 - strike * 0.3 + hurt * 0.35, 1 + pulse * 0.16 + strike * 0.7 - hurt * 0.4, 1 - pulse * 0.1 + strike * 0.4 + hurt * 0.2);
    },
  };
}

/** Something that flies at head height: a crow, a bat. */
function flyer(colour: string, eyes: string, span: number): Beast {
  const group = new THREE.Group();
  const coat = hide(colour);
  const body = new THREE.Group();
  body.position.y = 1.5;
  body.add(mesh(new THREE.DodecahedronGeometry(0.2, 0).scale(1, 0.9, 1.5), coat), mesh(new THREE.ConeGeometry(0.06, 0.2, 4).rotateX(Math.PI / 2), hide('#d8b060'), 0, 0.02, 0.38));
  for (const side of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.03, 6, 4), glow(eyes), side * 0.08, 0.08, 0.24));
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    const sheet = mesh(new THREE.PlaneGeometry(span, 0.34).translate((side * span) / 2, 0, 0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 1, side: THREE.DoubleSide, flatShading: true }));
    wing.add(sheet);
    wing.position.x = side * 0.12;
    return wing;
  });
  body.add(...wings);
  group.add(body);
  return {
    group,
    pose(time, { attack, hurt }) {
      const flap = Math.sin(time * 14);
      wings[0].rotation.z = -flap * 0.8;
      wings[1].rotation.z = flap * 0.8;
      const dive = Math.sin(attack * Math.PI);
      body.position.y = 1.5 + Math.sin(time * 2.6) * 0.14 - dive * 0.7 + hurt * 0.25;
      body.rotation.x = dive * 0.7 - hurt * 0.6;
    },
  };
}

/** A will-o'-the-wisp: a cold light with shards circling it. */
function wisp(colour: string): Beast {
  const group = new THREE.Group();
  const core = mesh(new THREE.IcosahedronGeometry(0.26, 1), glow(colour, 3), 0, 1.2, 0);
  const ring = new THREE.Group();
  ring.position.y = 1.2;
  for (let i = 0; i < 5; i++) ring.add(mesh(new THREE.OctahedronGeometry(0.08, 0), glow(colour, 1.6), Math.sin(i * 1.257) * 0.5, 0, Math.cos(i * 1.257) * 0.5));
  group.add(core, ring);
  return {
    group,
    pose(time, { attack, hurt }) {
      ring.rotation.y = time * 2.4;
      ring.rotation.x = Math.sin(time * 1.1) * 0.5;
      const flare = 1 + Math.sin(attack * Math.PI) * 1.2 - hurt * 0.4;
      core.scale.setScalar(flare * (1 + Math.sin(time * 5) * 0.06));
      core.position.y = ring.position.y = 1.2 + Math.sin(time * 1.8) * 0.12;
    },
  };
}

/** A knot of living roots that drags itself over the ground on four root arms. */
function crawler(): Beast {
  const group = new THREE.Group();
  const bark = hide('#4a3a34');
  const knot = mesh(new THREE.DodecahedronGeometry(0.42, 0), bark, 0, 0.5, 0);
  knot.add(mesh(new THREE.SphereGeometry(0.1, 6, 5), glow('#b98cff', 2.6), 0, 0.08, 0.36));
  const arms = [0, 1, 2, 3].map((i) => {
    const arm = limb(0.9, 0.07, bark, Math.sin(i * 1.57 + 0.78) * 0.3, 0.5, Math.cos(i * 1.57 + 0.78) * 0.3);
    arm.rotation.order = 'YXZ';
    arm.rotation.y = i * 1.57 + 0.78;
    return arm;
  });
  group.add(knot, ...arms);
  return {
    group,
    pose(time, { moving, attack, hurt }) {
      arms.forEach((arm, i) => (arm.rotation.x = 1.15 + Math.sin(time * (moving ? 9 : 1.6) + i * 1.57) * (moving ? 0.45 : 0.1) - Math.sin(attack * Math.PI) * (i < 2 ? 1.2 : 0)));
      knot.position.y = 0.5 + Math.sin(time * 2) * 0.03 + Math.sin(attack * Math.PI) * 0.35;
      knot.rotation.x = -hurt * 0.5;
      knot.rotation.y = moving ? 0 : Math.sin(time * 0.8) * 0.3;
    },
  };
}

export interface KindOf {
  name: string;
  health: number;
  hit: [number, number];
  speed: number;
  xp: number;
  /** What it may carry when it falls. */
  spoils: string;
  /** What a skinner gets from it, if anything. */
  pelt?: string;
  /** It leaves a walker alone until it is struck. */
  tame?: boolean;
  /** It is only there while a quest hunts for it. */
  wakes?: boolean;
  /** How high its name floats, and how wide its shadow is. */
  tall: number;
  shadow: number;
  /** A strong one, meant for a party: its name shows in gold with a star. */
  elite?: boolean;
  /** Its level, where the land it lives in does not say it. */
  level?: number;
  make?: () => Beast;
}

/** Every creature beyond the glade and its cave. The older ones are listed in combat.ts with their own shapes. */
export const BEASTS: Record<string, KindOf> = {
  wolf: { name: 'Dusk Wolf', health: 150, hit: [14, 20], speed: 5.2, xp: 46, spoils: 'wolf-fang', pelt: 'light-hide', tall: 1.5, shadow: 0.8, make: () => fourLegs({ coat: '#5a6470', belly: '#3c444e', eyes: '#ffe27a', long: 1.5, tall: 0.62, girth: 0.72, snout: 0.3, ears: 0.2, tail: 0.6 }) },
  boar: { name: 'Bristle Boar', health: 190, hit: [16, 22], speed: 4.6, xp: 52, spoils: 'boar-meat', pelt: 'light-hide', tall: 1.4, shadow: 0.9, make: () => fourLegs({ coat: '#6a4a38', belly: '#4a3428', eyes: '#ff8a3c', long: 1.4, tall: 0.5, girth: 1.0, snout: 0.26, ears: 0.12, tail: 0.25, tusks: true }) },
  stag: { name: 'Willow Stag', health: 120, hit: [8, 12], speed: 5.6, xp: 30, spoils: 'venison', pelt: 'light-hide', tame: true, tall: 2.2, shadow: 0.8, make: () => fourLegs({ coat: '#a8845a', belly: '#d8c8a8', eyes: '#201810', long: 1.5, tall: 0.95, girth: 0.66, snout: 0.26, ears: 0.18, tail: 0.18, antlers: true }) },
  hare: { name: 'Meadow Hare', health: 40, hit: [2, 4], speed: 6, xp: 12, spoils: 'hare-meat', pelt: 'light-hide', tame: true, tall: 0.9, shadow: 0.35, make: () => fourLegs({ coat: '#b8a888', eyes: '#201810', long: 1.0, tall: 0.34, girth: 0.6, snout: 0.12, ears: 0.42, tail: 0.1, size: 0.55 }) },
  robber: { name: 'Road Robber', health: 170, hit: [15, 22], speed: 4.4, xp: 50, spoils: 'stolen-coin-purse', tall: 2.1, shadow: 0.6, make: () => twoLegs({ skin: '#c89a78', cloth: '#4a4238', eyes: '#201810', weapon: 'club', hood: true }) },
  mudling: { name: 'Mudling', health: 120, hit: [10, 16], speed: 3.2, xp: 36, spoils: 'river-clay', tall: 1.2, shadow: 0.7, make: () => blob('#6a5a44', '#ffe27a', 1) },
  crow: { name: 'Carrion Crow', health: 90, hit: [9, 14], speed: 5.8, xp: 30, spoils: 'crow-feather', tall: 2.1, shadow: 0.4, make: () => flyer('#22242c', '#ff5a5a', 0.7) },
  rat: { name: 'Cellar Rat', health: 210, hit: [16, 23], speed: 5.4, xp: 56, spoils: 'rat-tail', pelt: 'light-hide', tall: 1.0, shadow: 0.6, make: () => fourLegs({ coat: '#5c5048', belly: '#8a7868', eyes: '#ff5a5a', long: 1.2, tall: 0.3, girth: 0.7, snout: 0.3, ears: 0.12, tail: 0.9, size: 0.9 }) },
  sludge: { name: 'Cellar Sludge', health: 260, hit: [18, 25], speed: 3, xp: 62, spoils: 'sludge-drop', tall: 1.4, shadow: 0.9, make: () => blob('#4a6a3a', '#c8ff9a', 1.3) },
  bat: { name: 'Vault Bat', health: 150, hit: [14, 20], speed: 6.2, xp: 48, spoils: 'bat-wing', tall: 2.1, shadow: 0.4, make: () => flyer('#3a2c3c', '#ffe27a', 0.85) },
  brute: { name: 'Cellar Brute', health: 520, hit: [24, 32], speed: 3.8, xp: 120, spoils: 'brute-key', tall: 2.9, shadow: 0.9, elite: true, make: () => twoLegs({ skin: '#7a8a6a', cloth: '#3c3428', eyes: '#ff8a3c', weapon: 'club', size: 1.35 }) },
  matron: { name: 'The Cellar Matron', health: 1500, hit: [30, 40], speed: 4.2, xp: 420, spoils: 'matron-fang', pelt: 'heavy-hide', tall: 2.6, shadow: 1.8, elite: true, make: () => fourLegs({ coat: '#4a3c3c', belly: '#8a6868', eyes: '#ff3a5a', long: 1.3, tall: 0.42, girth: 0.9, snout: 0.34, ears: 0.14, tail: 1.1, size: 2.4 }) },
  husk: { name: 'Barrow Husk', health: 320, hit: [20, 28], speed: 3.6, xp: 76, spoils: 'old-bone', tall: 2.1, shadow: 0.6, make: () => twoLegs({ skin: '#cfc8b4', cloth: '#3a3046', eyes: '#b98cff', weapon: 'blade', bony: true }) },
  wisp: { name: 'Grave Wisp', health: 240, hit: [22, 30], speed: 4.8, xp: 70, spoils: 'wisp-dust', tall: 2.0, shadow: 0.4, make: () => wisp('#9fd0ff') },
  crawler: { name: 'Root Crawler', health: 300, hit: [19, 27], speed: 4.2, xp: 72, spoils: 'heartroot', tall: 1.4, shadow: 0.8, make: crawler },
  warden: { name: 'Barrow Warden', health: 760, hit: [28, 38], speed: 3.6, xp: 170, spoils: 'warden-seal', tall: 3.0, shadow: 0.9, elite: true, make: () => twoLegs({ skin: '#b8b0c8', cloth: '#2c2438', eyes: '#b98cff', weapon: 'blade', bony: true, hood: true, size: 1.4 }) },
  king: { name: 'The Hollow King', health: 2600, hit: [38, 52], speed: 3.4, xp: 800, spoils: 'hollow-crown', tall: 4.2, shadow: 1.4, elite: true, make: () => twoLegs({ skin: '#d8d0e8', cloth: '#2a1838', eyes: '#ff5ad8', weapon: 'blade', bony: true, crown: true, size: 2.0 }) },
};

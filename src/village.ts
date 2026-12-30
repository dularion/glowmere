import * as THREE from 'three';
import { createVillager } from './villagers.ts';
import { blobShadow, nameplate } from './character.ts';
import { NPCS, QUESTS, type NpcId, type QuestLog, type Ware } from './quests.ts';
import { sparkle, twinkle } from './sparks.ts';
import { sack } from './sacks.ts';
import { level, sightOf } from './graphics.ts';
import { shown } from './still.ts';
import { tr } from './lang.ts';
import { zoneAt, zoneDisc } from '../shared/protocol.ts';
import { CHESTS_BEYOND, FOLK, BESIDE, THINGS, type Shape } from './story.ts';
import { digSite } from './workshop.ts';
import { NODES, TRADES, type Node, type TradeId } from './trades.ts';
import { BEACON_SPOTS, CHESTS, CRATE_SPOTS, DARK_LAMP_SPOTS, EGG_SPOTS, GLOWCAP_SPOTS, KEEPER_SPOT, LADLE_SPOT, OBSTACLES, POND, SHARD_SPOTS, pondRim, darkLamp, groundHeight } from './world.ts';

/**
 * Whether someone has a part to play for a player: a quest to give or to take in, wares to sell, a trade to teach, an
 * inn to keep, or a place in a quest that is done beside them. Whoever has none is one of the crowd and carries
 * neither name nor trade over their head (Antonia, 2026-12-29); spoken to, they still say who they are.
 */
const hasPart = (id: NpcId): boolean =>
  !!NPCS[id].wares || !!NPCS[id].teaches || NPCS[id].role === 'Innkeeper' || QUESTS.some((quest) => quest.giver === id || quest.turnIn === id) || Object.values(BESIDE).some((work) => work.whom.includes(id));

/**
 * What someone carries over their name: the picture of the trade they teach (Antonia, 2026-12-29: "herbalist /
 * alchemist should not be traders, they should have the teaching / profession icon above them"), also when they
 * sell what a pupil needs; the bag for whoever only sells; nothing for everyone else. It does not go by the
 * player's level or by what the player has learned.
 */
const signOf = (id: NpcId): string | null => (NPCS[id].teaches ? TRADES[NPCS[id].teaches as TradeId].art : NPCS[id].wares ? 'bag' : null);

/** Something in the village the player can walk up to and use. */
/** A picture from the icons in a golden ring: the sign of a teacher (their trade's picture) or of a merchant (`bag`). One material a picture, shared by all who carry it. */
const ringSigns = new Map<string, THREE.SpriteMaterial>();
function ringSign(icon: string): THREE.SpriteMaterial {
  const made = ringSigns.get(icon);
  if (made) return made;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const picture = new Image();
  picture.onload = () => {
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.save();
    pen.beginPath();
    pen.arc(64, 64, 56, 0, Math.PI * 2);
    pen.clip();
    pen.drawImage(picture, 4, 4, 120, 120);
    // The trades' pictures are dark things on a dark ground: laid over itself once more, a picture is half as
    // bright again and can be made out from across a street. The bag is bright enough as it is.
    if (icon !== 'bag') {
      pen.globalCompositeOperation = 'lighter';
      pen.globalAlpha = 0.55;
      pen.drawImage(picture, 4, 4, 120, 120);
    }
    pen.restore();
    pen.beginPath();
    pen.arc(64, 64, 57, 0, Math.PI * 2);
    pen.lineWidth = 7;
    pen.strokeStyle = '#f2c06b';
    pen.stroke();
    texture.needsUpdate = true;
  };
  picture.src = `${import.meta.env.BASE_URL}icons/${icon}.png`;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  ringSigns.set(icon, material);
  return material;
}

export interface Target {
  id: string;
  npc?: NpcId;
  ware?: Ware;
  object: THREE.Object3D;
  x: number;
  z: number;
  /** How close the player has to stand. */
  range: number;
  /** Whether using it does anything right now. */
  live: boolean;
  /** For a figure: the quest sign over their head, if any. */
  marked?: 'offer' | 'turnIn' | 'waiting' | null;
  kindle?: () => void;
  /** Once worked it stays as it was left, also after its quest is handed in. */
  stays?: boolean;
  /** What is said when it has been worked, where it is no lamp. */
  told?: string;
  /** A treasure chest: what it holds, and how its lid swings open. */
  chest?: { coins: number; item: string };
  unlock?: () => void;
  /** The shaft of light that marks a thing a quest is waiting for. */
  sparks?: THREE.Points;
  /** What the work on it is called while the bar fills. */
  work?: string;
  /** Not worked by hand: it counts when the player uses this skill standing at it. */
  rite?: string;
  /** Watched: it can only be taken unseen. */
  unseen?: boolean;
  /** Its place in an order: it counts only when that many of its kind are already done. */
  order?: number;
  /** The item somebody has to carry to work it. */
  needs?: string;
  /** A place where a trade gathers: a vein, a herb, a ring on the water. */
  node?: Node;
}

const locations: Record<NpcId, {x:number; z:number}> = {
  maren: KEEPER_SPOT,
  // Tavik and Odra stand in front of their halls, on the ways that lead to them.
  tavik: { x: 17.6, z: -21.4 },
  odra: { x: 31, z: 5.1 },
  pell: { x: -4.2, z: 14.2 },
  ...Object.fromEntries(FOLK.map((one) => [one.id, { x: one.x, z: one.z }])),
};

/** The shape of a thing a quest asks for: a few plain forms, enough to tell a cask from a candle. */
function thing(shape: Shape, nth = 0): { object: THREE.Group; kindle?: () => void } {
  const object = new THREE.Group();
  const plain = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, flatShading: true });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    object.add(mesh);
    return mesh;
  };
  switch (shape) {
    case 'crate':
      add(new THREE.BoxGeometry(0.75, 0.55, 0.55), plain('#9a7446'), 0, 0.28, 0);
      add(new THREE.BoxGeometry(0.79, 0.08, 0.59), plain('#4a3a2c'), 0, 0.42, 0);
      break;
    case 'sack':
      object.add(sack('plain', nth));
      break;
    case 'grain':
    case 'flour':
      object.add(sack(shape, nth));
      break;
    case 'drift':
      // Driftwood: a few bleached, sea-worn branches thrown across each other.
      for (const [k, [long, thick, x, z]] of ([[1.1, 0.075, 0, 0], [0.82, 0.055, 0.1, 0.13], [0.6, 0.045, -0.14, -0.06], [0.44, 0.035, 0.06, -0.18]] as const).entries()) {
        const branch = add(new THREE.CylinderGeometry(thick * 0.5, thick, long, 5).rotateZ(Math.PI / 2), plain(k % 2 ? '#a89c88' : '#c2b8a4'), x, thick * (0.8 + k * 0.9), z);
        branch.rotation.set(0, nth * 0.9 + k * 1.25, (k % 2 ? -1 : 1) * 0.07 * k);
      }
      break;
    case 'trap':
      add(new THREE.TorusGeometry(0.3, 0.035, 5, 10).rotateX(Math.PI / 2), plain('#7a6a52'), 0, 0.08, 0);
      add(new THREE.CylinderGeometry(0.28, 0.2, 0.34, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#8a7a5c', wireframe: true }), 0, 0.2, 0);
      break;
    case 'notice':
      add(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 5), plain('#5a4030'), 0, 0.85, 0);
      add(new THREE.BoxGeometry(0.9, 0.7, 0.06), plain('#7a5a3a'), 0, 1.5, 0);
      add(new THREE.BoxGeometry(0.6, 0.45, 0.02), plain('#e8dcb8'), 0, 1.5, 0.045);
      break;
    case 'cask':
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 10).rotateZ(Math.PI / 2), plain('#7a4a30'), 0, 0.32, 0);
      for (const x of [-0.22, 0.22]) add(new THREE.TorusGeometry(0.31, 0.025, 4, 12).rotateY(Math.PI / 2), plain('#3a3d44'), x, 0.32, 0);
      break;
    case 'root':
      for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.07, 0.6 + i * 0.15, 5), glowing('#e8d8ff', 0.9), Math.sin(i * 2.1) * 0.14, 0.3 + i * 0.07, Math.cos(i * 2.1) * 0.14).rotation.z = (i - 1) * 0.35;
      break;
    case 'rune':
      add(new THREE.BoxGeometry(0.9, 1.3, 0.3), plain('#6a6478'), 0, 0.65, 0);
      add(new THREE.RingGeometry(0.18, 0.26, 6), glowing('#b98cff', 1.6), 0, 0.8, 0.16);
      break;
    case 'brazier':
      // An iron bowl on three legs; the coals in it take light when it is worked on.
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 5), plain('#3a3d44'), Math.sin(i * 2.09) * 0.22, 0.45, Math.cos(i * 2.09) * 0.22).rotation.set(Math.cos(i * 2.09) * 0.2, 0, -Math.sin(i * 2.09) * 0.2);
      add(new THREE.CylinderGeometry(0.42, 0.24, 0.3, 9, 1, true), new THREE.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.8, flatShading: true, side: THREE.DoubleSide }), 0, 0.98, 0);
      add(new THREE.DodecahedronGeometry(0.24, 0), glowing('#ff9a3a', 0.5), 0, 0.98, 0).scale.y = 0.5;
      break;
    case 'mote':
      add(new THREE.OctahedronGeometry(0.09, 0), glowing('#8ff5e4', 2.4), 0, 1.25, 0);
      add(new THREE.OctahedronGeometry(0.045, 0), glowing('#e8fff8', 2.4), 0.16, 1.42, 0.05);
      break;
    case 'post':
      // A pell: a man-high post, bound with rope where the blows land.
      add(new THREE.CylinderGeometry(0.13, 0.16, 1.9, 7), plain('#7a5a3a'), 0, 0.95, 0);
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 7), plain('#c8b890'), 0, 1.25, 0);
      add(new THREE.BoxGeometry(0.9, 0.1, 0.1), plain('#5a4030'), 0, 1.6, 0);
      break;
    case 'straw':
      // A straw man on a stake, with a turnip for a head and an old pot lid for a shield.
      add(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 5), plain('#5a4030'), 0, 0.95, 0);
      add(new THREE.CylinderGeometry(0.22, 0.3, 0.8, 7), plain('#c8a85a'), 0, 1.1, 0);
      add(new THREE.BoxGeometry(1.1, 0.12, 0.12), plain('#c8a85a'), 0, 1.38, 0);
      add(new THREE.SphereGeometry(0.17, 7, 6), plain('#d9c9a0'), 0, 1.72, 0);
      add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 9).rotateX(Math.PI / 2), plain('#6a6e78'), -0.5, 1.3, 0.1);
      break;
    case 'pot':
      add(new THREE.SphereGeometry(0.34, 9, 6, 0, 6.29, 0.5, 2.2), plain('#2c2c30'), 0, 0.42, 0);
      add(new THREE.TorusGeometry(0.3, 0.03, 5, 12).rotateX(Math.PI / 2), plain('#2c2c30'), 0, 0.62, 0);
      add(new THREE.CircleGeometry(0.28, 10).rotateX(-Math.PI / 2), plain('#8a6a3a'), 0, 0.58, 0);
      for (const x of [-0.42, 0.42]) add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5), plain('#4a3a2c'), x, 0.5, 0).rotation.z = x > 0 ? 0.25 : -0.25;
      break;
    case 'banner':
      add(new THREE.CylinderGeometry(0.035, 0.045, 2.6, 5), plain('#5a4030'), 0, 0.5, 0).rotation.z = 1.2;
      add(new THREE.PlaneGeometry(0.9, 1.3), new THREE.MeshStandardMaterial({ color: '#3f5a90', roughness: 1, side: THREE.DoubleSide }), -0.45, 0.42, 0.18).rotation.set(-1.2, 0, 0.35);
      add(new THREE.OctahedronGeometry(0.08, 0), plain('#c9a94e'), -1.2, 0.95, 0);
      break;
    case 'quartz':
      for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.07 + (i % 2) * 0.03, 0.32 + i * 0.08, 5), glowing('#d8f0ff', 0.7), Math.sin(i * 1.7) * 0.11, 0.16 + i * 0.03, Math.cos(i * 1.7) * 0.11).rotation.set(Math.cos(i * 1.7) * 0.4, 0, -Math.sin(i * 1.7) * 0.4);
      break;
    case 'spot':
      // A place more than a thing: a low mark-stone, so there is something for the sparks to stand over.
      add(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 7), plain('#6a6478'), 0, 0.08, 0);
      break;
    case 'book':
      add(new THREE.BoxGeometry(0.42, 0.09, 0.3), plain('#6a3a2c'), 0, 0.5, 0);
      add(new THREE.BoxGeometry(0.4, 0.08, 0.28), plain('#3a4a6a'), 0.02, 0.585, 0.01).rotation.y = 0.2;
      add(new THREE.BoxGeometry(0.5, 0.46, 0.4), plain('#7a5a3a'), 0, 0.23, 0);
      break;
    case 'barrel':
      // An upright rain barrel, open at the top, with water in it.
      add(new THREE.CylinderGeometry(0.36, 0.3, 0.9, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), 0, 0.45, 0);
      for (const y of [0.2, 0.7]) add(new THREE.TorusGeometry(0.345, 0.022, 4, 12).rotateX(Math.PI / 2), plain('#3a3d44'), 0, y, 0);
      add(new THREE.CircleGeometry(0.33, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f6f7c', roughness: 0.15, metalness: 0.3 }), 0, 0.8, 0);
      break;
    case 'board':
      // A notice board on two posts under a little roof.
      for (const x of [-0.6, 0.6]) add(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 5), plain('#5a4030'), x, 1.0, 0);
      add(new THREE.BoxGeometry(1.4, 0.9, 0.06), plain('#7a5a3a'), 0, 1.4, 0);
      add(new THREE.BoxGeometry(1.6, 0.06, 0.4), plain('#4a3a2c'), 0, 2.0, 0).rotation.x = 0.25;
      add(new THREE.BoxGeometry(0.36, 0.44, 0.02), plain('#e8dcb8'), -0.38, 1.42, 0.045);
      break;
    case 'spade':
      // A mark where something lies buried: a cross of two planks in turned earth.
      add(new THREE.CylinderGeometry(0.5, 0.6, 0.08, 9), plain('#8a6a4a'), 0, 0.04, 0);
      for (const turn of [0.6, -0.6]) add(new THREE.BoxGeometry(0.9, 0.04, 0.12), plain('#c8b890'), 0, 0.1, 0).rotation.y = turn;
      break;
    case 'bottle':
      add(new THREE.CylinderGeometry(0.09, 0.1, 0.26, 8), new THREE.MeshStandardMaterial({ color: '#3a7a5a', roughness: 0.2, transparent: true, opacity: 0.8 }), 0, 0.14, 0).rotation.z = 1.3;
      add(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 6), plain('#3a7a5a'), 0.17, 0.2, 0).rotation.z = 1.3;
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), plain('#e8dcb8'), -0.02, 0.14, 0).rotation.z = 1.3;
      break;
    case 'idol':
      // A squat carved figure with shell eyes.
      add(new THREE.CylinderGeometry(0.2, 0.26, 0.6, 6), plain('#6a5a48'), 0, 0.3, 0);
      add(new THREE.DodecahedronGeometry(0.24, 0), plain('#7a6a54'), 0, 0.74, 0);
      for (const x of [-0.09, 0.09]) add(new THREE.SphereGeometry(0.045, 6, 5), glowing('#ffe9a8', 1.2), x, 0.78, 0.2);
      break;
    case 'cage':
      add(new THREE.CylinderGeometry(0.34, 0.34, 0.7, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#8a7a5c', wireframe: true }), 0, 0.42, 0);
      add(new THREE.ConeGeometry(0.36, 0.2, 8), plain('#7a6a52'), 0, 0.87, 0);
      add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 8), plain('#7a6a52'), 0, 0.06, 0);
      add(new THREE.SphereGeometry(0.11, 6, 5), plain('#d8483a'), 0, 0.3, 0);
      break;
    case 'cannon':
      add(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 9).rotateZ(Math.PI / 2), plain('#2c2c30'), 0, 0.55, 0).rotation.z = 0.12;
      add(new THREE.BoxGeometry(1.0, 0.3, 0.6), plain('#5a4030'), -0.1, 0.25, 0);
      for (const [x, z] of [[-0.4, 0.34], [0.2, 0.34], [-0.4, -0.34], [0.2, -0.34]]) add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 8).rotateX(Math.PI / 2), plain('#3a2c20'), x, 0.17, z);
      break;
    case 'chart':
      // A sea chart held flat by two stones.
      add(new THREE.BoxGeometry(0.8, 0.02, 0.55), plain('#e2d3a8'), 0, 0.5, 0);
      add(new THREE.BoxGeometry(0.9, 0.5, 0.65), plain('#6a4a30'), 0, 0.25, 0);
      for (const x of [-0.3, 0.3]) add(new THREE.DodecahedronGeometry(0.06, 0), plain('#6a6478'), x, 0.55, 0.18);
      break;
    case 'bell':
      for (const x of [-0.4, 0.4]) add(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 5), plain('#5a4030'), x, 1.05, 0);
      add(new THREE.BoxGeometry(1.0, 0.1, 0.12), plain('#5a4030'), 0, 2.1, 0);
      add(new THREE.CylinderGeometry(0.1, 0.24, 0.36, 9), new THREE.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.35, metalness: 0.8 }), 0, 1.78, 0);
      break;
    case 'apple':
      add(new THREE.SphereGeometry(0.14, 8, 6), plain('#c8483a'), 0, 0.14, 0);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 4), plain('#4a3a2c'), 0, 0.3, 0);
      break;
    case 'cat':
      add(new THREE.DodecahedronGeometry(0.2, 0), plain('#d8a05a'), 0, 0.22, 0).scale.set(0.8, 0.8, 1.4);
      add(new THREE.DodecahedronGeometry(0.13, 0), plain('#d8a05a'), 0, 0.42, 0.26);
      for (const x of [-0.07, 0.07]) add(new THREE.ConeGeometry(0.04, 0.1, 4), plain('#d8a05a'), x, 0.56, 0.26);
      add(new THREE.CylinderGeometry(0.025, 0.02, 0.4, 5), plain('#d8a05a'), 0, 0.42, -0.3).rotation.x = -0.6;
      break;
    case 'steel':
      for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.9, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#b8c0c8', roughness: 0.35, metalness: 0.7 }), 0, 0.05 + i * 0.07, 0).rotation.y = i * 0.12;
      break;
    case 'nest':
      // A parrot's nest among rocks: a ring of sticks, three bright feathers, and something in it that glints.
      add(new THREE.TorusGeometry(0.34, 0.11, 5, 9), plain('#6a5236'), 0, 0.12, 0).rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(0.26, 0.08, 5, 8), plain('#8a6e48'), 0, 0.2, 0).rotation.set(Math.PI / 2, 0, 0.5);
      ['#c0392b', '#f2b632', '#2f7ac0'].forEach((colour, i) => add(new THREE.ConeGeometry(0.035, 0.36, 4), plain(colour), Math.sin(i * 2.1) * 0.3, 0.3, Math.cos(i * 2.1) * 0.3).rotation.set(0.6, i * 2.1, 0.4));
      add(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: '#e8d08a', roughness: 0.3, metalness: 0.8 }), 0.04, 0.2, 0.02);
      break;
    case 'burrow':
      // A scorpion's burrow: a mound of thrown-up sand round a dark mouth.
      add(new THREE.TorusGeometry(0.62, 0.26, 5, 10), plain('#c9b386'), 0, 0.08, 0).rotation.x = Math.PI / 2;
      add(new THREE.CircleGeometry(0.5, 10), new THREE.MeshBasicMaterial({ color: '#17120c' }), 0, 0.1, 0).rotation.x = -Math.PI / 2;
      break;
    case 'snowdrift':
      // A night's snow blown into a heap before a door: three rounded mounds, the wind's side steeper.
      for (const [r, x, z, high] of [[0.95, 0, 0, 0.62], [0.7, 0.62, 0.3, 0.46], [0.6, -0.55, -0.32, 0.4]] as const) add(new THREE.SphereGeometry(r, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, high / r, 0.82), plain('#eef3f9'), x, -0.03, z).rotation.y = nth * 1.3;
      break;
    case 'ice': {
      // A block of clear ice as it is cut from a frozen fall: blue, see-through, with a broken top.
      const clear = new THREE.MeshStandardMaterial({ color: '#a8dcf2', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.82, emissive: '#3f8fb8', emissiveIntensity: 0.25, flatShading: true });
      add(new THREE.BoxGeometry(0.6, 0.46, 0.44), clear, 0, 0.23, 0).rotation.y = nth * 0.8;
      add(new THREE.OctahedronGeometry(0.2, 0), clear, 0.12, 0.5, 0.04).rotation.set(0.4, nth, 0.3);
      add(new THREE.OctahedronGeometry(0.14, 0), clear, -0.34, 0.1, 0.22);
      break;
    }
    case 'gauge': {
      // A gnome's weather gauge: a pole with a vane and a glass tube, in a coat of ice.
      const brass = new THREE.MeshStandardMaterial({ color: '#c79a3e', roughness: 0.45, metalness: 0.6, flatShading: true });
      add(new THREE.CylinderGeometry(0.04, 0.055, 1.9, 6), plain('#5a4030'), 0, 0.95, 0);
      add(new THREE.BoxGeometry(0.62, 0.035, 0.035), brass, 0, 1.78, 0);
      add(new THREE.ConeGeometry(0.11, 0.3, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.2), brass, 0.36, 1.78, 0);
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#d8f0ff', roughness: 0.1, transparent: true, opacity: 0.7 }), 0.11, 1.32, 0);
      add(new THREE.SphereGeometry(0.07, 8, 6), glowing('#ff6a4a', 0.6), 0.11, 1.06, 0);
      for (const [x, y] of [[-0.24, 1.7], [0.02, 1.68], [0.27, 1.69], [0.1, 1.0]] as const) add(new THREE.ConeGeometry(0.035, 0.26, 5).rotateX(Math.PI), plain('#dff0fa'), x, y - 0.1, 0);
      break;
    }
    case 'icehole':
      // A hole cut through the lake's ice: a rim of chipped ice round dark water, a stick across it and the line going down.
      add(new THREE.TorusGeometry(0.52, 0.13, 5, 11), plain('#dfeef8'), 0, 0.05, 0).rotation.x = Math.PI / 2;
      add(new THREE.CircleGeometry(0.46, 11), new THREE.MeshBasicMaterial({ color: '#0d2330' }), 0, 0.06, 0).rotation.x = -Math.PI / 2;
      add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5).rotateZ(Math.PI / 2), plain('#6a5236'), 0, 0.22, 0).rotation.y = nth * 1.1;
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), plain('#d8cfa8'), 0, 0.1, 0);
      break;
    case 'nugget':
    case 'dross': {
      // Gold pried half out of a lump of rock: bright in the day shift's galleries, grey and lightless in the Dull Seam.
      const gold = shape === 'nugget' ? new THREE.MeshStandardMaterial({ color: '#f0c23c', roughness: 0.28, metalness: 0.9, emissive: '#a8741a', emissiveIntensity: 0.55, flatShading: true })
        : new THREE.MeshStandardMaterial({ color: '#77747f', roughness: 0.85, metalness: 0.15, emissive: '#3a2a55', emissiveIntensity: 0.35, flatShading: true });
      add(new THREE.DodecahedronGeometry(0.3, 0).scale(1.2, 0.7, 1), plain('#5f5a54'), 0, 0.16, 0).rotation.y = nth * 1.7;
      for (const [r, x, y, z] of [[0.13, 0.08, 0.34, 0.05], [0.09, -0.14, 0.3, -0.08], [0.07, 0.2, 0.26, -0.14], [0.06, -0.02, 0.3, 0.2]] as const) add(new THREE.OctahedronGeometry(r, 0), gold, x, y, z).rotation.set(nth, r * 20, 0.4);
      break;
    }
    case 'firebowl': {
      // A wide bowl of stone on a foot, for a flame that is carried to it: dark until it is lit.
      const coals = glowing('#ff9a3a', 0);
      const rock = new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
      add(new THREE.CylinderGeometry(0.2, 0.32, 0.55, 8), rock, 0, 0.275, 0);
      add(new THREE.CylinderGeometry(0.62, 0.3, 0.32, 10, 1, true), rock, 0, 0.7, 0);
      add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), coals, 0, 0.74, 0);
      const flame = add(new THREE.ConeGeometry(0.2, 0.6, 6), glowing('#ffd27a', 2.2), 0, 1.06, 0);
      flame.visible = false;
      return {
        object,
        kindle: () => {
          coals.emissiveIntensity = 2.2;
          flame.visible = true;
        },
      };
    }
    case 'stake': {
      // A log of a palisade that has worked loose: it leans far out of its row until it is set upright and wedged.
      const bark = plain('#4a3a2c');
      const log = new THREE.Group();
      log.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.6, 6).translate(0, 1.8, 0), bark), new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 6).translate(0, 3.91, 0), bark));
      log.rotation.set(0.5, nth * 1.9, 0.32);
      object.add(log);
      const wedges = [0, 1, 2].map((i) => add(new THREE.BoxGeometry(0.42, 0.24, 0.2), plain('#9a7a4e'), Math.sin(i * 2.1) * 0.42, 0.1, Math.cos(i * 2.1) * 0.42));
      wedges.forEach((wedge, i) => { wedge.rotation.y = i * 2.1; wedge.visible = false; });
      return {
        object,
        kindle: () => {
          log.rotation.set(0.02, nth * 1.9, -0.02);
          wedges.forEach((wedge) => (wedge.visible = true));
        },
      };
    }
    case 'setting': {
      // The setting of the Heart of the Watch: a plinth of pale stone with four claws that curve up and in. It is
      // empty until the Heart is laid back into it; then it gives a warm light.
      const pale = plain('#b4b2a8');
      add(new THREE.CylinderGeometry(0.46, 0.56, 0.72, 8), pale, 0, 0.36, 0);
      add(new THREE.CylinderGeometry(0.3, 0.44, 0.14, 8), pale, 0, 0.79, 0);
      for (let i = 0; i < 4; i++) {
        const claw = add(new THREE.TorusGeometry(0.26, 0.05, 5, 8, Math.PI * 0.62), pale, Math.sin(i * 1.571) * 0.3, 0.86, Math.cos(i * 1.571) * 0.3);
        claw.rotation.set(0, i * 1.571 + Math.PI / 2, 0);
      }
      const heart = add(new THREE.IcosahedronGeometry(0.2, 1), glowing('#ffb85a', 2.8), 0, 1.12, 0);
      heart.scale.set(1, 1.25, 1);
      heart.visible = false;
      return {
        object,
        kindle: () => {
          heart.visible = true;
          if (object.getObjectByName('heart-light')) return;
          const warm = new THREE.PointLight('#ffb85a', 16, 24, 2);
          warm.name = 'heart-light';
          warm.position.set(0, 1.4, 0);
          object.add(warm);
        },
      };
    }
    case 'lantern': {
      // A field lantern on a crook: a post, an arm, and the lantern that hangs dark from it until it is lit.
      const flame = glowing('#ffc667', 0);
      const iron = plain('#3a3d44');
      add(new THREE.CylinderGeometry(0.045, 0.06, 1.9, 5), plain('#5a4030'), 0, 0.95, 0);
      add(new THREE.BoxGeometry(0.52, 0.06, 0.06), plain('#5a4030'), 0.22, 1.86, 0);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 4), iron, 0.42, 1.75, 0);
      add(new THREE.ConeGeometry(0.16, 0.1, 6), iron, 0.42, 1.66, 0);
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 6), iron, 0.42, 1.36, 0);
      for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 4), iron, 0.42 + Math.sin(i * 1.047) * 0.12, 1.5, Math.cos(i * 1.047) * 0.12);
      add(new THREE.OctahedronGeometry(0.075, 0), flame, 0.42, 1.5, 0);
      return {
        object,
        kindle: () => {
          flame.emissiveIntensity = 2.8;
          // A lit lantern lights the ground under it: where a land has no lamps along its ways (the Tangle), the
          // lanterns a walker lit are the way's lights.
          if (object.getObjectByName('lantern-light')) return;
          const lamp = new THREE.PointLight('#ffc667', 9, 13, 2);
          lamp.name = 'lantern-light';
          lamp.position.set(0.42, 1.5, 0);
          object.add(lamp);
        },
      };
    }
    case 'pennon': {
      // A bare pole with a cross arm; the banner hangs from it once it is worked. Four colours, by its place in the row:
      // the glade's, the farms', the forge's, the workshop's.
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.5), new THREE.MeshStandardMaterial({ color: ['#6a4f9a', '#c9a23a', '#9a3a2a', '#3f7a8a'][nth % 4], roughness: 1, side: THREE.DoubleSide }));
      cloth.position.set(0, 2.05, 0.03);
      cloth.visible = false;
      object.add(cloth);
      add(new THREE.CylinderGeometry(0.045, 0.06, 3.1, 6), plain('#5a4030'), 0, 1.55, 0);
      add(new THREE.BoxGeometry(1.04, 0.07, 0.07), plain('#5a4030'), 0, 2.86, 0);
      add(new THREE.OctahedronGeometry(0.09, 0), plain('#c9a94e'), 0, 3.16, 0);
      return { object, kindle: () => (cloth.visible = true) };
    }
    case 'ears':
      // A handful of ears on their stalks, grey where they should be gold, with a faint light of their own.
      for (let i = 0; i < 5; i++) {
        const [x, z, lean] = [Math.sin(i * 1.26) * 0.12, Math.cos(i * 1.26) * 0.12, (i - 2) * 0.13];
        add(new THREE.CylinderGeometry(0.012, 0.016, 0.9, 4), plain('#4a4254'), x, 0.45, z).rotation.z = lean;
        add(new THREE.OctahedronGeometry(0.05, 0), glowing('#b9a8e0', 0.6), x - Math.sin(lean) * 0.5, 0.96, z).scale.set(1, 2.6, 1);
      }
      break;
    case 'candle': {
      const flame = glowing('#ffc667', 0);
      add(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 6), plain('#b4b9bb'), 0, 0.45, 0);
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), plain('#f0e8d0'), 0, 1.05, 0);
      add(new THREE.ConeGeometry(0.06, 0.2, 6), flame, 0, 1.32, 0);
      return { object, kindle: () => (flame.emissiveIntensity = 2.6) };
    }
  }
  return { object };
}

/**
 * The mark over a quest giver's head: a big sign. Gold means there is something to do here right now;
 * silver means a quest of theirs is running and they are waiting.
 */
function sign(glyph: string, silver = false): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.font = "700 240px 'Cormorant Garamond', Georgia, serif";
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    pen.lineWidth = 14;
    pen.strokeStyle = silver ? '#2c3238' : '#4a2f00';
    pen.strokeText(glyph, 128, 140);
    const metal = pen.createLinearGradient(0, 30, 0, 230);
    metal.addColorStop(0, silver ? '#ffffff' : '#fff3a8');
    metal.addColorStop(0.5, silver ? '#c9d2da' : '#ffd23a');
    metal.addColorStop(1, silver ? '#8a96a2' : '#e89a10');
    pen.fillStyle = metal;
    pen.fillText(glyph, 128, 140);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  // Gold is brighter than white, so it is the one thing that blooms strongly; silver stays quiet.
  const shine = silver ? 1.05 : 2;
  return new THREE.SpriteMaterial({ map, color: new THREE.Color(shine, shine, shine), transparent: true, depthWrite: false, fog: false });
}

/** How tall a herb's picture stands in the grass, in metres. */
const HERB_TALL = 0.9;
const glowing = (colour: string, strength: number): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: '#141414', emissive: colour, emissiveIntensity: strength });

export interface Village {
  targets: Target[];
  /** Shows, hides and lights things to match the quest log. */
  refresh(): void;
  update(time: number, dt: number, listener: {x:number; z:number}, speaker: NpcId | null, attending?: NpcId | null): void;
  /** Where a villager stands. */
  whereIs(npc: NpcId): {x:number; z:number} | undefined;
  /**
   * A thing a quest asks for, as it is found, to take a picture of: hanging nowhere and standing at nought. `spare`
   * says it was made for the picture and can be thrown away after; else it shares its shapes with the one in the
   * world. Nothing for what has no shape of its own (a place to stand, a creature).
   */
  likeness(ware: Ware): { object: THREE.Object3D; spare: boolean } | null;
}

export function buildVillage(scene: THREE.Scene, log: QuestLog, opened: (chest: string) => boolean): Village {
  const targets: Target[] = [];
  const folk: { id: NpcId; elf: ReturnType<typeof createVillager>; facing:number; /** What keeps a walker from standing in them. */ block: { x: number; z: number; r: number } | null; marker: THREE.Sprite; /** Name, trade and shadow: shown with the figure. */ signs: THREE.Object3D[]; /** What stays when the figure is not drawn: the quest mark and the column a click lands on. */ keeps: THREE.Object3D[]; drawn: boolean }[] = [];
  /** A layer no camera looks at: a figure that is not drawn has its parts put there, which leaves alone whatever the figure itself shows and hides. */
  const UNSEEN = 5;
  /**
   * Draws a person's figure or leaves it out. A figure has about 110,000 triangles, so only the nearest are drawn
   * (as many as the chosen quality allows, and nobody beyond the haze); the others keep their quest mark, so that
   * whoever has something for the player is still found from afar.
   */
  const draw = (person: (typeof folk)[number], on: boolean): void => {
    if (person.drawn === on) return;
    person.drawn = on;
    for (const part of person.elf.group.children) {
      if (person.keeps.includes(part)) continue;
      if (person.signs.includes(part)) part.visible = on;
      else part.traverse((piece) => piece.layers.set(on ? 0 : UNSEEN));
    }
  };
  let crowdAt = -1;
  let crowdIn: string | null = null;
  const spinning: THREE.Object3D[] = [];
  const signs = { offer: sign('?'), turnIn: sign('!'), waiting: sign('?', true) };

  // Shaping a figure takes time. The folk of a land are made when a walker first comes there, not all at once.
  const innFacing: Record<string, number> = {
    tilda: -Math.PI / 2, sorrel: Math.PI / 2, orren: 0.98, iven: -2.16, nell: 0.62, hulda: -0.71,
    // The Stag and Lantern's people stand where Amberford's do in their inn.
    marda: -0.71, rowena: -Math.PI / 2, dunstan: 0.98,
  };
  const settle = (id: NpcId): void => {
    const {x,z} = locations[id];
    const elf = createVillager(id);
    // The glade's folk look towards the ring; everyone else looks towards the middle line of their land, where the ways run.
    const facing = innFacing[id] ?? (zoneAt(x) === 'glade' ? Math.atan2(-x, 6 - z) : Math.atan2(zoneDisc(zoneAt(x)).x - x, -z * 0.25));
    elf.group.position.set(x, groundHeight(x,z), z);
    elf.group.rotation.y = facing;
    // Whoever has no part to play is one of the crowd: neither name nor trade stands over their head.
    const known = hasPart(id);
    const plates: THREE.Object3D[] = [blobShadow(0.55)];
    if (known) plates.push(nameplate(NPCS[id].name, '#ffe3a3'));
    const role = known ? (NPCS[id].role ?? (NPCS[id].wares ? 'Merchant' : undefined)) : undefined;
    // An unseen column around the figure, so a click near them still lands on them.
    const reach = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    reach.position.y = 1.2;
    elf.group.add(reach);
    const marker = new THREE.Sprite(signs.offer);
    marker.scale.setScalar(1.5);
    elf.group.add(marker);
    // Someone with a trade carries its name under their own, and over it the sign of a teacher or of a merchant.
    if (role) {
      const trade = nameplate(tr(role), '#9fe8d8');
      trade.scale.multiplyScalar(0.62);
      trade.position.y = 2.42;
      plates.push(trade);
    }
    const sign = signOf(id);
    if (sign) {
      const trade = new THREE.Sprite(ringSign(sign));
      trade.scale.setScalar(0.55);
      trade.position.y = 2.92;
      plates.push(trade);
    }
    elf.group.add(...plates);
    // A figure set broader than it is tall (the dwarf among the envoys) would pull its plates and its mark wide with it.
    const girth = elf.group.scale.x / elf.group.scale.y;
    if (Math.abs(girth - 1) > 0.001) for (const plate of [...plates, marker]) if (plate instanceof THREE.Sprite) plate.scale.x /= girth;
    scene.add(elf.group);
    const block = id !== 'maren' ? { x, z, r: 0.7 } : null;
    if (block) OBSTACLES.push(block);
    folk.push({ id, elf, facing, block, marker, signs: plates, keeps: [reach, marker], drawn: true });
    targets.push({ id, npc:id, object:elf.group, x,z, range:2.6, live:true });
  };
  /**
   * People exist only near the player (Antonia, 2026-12-30: "things that are pretty far away still render,
   * especially people ... they only render as I approach them ... there might be worlds that are crazy full of NPCs
   * and mobs"). A villager is built within `PEOPLE_BUILT` metres, drawn within `PEOPLE_SEEN` (less with the view drawn
   * in, and never past the haze), and taken out of memory again beyond `PEOPLE_GONE` or when the player leaves the
   * land. Whoever has something for the player keeps a mark standing at their place while they are not built.
   */
  const [PEOPLE_SEEN, PEOPLE_BUILT, PEOPLE_GONE] = [60, 78, 112];
  /** A built villager is given up: out of the scene and out of memory, and back among those still to be built. */
  const release = (person: (typeof folk)[number]): void => {
    const { group } = person.elf;
    scene.remove(group);
    group.traverse((part) => {
      if (part === person.marker) return;
      if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
      if (part instanceof THREE.Sprite) {
        part.material.map?.dispose();
        part.material.dispose();
      }
      if (!(part instanceof THREE.Mesh)) return;
      part.geometry.dispose();
      for (const material of [part.material].flat() as THREE.MeshStandardMaterial[]) {
        material.map?.dispose();
        material.dispose();
      }
    });
    folk.splice(folk.indexOf(person), 1);
    const target = targets.findIndex((one) => one.npc === person.id);
    if (target >= 0) targets.splice(target, 1);
    if (person.block) OBSTACLES.splice(OBSTACLES.indexOf(person.block), 1);
    const zone = zoneAt(locations[person.id].x);
    unsettled.set(zone, [...(unsettled.get(zone) ?? []), person.id]);
  };
  /** The marks of those who have something for the player but are not built: each stands alone at its owner's place. */
  const beacons = new Map<NpcId, THREE.Sprite>();
  let land: string | null = null;
  const mark = (): void => {
    const waiting = land ? (unsettled.get(land) ?? []) : [];
    for (const [id, beacon] of beacons) if (!waiting.includes(id) || !log.marker(id)) {
      scene.remove(beacon);
      beacons.delete(id);
    }
    for (const id of waiting) {
      const state = log.marker(id);
      if (!state) continue;
      let beacon = beacons.get(id);
      if (!beacon) {
        beacon = new THREE.Sprite(signs[state]);
        beacon.scale.setScalar(1.5);
        beacon.position.set(locations[id].x, groundHeight(locations[id].x, locations[id].z) + 3.4, locations[id].z);
        scene.add(beacon);
        beacons.set(id, beacon);
      }
      beacon.material = signs[state];
    }
  };
  const unsettled = new Map<string, NpcId[]>();
  /** How a land's people are built once the player is there: how many at once at the door and how near they must stand for that, how much nearer someone with a quest counts, and how long the pause between two is while the player walks or stands (milliseconds). */
  const [SETTLE_AT_ONCE, SETTLE_NEAR, SETTLE_WANTED, SETTLE_WALKING, SETTLE_STANDING] = [5, 26, 30, 300, 110];
  /** The land whose first people were built at the door, when the last figure was built, and where the player stood then. */
  let greeted: string | null = null;
  let builtAt = 0;
  const stood = { x: 0, z: 0 };
  for (const id of Object.keys(locations) as NpcId[]) {
    const zone = zoneAt(locations[id].x);
    unsettled.set(zone, [...(unsettled.get(zone) ?? []), id]);
  }

  const place = (id: string, ware: Ware, object: THREE.Object3D, x: number, z: number, range: number, kindle?: () => void, work?: string, rite?: string): void => {
    object.position.set(x, groundHeight(x, z), z);
    // The hint: sparks that rise and twinkle over a thing while a quest wants it.
    const sparks = sparkle(ware === 'shard' || ware === 'ladle' || ware === 'crate' ? '#ffd27a' : '#8ff5e4');
    sparks.visible = false;
    object.add(sparks);
    scene.add(object);
    targets.push({ id, ware, object, x, z, range, live: false, kindle, sparks, work, rite });
  };

  // Dewbells: a bell of light hanging from a bent stem, at the edge of the pond.
  const stem = new THREE.MeshStandardMaterial({ color: '#4d8a5a', roughness: 1 });
  const dew = glowing('#8ff5e4', 1.8);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.85;
    // Some stand at the water, some a little way off in the grass.
    const out = pondRim(a) + 1.6 + (i % 3) * 2.4;
    const bell = new THREE.Group();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.7, 4), stem);
    stalk.position.y = 0.35;
    stalk.rotation.z = 0.2;
    const cup = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 6, 1, true), dew);
    cup.position.set(-0.1, 0.62, 0);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), dew);
    drop.position.set(-0.1, 0.5, 0);
    bell.add(stalk, cup, drop);
    place(`dewbell-${i}`, 'dewbell', bell, POND.x + Math.sin(a) * out, POND.z + Math.cos(a) * out, 1.3);
  }

  // Rune shards: splinters of the ring stones, turning slowly above the grass.
  const rune = glowing('#ffd27a', 1.8);
  SHARD_SPOTS.forEach(([x, z], i) => {
    const shard = new THREE.Group();
    const splinter = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), rune);
    splinter.scale.set(0.7, 1.9, 0.7);
    splinter.position.y = 0.65;
    splinter.rotation.z = 0.25;
    shard.add(splinter);
    spinning.push(splinter);
    place(`shard-${i}`, 'shard', shard, x, z, 1.3);
  });

  // Odra's ladle, lying in the grass beside the bench on the way to the pond.
  const ladle = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b98a54', roughness: 0.8 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 5), wood);
  handle.rotation.z = Math.PI / 2 - 0.15;
  handle.position.y = 0.12;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wood);
  bowl.position.set(0.4, 0.14, 0);
  const hint = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 4, 16), glowing('#ffd27a', 1.6));
  hint.rotation.x = Math.PI / 2;
  hint.position.y = 0.04;
  ladle.add(handle, bowl, hint);
  place('ladle', 'ladle', ladle, LADLE_SPOT[0], LADLE_SPOT[1], 1.3);

  // The lamps that went dark, out in the forest around the village.
  DARK_LAMP_SPOTS.forEach(([x, z], i) => {
    const lamp = darkLamp();
    lamp.group.rotation.y = Math.atan2(x, z) + Math.PI / 2;
    place(`lamp-${i}`, 'lamp', lamp.group, x, z, 2.4, lamp.kindle);
  });

  // Treasure chests: warm wood with brass bands and a small teal lock stone, lid hinged at the back.
  const chestWood = new THREE.MeshStandardMaterial({ color: '#7a5a38', roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.45, metalness: 0.5 });
  const lockStone = glowing('#8ff5e4', 1.2);
  // Where the trades gather: ore veins and herbs. They stand there for everyone, all the time. (Fish are caught at any water.)
  const veinRock = new THREE.MeshStandardMaterial({ color: '#6f7578', roughness: 1, flatShading: true });
  const nugget = { copper: new THREE.MeshStandardMaterial({ color: '#c8703a', roughness: 0.45, metalness: 0.6, flatShading: true }), iron: new THREE.MeshStandardMaterial({ color: '#3a3f4c', roughness: 0.4, metalness: 0.8, flatShading: true }) };
  // A herb is its own picture, upright in the grass and turned to whoever looks: the very picture the bag shows
  // for it (Antonia, 2026-12-29). One material a kind of herb.
  const herbLooks = new Map<string, THREE.SpriteMaterial>();
  const herbLook = (item: string): THREE.SpriteMaterial => {
    let look = herbLooks.get(item);
    if (!look) {
      const picture = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}herbs/${item}.webp`);
      picture.colorSpace = THREE.SRGBColorSpace;
      look = new THREE.SpriteMaterial({ map: picture, transparent: true, alphaTest: 0.1, depthWrite: false });
      herbLooks.set(item, look);
    }
    return look;
  };
  NODES.forEach((node, i) => {
    const object = new THREE.Group();
    if (node.shape === 'copper' || node.shape === 'iron') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), veinRock);
      rock.position.y = 0.45;
      rock.scale.set(1.2, 0.8, 1);
      object.add(rock);
      for (let n = 0; n < 5; n++) {
        const lump = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), nugget[node.shape]);
        lump.position.set(Math.sin(n * 1.3 + i) * 0.6, 0.5 + Math.cos(n * 2.1) * 0.25, Math.cos(n * 1.3 + i) * 0.5);
        object.add(lump);
      }
    } else if (node.shape === 'dig') {
      object.add(digSite(i));
    } else if (node.shape === 'herb') {
      const plant = new THREE.Sprite(herbLook(node.item));
      // It stands on its foot: the picture's lower edge is the ground.
      plant.center.set(0.5, 0);
      plant.scale.setScalar(HERB_TALL);
      object.add(plant);
    }
    object.position.set(node.x, groundHeight(node.x, node.z), node.z);
    object.rotation.y = i * 2.3;
    scene.add(object);
    targets.push({ id: `node-${i}`, object, x: node.x, z: node.z, range: 2.2, live: true, node, work: node.work });
  });

  // The things the quests beyond the glade ask for.
  for (const kind of THINGS) {
    kind.spots.forEach(([x, z], i) => {
      const made = thing(kind.shape, i);
      made.object.rotation.y = kind.turn ?? i * 1.7;
      place(`${kind.ware}-${i}`, kind.ware, made.object, x, z, 1.6, made.kindle, kind.work, kind.rite);
      Object.assign(targets[targets.length - 1], { unseen: kind.unseen, order: kind.inOrder ? i : undefined, needs: kind.needs, stays: kind.stays, told: kind.told });
    });
  }

  for (const [i, spot] of [...CHESTS, ...CHESTS_BEYOND].entries()) {
    const chest = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.55), chestWood);
    box.position.y = 0.225;
    const lid = new THREE.Group();
    lid.position.set(0, 0.45, -0.275);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.9, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), chestWood);
    top.position.z = 0.275;
    lid.add(top);
    for (const x of [-0.3, 0.3]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.47, 0.57), brass);
      band.position.set(x, 0.225, 0);
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.08, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), brass);
      hoop.position.set(x, 0, 0.275);
      chest.add(band);
      lid.add(hoop);
    }
    const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), lockStone);
    lock.position.set(0, 0.42, 0.29);
    chest.add(box, lid, lock);
    chest.rotation.y = i * 1.9;
    const sparks = sparkle('#ffd27a');
    chest.add(sparks);
    chest.position.set(spot.x, groundHeight(spot.x, spot.z), spot.z);
    scene.add(chest);
    targets.push({ id: spot.id, object: chest, x: spot.x, z: spot.z, range: 2.4, live: true, sparks, chest: { coins: spot.coins, item: spot.item }, unlock: () => (lid.rotation.x = -1.9) });
  }

  // The four beacons at the edges of the land: the same lamps, lit the same way.
  BEACON_SPOTS.forEach(([x, z], i) => {
    const lamp = darkLamp();
    lamp.group.scale.setScalar(1.5);
    lamp.group.rotation.y = Math.atan2(x, z) + Math.PI / 2;
    place(`beacon-${i}`, 'beacon', lamp.group, x, z, 3, lamp.kindle);
  });

  // Pell's crates, where they rolled off the cart.
  const crateWood = new THREE.MeshStandardMaterial({ color: '#9a7446', roughness: 0.9 });
  const crateBand = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.8 });
  CRATE_SPOTS.forEach(([x, z], i) => {
    const crate = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), crateWood);
    box.position.y = 0.27;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.54), crateBand);
    band.position.y = 0.4;
    crate.add(box, band);
    crate.rotation.y = i * 1.3;
    place(`crate-${i}`, 'crate', crate, x, z, 1.5);
  });

  // Spider eggs: a clutch of pale ovals in a wisp of web, deep in the cave.
  const shell = new THREE.MeshStandardMaterial({ color: '#e8e2d2', emissive: '#bfb8a0', emissiveIntensity: 0.25, roughness: 0.6 });
  EGG_SPOTS.forEach(([x, z], i) => {
    const clutch = new THREE.Group();
    for (const [ex, ez, size] of [[0, 0, 0.16], [0.17, 0.08, 0.12], [-0.12, 0.14, 0.13]]) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), shell);
      egg.scale.y = 1.35;
      egg.position.set(ex, size * 1.2, ez);
      clutch.add(egg);
    }
    place(`egg-${i}`, 'egg', clutch, x, z, 1.5);
  });

  // Glowcaps: small pale mushrooms in and in front of the cave.
  const cap = glowing('#bff5e6', 1.4);
  const stalk = new THREE.MeshStandardMaterial({ color: '#d8d2c0', roughness: 1 });
  GLOWCAP_SPOTS.forEach(([x, z], i) => {
    const shroom = new THREE.Group();
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.22, 5), stalk);
    foot.position.y = 0.11;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), cap);
    head.position.y = 0.2;
    shroom.add(foot, head);
    place(`glowcap-${i}`, 'glowcap', shroom, x, z, 1.4);
  });

  const village: Village = {
    targets,
    refresh() {
      mark();
      for (const person of folk) {
        const state = log.marker(person.id);
        person.marker.visible = state !== null;
        if (state) person.marker.material = signs[state];
        const target = targets.find((t) => t.npc === person.id);
        if (target) target.marked = state;
      }
      for (const target of targets) {
        // A chest sparkles and can be opened until this character has opened it; then it stands with its lid up.
        if (target.chest) {
          target.live = !opened(target.id);
          if (target.sparks) target.sparks.visible = target.live;
          if (!target.live) target.unlock?.();
          continue;
        }
        if (!target.ware) continue;
        target.live = log.wants(target.ware, target.id);
        if (target.sparks) target.sparks.visible = target.live;
        if (target.kindle) {
          // A quest's lamps stand there only while the quest runs: not before it is taken, not after it is handed in.
          // What `stays` is still there afterwards, as it was left: the banners someone hung on the gate.
          target.object.visible = log.running(target.ware) || (!!target.stays && log.has(target.ware, target.id));
          if (target.object.visible && log.has(target.ware, target.id)) target.kindle();
        } else {
          target.object.visible = target.live;
        }
      }
    },
    whereIs: (npc) => locations[npc],
    likeness(ware) {
      // One of the common shapes is made anew, as it is found: a candle not yet lit, a bare pole.
      const kind = THINGS.find((one) => one.ware === ware);
      if (kind) return kind.shape === 'spot' ? null : { object: thing(kind.shape).object, spare: true };
      // The glade's own things are built where they lie: a copy of one that still waits, without its sparks and lights.
      const lying = targets.filter((one) => one.ware === ware && !one.npc);
      const one = lying.find((target) => target.live) ?? lying[0];
      if (!one) return null;
      const copy = one.object.clone(true);
      copy.position.set(0, 0, 0);
      // What no quest wants just now is put away in the world; its picture shows it all the same.
      copy.visible = true;
      const extras: THREE.Object3D[] = [];
      copy.traverse((part) => {
        if (part instanceof THREE.Points || part instanceof THREE.Sprite || part instanceof THREE.Light) extras.push(part);
      });
      for (const part of extras) part.removeFromParent();
      return { object: copy, spare: false };
    },
    update(time, dt, listener, speaker, attending = speaker) {
      for (const target of targets) if (target.sparks?.visible && target.object.visible) twinkle(target.sparks, time, Math.hypot(target.x - listener.x, target.z - listener.z));
      const here = zoneAt(listener.x);
      // A land's people are not all built at the door (Antonia, 2026-12-29: "the loading time keeps increasing - can
      // we maybe load some people ... after the user entered the game?"): a figure takes a good tenth of a second to
      // build, and a town of fifty held the game for six. The few nearest stand there at once; the others follow one
      // at a time, the nearest and whoever has something for the player first, quicker while the player stands still.
      const arriving = unsettled.get(here);
      if (arriving) {
        const now = performance.now();
        const stirred = Math.hypot(listener.x - stood.x, listener.z - stood.z) > 0.001;
        Object.assign(stood, { x: listener.x, z: listener.z });
        const first = greeted !== here;
        if (first || now - builtAt > (stirred ? SETTLE_WALKING : SETTLE_STANDING)) {
          const far = (id: NpcId): number => Math.hypot(locations[id].x - listener.x, locations[id].z - listener.z);
          const away = (id: NpcId): number => far(id) - (log.marker(id) ? SETTLE_WANTED : 0);
          arriving.sort((a, b) => away(a) - away(b));
          // Only who is near enough to come into view is built at all. At the door: everyone close enough to be seen
          // at once, but no more than a handful.
          const near = arriving.filter((id) => far(id) < PEOPLE_BUILT);
          const count = first ? Math.min(near.filter((id) => far(id) < SETTLE_NEAR).length, SETTLE_AT_ONCE) : Math.min(near.length, 1);
          for (const id of near.slice(0, count)) {
            arriving.splice(arriving.indexOf(id), 1);
            settle(id);
          }
          if (!arriving.length) unsettled.delete(here);
          greeted = here;
          builtAt = performance.now();
          if (count) village.refresh();
        }
      }
      // Who of this land's people is drawn is settled a few times a second: the nearest, whoever is spoken with first.
      if (time - crowdAt > 0.3 || crowdIn !== here) {
        crowdAt = time;
        crowdIn = here;
        // Whoever stands in a land the player has left, or has been left far behind, is given up.
        const gone = folk.filter((person) => person.id !== speaker && person.id !== attending && (zoneAt(locations[person.id].x) !== here || Math.hypot(locations[person.id].x - listener.x, locations[person.id].z - listener.z) > PEOPLE_GONE));
        gone.forEach(release);
        if (gone.length || land !== here) {
          land = here;
          mark();
        }
        const reach = Math.min(((scene.fog as THREE.Fog | null)?.far ?? 100) * 0.92, sightOf(PEOPLE_SEEN));
        const near = folk
          .filter((person) => zoneAt(person.elf.group.position.x) === here)
          .map((person) => ({ person, away: person.id === speaker || person.id === attending ? -1 : Math.hypot(person.elf.group.position.x - listener.x, person.elf.group.position.z - listener.z) }))
          .sort((a, b) => a.away - b.away);
        near.forEach(({ person, away }, place) => draw(person, away <= reach && place < level().crowd));
      }
      for (const person of folk) {
        // Only the folk of the land the player is in are drawn and move.
        shown(person.elf.group, zoneAt(person.elf.group.position.x) === here);
        if (!person.elf.group.visible) continue;
        // A teacher's or a merchant's quest mark floats above their sign instead of on it. It floats on whether its owner is drawn or not.
        person.marker.position.y = (signOf(person.id) ? 4.05 : 3.35) + Math.sin(time * 2) * 0.1;
        if (!person.drawn) continue;
        const speaking = speaker === person.id;
        const { position, rotation } = person.elf.group;
        // Whoever speaks with the listener, or was just spoken to and still has them near, looks at them.
        const yaw = speaking || attending === person.id ? Math.atan2(listener.x-position.x, listener.z-position.z) : person.facing;
        const delta = yaw-rotation.y;
        rotation.y += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-dt*5));
        person.elf.update(dt, speaking);
      }
      for (const thing of spinning) thing.rotation.y = time * 1.2;
    },
  };
  return village;
}

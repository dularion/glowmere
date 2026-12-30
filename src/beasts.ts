import { deer } from './deer.ts';
import { mudling } from './mudling.ts';
import { undead } from './undead.ts';
import * as THREE from 'three';
import { MOVE_SPEED, cleanLook, type Look } from '../shared/protocol.ts';
import { attireOf, type Carried, type Slot } from './bag.ts';
import { cat } from './sabercat.ts';
import { crow } from './crow.ts';
import { hare } from './hare.ts';
import { wolf } from './wolf.ts';
import { boar } from './boar.ts';
import { bat } from './bat.ts';
import { wisp } from './wisp.ts';
import { sludge } from './sludge.ts';
import { troll } from './troll.ts';
import { harpy } from './harpy.ts';
import { bear } from './bear.ts';
import { lurker } from './lurker.ts';
import { ranger } from './ranger.ts';
import { rat } from './rat.ts';
import { crab } from './crab.ts';
import { snake } from './snake.ts';
import { scorpion } from './scorpion.ts';
import { gorilla } from './gorilla.ts';
import { monkey } from './monkey.ts';
import { strawHollow, weevil } from './fieldfolk.ts';
import { dummy } from './dummy.ts';
import { orc } from './orc.ts';
import { wraith } from './wraith.ts';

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
  /** Whether a player is anywhere near. A shape that is costly to build waits for that. */
  near?: boolean;
  /** How fast it is going over the ground, in metres a second, where the caller knows: a stroll is slow, a chase fast, and the legs should show it. */
  speed?: number;
  /** It stands with its prey in its sights and readies its next shot: only for a kind that shoots. */
  aim?: boolean;
}

export interface Beast {
  group: THREE.Group;
  /** Moves the parts for this moment. `time` in seconds; every beast gets its own offset so a pack does not move as one. */
  pose(time: number, state: Pose): void;
  /** For a bird: how many beats its wings have made so far. Each one is heard by whoever stands near. */
  flaps?: number;
  /** It moves its own feet and body as it goes, so whoever moves it does not bob it up and down as well. */
  strides?: boolean;
  /** It makes its own lunge when it strikes, so whoever moves it does not hop it at its prey as well: a snake leaves the ground for nothing. */
  lunges?: boolean;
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

/**
 * A creature that is a person: the same figure the players and villagers are, with a look of its own. It walks,
 * strikes and flinches with the figure's own movements. `folk: 1` in the look makes it human (round ears). `build`
 * makes it bigger and broader than the figure is: the body is only stretched across, so limbs keep their length as
 * they swing. A folk of its own (a dwarf, say) would need its own proportions in the rig (src/body.ts) instead.
 *
 * Building a figure is costly, so it is put off until a player is near, and no two are built in the same moment.
 */
let humanoidBuilt = 0;
let humanoids = 0;
function humanoid(looks: Partial<Look>[], weapon: Carried, build: { size: number; wide: number } = { size: 1, wide: 1 }, shoots = false, outfits?: Partial<Record<Slot, string>>[]): Beast {
  const group = new THREE.Group();
  group.scale.set(build.size * build.wide, build.size, build.size);
  // Each one of a camp takes the next look of the list, so a band is not six times the same face; and with the
  // look goes what that one wears (`outfits`: items of src/bag.ts by slot), where the band has clothes of its own.
  const nth = humanoids++, look = cleanLook(looks[nth % looks.length]), worn = outfits?.[nth % outfits.length];
  let figure: ReturnType<typeof ranger> | null = null;
  let last = 0;
  let attacking = false;
  let aiming = false;
  let hurtBefore = 0;
  return {
    group,
    // The figure walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, state) {
      if (!figure) {
        if (!state.near || performance.now() - humanoidBuilt < 150) return;
        humanoidBuilt = performance.now();
        figure = ranger(look);
        figure.wield(weapon);
        if (worn) {
          // What it wears shows as on a player; its weapon stays the one its kind fights with.
          const attire = attireOf(worn);
          figure.charm(attire.charm);
          figure.dress(attire.garb);
          figure.adorn(attire.trappings);
        }
        group.add(figure.group);
        last = time;
      }
      // A stroll is a walk and a chase a run: the figure's steps get shorter and slower with its speed.
      figure.update(Math.min(Math.max(time - last, 0), 0.1), state.moving, false, Math.sqrt(Math.min((state.speed ?? 1.1) / MOVE_SPEED, 1)));
      last = time;
      // An archer draws while its prey is in its sights, and lets the arrow go as its attack begins.
      const draws = shoots && !!state.aim && state.attack === 0;
      if (draws !== aiming) figure.channel(draws ? 'bow' : null);
      aiming = draws;
      // A blow begins: the figure swings, or looses. A fresh hit taken: it flinches.
      if (state.attack > 0 && !attacking) figure.strike(shoots ? 'loose' : 'swing');
      attacking = state.attack > 0;
      if (state.hurt > hurtBefore + 0.4) figure.strike('flinch');
      hurtBefore = state.hurt;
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

/** The attack sounds that kinds of creatures have of their own; `cue` in src/audio.ts plays them. */
export type Voice = 'caw' | 'snarl' | 'spider' | 'spider-queen' | 'squeak' | 'bark' | 'grunt' | 'screech' | 'bellow' | 'wail' | 'squelch' | 'rat' | 'matron' | 'troll' | 'shriek' | 'bear' | 'twang' | 'snap' | 'chitter' | 'rustle' | 'hiss' | 'hiss-great' | 'clack' | 'clack-great' | 'pound' | 'monkey' | 'monkey-chief' | 'rattle';

export interface KindOf {
  name: string;
  health: number;
  hit: [number, number];
  speed: number;
  xp: number;
  /** What it may carry when it falls. */
  spoils: string;
  /**
   * What the keeper of a dungeon surely carries when it falls: one of these pieces, picked by chance, and a full
   * purse with it (Antonia, 2026-12-30: "a pretty big reward"). Without it a creature carries its `spoils` or nothing.
   */
  prizes?: string[];
  /** What a skinner gets from it, if anything. */
  pelt?: string;
  /** The cloth a tailor or a bandager takes off it, or the silk a tailor winds off a spider. */
  cloth?: string;
  /** It leaves a walker alone until it is struck. */
  tame?: boolean;
  /**
   * It neither walks nor strikes nor falls, whatever is done to it: a training dummy. A blow takes its health
   * down, which comes back by itself, and it never turns on anybody.
   */
  still?: boolean;
  /** It is only there while a quest hunts for it. */
  wakes?: boolean;
  /** How high its name floats, and how wide its shadow is. */
  tall: number;
  shadow: number;
  /** A strong one, meant for a party: its name shows in gold with a star. */
  elite?: boolean;
  /**
   * One of a band of people (Antonia, 2026-12-30: "people should mostly stay around in clusters of three. When you
   * aggro one, the others should also join"): under the sky they stand in groups, and when one of a group turns on
   * a walker the others of that group come along (`BAND` and `rally` in src/combat.ts). Because a group comes as
   * one, each of a band is a lesser fighter than someone who stands alone.
   */
  band?: boolean;
  /**
   * A camp's chief (Antonia, 2026-12-30: "towards the back of a camp, farthest away from civilization ... some kind
   * of a boss ... They, of course, drop extra loot. They're extra difficult"): the one of its kind, standing at the
   * far side of the camp its own camp entry is named after, as seen from where people live (`rear` in
   * src/combat.ts), and back only after `LYING.chief`. A chief is `elite` and carries `prizes`.
   */
  chief?: boolean;
  /** Its level, where the land it lives in does not say it. */
  level?: number;
  /**
   * How far from its prey it stops, from its own middle, in metres: a large body needs more room than the 1.45 m
   * that suit anything of a person's size, or its prey stands inside it. Blades and spells reach it by as much
   * more (`girth` in src/combat.ts).
   */
  reach?: number;
  /** It attacks from afar: how far its shots reach, in metres. It stops within that and shoots instead of closing in. */
  shoots?: number;
  /** It lives in water and never leaves it, and goes after nobody who is not in the water too. */
  swims?: boolean;
  /** A quest that wants this other kind beaten counts it as one of them: an archer of the robbers is a robber. */
  as?: string;
  /** The sound of its attack, where it has one of its own. Every animal is to have one; the others still share a growl. */
  voice?: Voice;
  make?: () => Beast;
}

/** Every creature beyond the glade and its cave. The older ones are listed in combat.ts with their own shapes. */
/** The robbers of the road: humans in dark, worn clothes, men and women, no two alike. */
/** The Magpies of the Sheaflands: thieves in black and white, as the bird they are named for. */
const MAGPIES: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 3, skin: 1, hair: 10, style: 6, beard: 1, tunic: 6 },
  { folk: 1, body: 0, calling: 3, skin: 2, hair: 8, style: 5, tunic: 7 },
  { folk: 1, body: 1, calling: 3, skin: 3, hair: 9, style: 2, tunic: 6 },
  { folk: 1, body: 0, calling: 1, skin: 0, hair: 11, style: 8, tunic: 6 },
  { folk: 1, body: 1, calling: 1, skin: 2, hair: 12, style: 7, beard: 2, tunic: 7 },
];
/** The brutes of the cellars: heavy bearded men, as broad as two. */
const BRUTES: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 1, skin: 6, hair: 1, style: 8, beard: 2, tunic: 6 },
  { folk: 1, body: 1, calling: 1, skin: 3, hair: 8, style: 6, beard: 3, tunic: 5 },
];

/**
 * What the Redtide crew wears, one outfit to each of its looks (Antonia, 2026-12-29: the pirates' outfits; "pirates
 * should be humans and trolls mostly"): the captain in his coat and hat, the others in the Blackwater vest, as
 * deckhands, in the buccaneer's coat. Their two bosuns are trolls (`pirate` in src/troll.ts).
 */
const REDTIDE_WEARS: Partial<Record<Slot, string>>[] = [
  { tunic: 'captain-coat', circlet: 'corsair-hat', leggings: 'striped-breeches', sash: 'corsair-sash', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'deckhand-shirt', circlet: 'deckhand-bandana', leggings: 'deckhand-breeches', sash: 'corsair-sash' },
  { tunic: 'buccaneer-coat', circlet: 'tricorn-hat', leggings: 'striped-breeches', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', circlet: 'eye-patch', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'deckhand-shirt', circlet: 'deckhand-bandana', leggings: 'striped-breeches', sash: 'corsair-sash' },
];
/**
 * What the wreckers of the Hold wear: dark, tarred, nothing red about them. Two in five carry a ship's lantern in
 * the free hand, the false light they work by.
 */
const WRECKER_WEARS: Partial<Record<Slot, string>>[] = [
  { tunic: 'blackwater-vest', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots', offhand: 'false-light' },
  { tunic: 'deckhand-shirt', circlet: 'eye-patch', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', circlet: 'tricorn-hat', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'leather-jerkin', circlet: 'blackwater-bandana', leggings: 'hide-leggings', boots: 'leather-boots', offhand: 'false-light' },
  { tunic: 'deckhand-shirt', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots' },
];
/**
 * What the Blacksail smugglers of the Tangle wear: dark and tarred like the wreckers, with no lantern in the hand,
 * since they work by a covered light.
 */
const BLACKSAIL_WEARS: Partial<Record<Slot, string>>[] = [
  { tunic: 'blackwater-vest', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', circlet: 'tricorn-hat', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'deckhand-shirt', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', circlet: 'eye-patch', leggings: 'striped-breeches', boots: 'leather-boots' },
  { tunic: 'leather-jerkin', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches', boots: 'leather-boots' },
];
/** The two bosuns, Hob and Nail, turn about: one under a red hat with a patch over his eye, the other under a black one. */
let bosuns = 0;
/** The Redtide crew: sea-burnt, in red and black. The first of them is their captain. */
const REDTIDE: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 1, skin: 3, hair: 1, style: 7, beard: 3, tunic: 4 },
  { folk: 1, body: 0, calling: 3, skin: 2, hair: 8, style: 5, tunic: 4 },
  { folk: 1, body: 1, calling: 3, skin: 4, hair: 3, style: 2, beard: 1, tunic: 6 },
  { folk: 1, body: 0, calling: 1, skin: 3, hair: 1, style: 8, tunic: 4 },
  { folk: 1, body: 1, calling: 1, skin: 1, hair: 6, style: 10, beard: 2, tunic: 6 },
  { folk: 1, body: 0, calling: 3, skin: 4, hair: 2, style: 3, tunic: 6 },
];
/** Two who fight alone: the champion of the Watch, and the Grey Factor in his grey coat. */
const DUELLISTS: Partial<Look>[] = [
  { folk: 0, body: 1, calling: 1, skin: 1, hair: 4, style: 7, beard: 1, tunic: 5 },
  { folk: 0, body: 1, calling: 3, skin: 0, hair: 6, style: 2, tunic: 6 },
];
/** A dwarf among the creatures: the players' figure set short and broad. */
const DWARF = { size: 0.78, wide: 1.22 };
/** The Night Shift of the Brightseam Mine: dwarves in miners' leather, a cloth over the hair against the dust. */
const NIGHT_SHIFT: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 1, skin: 1, hair: 9, style: 11, beard: 2, tunic: 6 },
  { folk: 1, body: 0, calling: 1, skin: 2, hair: 8, style: 7, tunic: 5 },
  { folk: 1, body: 1, calling: 1, skin: 3, hair: 13, style: 12, beard: 4, tunic: 6 },
  { folk: 1, body: 0, calling: 1, skin: 1, hair: 10, style: 3, tunic: 6 },
];
const NIGHT_WEARS: Partial<Record<Slot, string>>[] = [
  { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots', circlet: 'blackwater-bandana' },
  { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots' },
  { tunic: 'blackwater-vest', leggings: 'hide-leggings', boots: 'leather-boots', circlet: 'blackwater-bandana' },
  { tunic: 'huntsman-shirt', leggings: 'hide-leggings', boots: 'leather-boots' },
];

/** The Pennymen of the Drovers' Road: men and women in what a toll collector might wear, gone a little ragged. */
const PENNYMEN: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 1, skin: 2, hair: 3, style: 8, beard: 3, tunic: 4 },
  { folk: 1, body: 0, calling: 3, skin: 1, hair: 1, style: 3, tunic: 3 },
  { folk: 1, body: 1, calling: 3, skin: 4, hair: 8, style: 6, beard: 1, tunic: 4 },
  { folk: 1, body: 0, calling: 1, skin: 3, hair: 9, style: 5, tunic: 3 },
  { folk: 1, body: 1, calling: 1, skin: 1, hair: 1, style: 2, beard: 2, tunic: 3 },
];

const ROBBERS: Partial<Look>[] = [
  { folk: 1, body: 1, calling: 3, skin: 2, hair: 1, style: 6, beard: 1, tunic: 6 },
  { folk: 1, body: 0, calling: 3, skin: 1, hair: 8, style: 5, tunic: 5 },
  { folk: 1, body: 1, calling: 1, skin: 4, hair: 1, style: 8, beard: 2, tunic: 5 },
  { folk: 1, body: 0, calling: 3, skin: 3, hair: 3, style: 3, tunic: 6 },
  { folk: 1, body: 1, calling: 3, skin: 1, hair: 8, style: 2, beard: 3, tunic: 6 },
  { folk: 1, body: 0, calling: 1, skin: 2, hair: 1, style: 1, tunic: 5 },
];

export const BEASTS: Record<string, KindOf> = {
  wolf: { name: 'Dusk Wolf', health: 150, hit: [14, 20], speed: 5.2, xp: 46, spoils: 'wolf-fang', pelt: 'light-hide', tall: 1.5, shadow: 0.8, voice: 'bark', make: () => wolf({ coat: '#6a7684', belly: '#b9c0c6', eyes: '#ffe27a' }) },
  boar: { name: 'Bristle Boar', health: 190, hit: [16, 22], speed: 4.6, xp: 52, spoils: 'boar-meat', pelt: 'light-hide', tall: 1.4, shadow: 0.9, voice: 'grunt', make: () => boar({ coat: '#6a4a38', belly: '#8a6a52', eyes: '#ff8a3c' }) },
  stag: { name: 'Willow Stag', health: 120, hit: [8, 12], speed: 5.6, xp: 30, spoils: 'venison', pelt: 'light-hide', tame: true, tall: 2.2, shadow: 0.8, make: () => deer(true) },
  hare: { name: 'Meadow Hare', health: 40, hit: [2, 4], speed: 6, xp: 12, spoils: 'hare-meat', pelt: 'light-hide', tame: true, tall: 0.95, shadow: 0.35, voice: 'squeak', make: () => hare({ coat: '#b39a74', belly: '#ece2cc', skin: '#c99a90', eyes: '#3a2410', size: 1.2 }) },
  // The glade's own game: neither goes for a walker.
  deer: { name: 'Glade Deer', health: 70, hit: [3, 6], speed: 5.8, xp: 16, spoils: 'venison', pelt: 'light-hide', tame: true, tall: 1.9, shadow: 0.7, make: () => deer() },
  sabercat: { name: 'Dusk Sabercat', health: 130, hit: [8, 12], speed: 6, xp: 30, spoils: 'saber-fang', pelt: 'light-hide', tame: true, tall: 1.6, shadow: 0.85, voice: 'snarl', make: () => cat({ coat: '#db8e42', belly: '#ffebbe', eyes: '#ffe27a' }) },
  // A strong one of the Willow Road's woods, meant for a party: it lives alone in its hollow.
  troll: { name: 'Moss Troll', health: 640, hit: [24, 33], speed: 3.6, xp: 160, spoils: 'troll-tooth', tall: 3.0, shadow: 1.1, elite: true, voice: 'troll', make: () => troll({ hide: '#8f6e40', moss: '#5f8f42', eyes: '#ffd24a', size: 1.05 }) },
  // Bird-women of the Willow Road's western woods: they hold the air over their eyrie and stoop on whoever comes near.
  harpy: { name: 'Gale Harpy', health: 210, hit: [17, 24], speed: 5.6, xp: 58, spoils: 'harpy-feather', tall: 3.5, shadow: 0.6, voice: 'shriek', make: () => harpy({ plume: '#6c6696', breast: '#cdc1e2', skin: '#d6c9c0', eyes: '#ffc23a' }) },
  // The big animal of the Willow Road's western woods: slow to start and hard to stop.
  bear: { name: 'Dusk Bear', health: 300, hit: [20, 28], speed: 4.6, xp: 78, spoils: 'bear-claw', pelt: 'heavy-hide', tall: 2.1, shadow: 1.2, voice: 'bear', make: () => bear({ coat: '#8c7058', muzzle: '#c4ab8a', eyes: '#ffcf6a' }) },
  // In the pools by the road: it takes whoever wades or swims, and nobody on the bank.
  lurker: { name: 'Reed Lurker', health: 230, hit: [18, 25], speed: 4.8, xp: 60, spoils: 'lurker-scale', swims: true, tall: 1.0, shadow: 0.5, voice: 'snap', make: () => lurker({ back: '#55683a', belly: '#d3d1a6', eyes: '#ffd24a' }) },
  // Robbers with bows: they stand back and shoot, and count as robbers for whoever hunts those.
  archer: { name: 'Robber Archer', health: 115, hit: [11, 16], band: true, speed: 4.4, xp: 50, spoils: 'stolen-coin-purse', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'robber', voice: 'twang', make: () => humanoid(ROBBERS, 'bow', undefined, true) },
  robber: { name: 'Road Robber', health: 136, hit: [11, 17], band: true, speed: 4.4, xp: 50, spoils: 'stolen-coin-purse', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(ROBBERS, 'dagger') },
  mudling: { name: 'Mudling', health: 120, hit: [10, 16], speed: 3.2, xp: 36, spoils: 'river-clay', tall: 1.2, shadow: 0.7, make: mudling },
  crow: { name: 'Carrion Crow', health: 90, hit: [9, 14], speed: 5.8, xp: 30, spoils: 'crow-feather', tall: 2.2, shadow: 0.4, voice: 'caw', make: () => crow({ coat: '#343745', sheen: '#55608c', beak: '#4a4640', eyes: '#ff5a5a' }) },
  rat: { name: 'Cellar Rat', health: 210, hit: [16, 23], speed: 5.4, xp: 56, tame: true, spoils: 'rat-tail', pelt: 'light-hide', tall: 1.0, shadow: 0.6, voice: 'rat', make: () => rat({ coat: '#6a5c50', belly: '#9a8876', skin: '#b08880', eyes: '#ff5a5a' }) },
  sludge: { name: 'Cellar Sludge', health: 260, hit: [18, 25], speed: 3, xp: 62, spoils: 'sludge-drop', tall: 1.5, shadow: 0.9, voice: 'squelch', make: () => sludge({ slime: '#5a8a3e' }) },
  bat: { name: 'Vault Bat', health: 150, hit: [14, 20], speed: 6.2, xp: 48, spoils: 'bat-wing', tall: 2.5, shadow: 0.4, voice: 'screech', make: () => bat({ fur: '#6a5468', skin: '#4a3550', eyes: '#ffe27a' }) },
  brute: { name: 'Cellar Brute', health: 520, hit: [24, 32], speed: 3.8, xp: 120, spoils: 'brute-key', cloth: 'linen-scrap', tall: 2.9, shadow: 0.9, elite: true, voice: 'bellow', make: () => humanoid(BRUTES, 'mace', { size: 1.3, wide: 1.24 }) },
  matron: { name: 'The Cellar Matron', health: 1500, hit: [30, 40], speed: 4.2, xp: 420, spoils: 'matron-fang', pelt: 'heavy-hide', tall: 2.6, shadow: 1.8, elite: true, voice: 'matron', make: () => rat({ coat: '#4a3c3c', belly: '#8a6868', skin: '#a07474', eyes: '#ff3a5a', girth: 1.15, size: 2.4 }) },
  husk: { name: 'Barrow Husk', health: 320, hit: [20, 28], speed: 3.6, xp: 76, spoils: 'old-bone', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => undead({ skin: '#cfc8b4', cloth: '#3a3046', eyes: '#b98cff' }) },
  // The priest's trial: what is left when a place has been afraid for long enough. It is only there while its quest runs.
  snuffer: { name: 'The Snuffer', health: 620, hit: [15, 21], speed: 4.0, xp: 260, spoils: 'wisp-dust', wakes: true, tall: 2.3, shadow: 0.5, make: () => wisp('#3b2a66') },
  // The other callings' trials wake for their own quests as well: a mage's Echo, the Watch's champion and its
  // Oathbreaker for a warrior, the Grey Factor for a rogue.
  echo: { name: 'Your Echo', health: 900, hit: [22, 30], speed: 4.4, xp: 300, spoils: 'wisp-dust', wakes: true, tall: 2.3, shadow: 0.5, make: () => wisp('#8ff5e4') },
  champion: { name: 'Hadrik Two-Shields', health: 1100, hit: [24, 32], speed: 4.2, xp: 320, spoils: 'linen-scrap', wakes: true, tall: 2.3, shadow: 0.7, make: () => humanoid(DUELLISTS.slice(0, 1), 'sword', { size: 1.1, wide: 1.12 }) },
  oathbreaker: { name: 'The Oathbreaker', health: 1700, hit: [32, 42], speed: 3.8, xp: 520, spoils: 'warden-seal', wakes: true, elite: true, tall: 3.2, shadow: 0.9, make: () => undead({ skin: '#c8c0b0', cloth: '#3a4660', eyes: '#ffb347', size: 1.5 }) },
  factor: { name: 'The Grey Factor', health: 1000, hit: [24, 34], speed: 5, xp: 320, spoils: 'stolen-coin-purse', wakes: true, tall: 2.1, shadow: 0.6, make: () => humanoid(DUELLISTS.slice(1), 'dagger') },
  // Pirate Cove's island and the Drowned Stair under it. (Its crab and its monkey have shapes of their own, at the end.)
  parrot: { name: 'Scarlet Parrot', health: 120, hit: [6, 9], speed: 6, xp: 30, spoils: 'parrot-feather', tame: true, tall: 2.2, shadow: 0.4, voice: 'caw', make: () => crow({ coat: '#c8382c', sheen: '#2f6fc8', beak: '#e8c070', eyes: '#1a1a1a' }) },
  gull: { name: 'Harbour Gull', health: 110, hit: [5, 8], speed: 6, xp: 26, spoils: 'parrot-feather', tame: true, tall: 2.2, shadow: 0.4, voice: 'caw', make: () => crow({ coat: '#e8e8ee', sheen: '#9aa0b0', beak: '#e8b040', eyes: '#1a1a1a' }) },
  cutthroat: { name: 'Redtide Cutthroat', health: 305, hit: [18, 24], band: true, speed: 4.6, xp: 96, spoils: 'redtide-coin', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(REDTIDE, 'saber', undefined, false, REDTIDE_WEARS) },
  marksman: { name: 'Redtide Marksman', health: 240, hit: [17, 23], band: true, speed: 4.4, xp: 92, spoils: 'redtide-coin', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'cutthroat', voice: 'twang', make: () => humanoid(REDTIDE, 'bow', undefined, true, REDTIDE_WEARS) },
  bosun: { name: 'Redtide Bosun', health: 1100, hit: [34, 44], speed: 3.9, xp: 240, spoils: 'redtide-coin', cloth: 'linen-scrap', tall: 3.0, shadow: 1.1, elite: true, voice: 'bellow', make: () => troll({ hide: '#6f7f5e', moss: '#3f6352', eyes: '#ffd27a', size: 1.0, pirate: bosuns++ % 2 ? { hat: '#221f1f', sash: '#3d2a55' } : { hat: '#4a1f1e', sash: '#a8281f', patch: true } }) },
  saltscar: { name: 'Captain Mordane Saltscar', health: 3000, hit: [40, 54], speed: 4.2, xp: 900, spoils: 'redtide-coin', wakes: true, elite: true, tall: 2.6, shadow: 0.9, make: () => humanoid(REDTIDE.slice(0, 1), 'saber', { size: 1.18, wide: 1.1 }, false, REDTIDE_WEARS.slice(0, 1)) },
  panther: { name: 'Shade Panther', health: 400, hit: [26, 34], speed: 6.2, xp: 100, spoils: 'saber-fang', pelt: 'heavy-hide', tall: 1.6, shadow: 0.85, voice: 'snarl', make: () => cat({ coat: '#2c2a36', belly: '#4a4658', eyes: '#9fe8a0' }) },
  tidelurker: { name: 'Tide Lurker', health: 420, hit: [26, 34], speed: 4.8, xp: 104, spoils: 'lurker-scale', swims: true, tall: 1.0, shadow: 0.5, voice: 'snap', make: () => lurker({ back: '#3f6a6a', belly: '#d8e0c0', eyes: '#ffd24a' }) },
  drowned: { name: 'Drowned Deckhand', health: 460, hit: [28, 36], speed: 3.6, xp: 112, spoils: 'drowned-locket', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => undead({ skin: '#9fc8c0', cloth: '#2c4a50', eyes: '#7fe8d8' }) },
  brine: { name: 'Brine Sludge', health: 420, hit: [26, 34], speed: 3, xp: 104, spoils: 'sludge-drop', tall: 1.5, shadow: 0.9, voice: 'squelch', make: () => sludge({ slime: '#3f8a8a' }) },
  reefbat: { name: 'Reef Bat', health: 320, hit: [24, 31], speed: 6.2, xp: 96, spoils: 'bat-wing', tall: 2.5, shadow: 0.4, voice: 'screech', make: () => bat({ fur: '#4a5a68', skin: '#34485a', eyes: '#7fe8d8' }) },
  heroncaptain: { name: 'The Drowned Captain', health: 3400, hit: [42, 56], speed: 3.6, xp: 1000, spoils: 'black-pearl', wakes: true, elite: true, tall: 3.4, shadow: 1.1, make: () => undead({ skin: '#b0d8d0', cloth: '#1c3a44', eyes: '#ffb347', hood: true, size: 1.7 }) },
  wisp: { name: 'Grave Wisp', health: 240, hit: [22, 30], speed: 4.8, xp: 70, spoils: 'wisp-dust', tall: 2.0, shadow: 0.4, voice: 'wail', make: () => wisp('#9fd0ff') },
  crawler: { name: 'Root Crawler', health: 300, hit: [19, 27], speed: 4.2, xp: 72, spoils: 'heartroot', tall: 1.4, shadow: 0.8, make: crawler },
  warden: { name: 'Barrow Warden', health: 760, hit: [28, 38], speed: 3.6, xp: 170, spoils: 'warden-seal', tall: 3.0, shadow: 0.9, elite: true, make: () => undead({ skin: '#b8b0c8', cloth: '#2c2438', eyes: '#b98cff', hood: true, size: 1.4 }) },
  king: { name: 'The Hollow King', health: 2600, hit: [38, 52], speed: 3.4, xp: 800, spoils: 'hollow-crown', tall: 4.2, shadow: 1.4, elite: true, make: () => undead({ skin: '#d8d0e8', cloth: '#2a1838', eyes: '#ff5ad8', crown: true, size: 2.0 }) },
  crab: { name: 'Reef Crab', health: 360, hit: [22, 30], speed: 3.8, xp: 84, spoils: 'crab-claw', tall: 0.9, shadow: 0.8, make: () => crab({ shell: '#b5532f', belly: '#e9c9a0', claw: '#d9693a', eyes: '#1a1a1a' }) },
  monkey: { name: 'Palm Monkey', health: 300, hit: [20, 27], speed: 6, xp: 80, spoils: 'monkey-charm', tall: 1.1, shadow: 0.5, voice: 'monkey', make: () => monkey({ coat: '#7a5a3a', face: '#d9b48a', belly: '#c9a070', eyes: '#2a1a0a' }) },
  // The Sheaflands, where the humans set out: what eats the corn, what the Dimming has woken in the bad field, and
  // the thieves who call themselves the Magpies, above ground and in the cellars under the old granary.
  weevil: { name: 'Corn Weevil', health: 62, hit: [7, 11], speed: 3.8, xp: 24, spoils: 'weevil-shell', tame: true, tall: 0.95, shadow: 0.5, voice: 'chitter', make: () => weevil({ shell: '#7a5a2c', mark: '#d9c27a', legs: '#3a2a1a', eyes: '#ffd24a', size: 1.25 }) },
  fieldcrow: { name: 'Stubble Crow', health: 58, hit: [6, 10], speed: 5.6, xp: 22, spoils: 'crow-feather', tall: 2.0, shadow: 0.35, voice: 'caw', make: () => crow({ coat: '#2b2a30', sheen: '#6a6470', beak: '#c9a23a', eyes: '#ffe27a', size: 0.85 }) },
  hog: { name: 'Root Hog', health: 105, hit: [10, 15], speed: 4.4, xp: 34, spoils: 'boar-meat', pelt: 'light-hide', tame: true, tall: 1.2, shadow: 0.8, voice: 'grunt', make: () => boar({ coat: '#a8745c', belly: '#d2a58c', eyes: '#3a2410', size: 0.85 }) },
  strawman: { name: 'Straw Hollow', health: 125, hit: [13, 19], speed: 3.3, xp: 40, spoils: 'blighted-straw', tall: 2.4, shadow: 0.6, voice: 'rustle', make: () => strawHollow({ straw: '#b89a4e', coat: '#5a3a44', sack: '#a8997a', hat: '#3a2c24', eyes: '#b98cff' }) },
  cutpurse: { name: 'Magpie Cutpurse', health: 90, hit: [9, 13], band: true, speed: 4.4, xp: 38, spoils: 'magpie-feather-token', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(MAGPIES, 'dagger') },
  lookout: { name: 'Magpie Lookout', health: 76, hit: [8, 12], band: true, speed: 4.4, xp: 38, spoils: 'magpie-feather-token', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'cutpurse', voice: 'twang', make: () => humanoid(MAGPIES, 'bow', undefined, true) },
  mastiff: { name: 'Yard Mastiff', health: 120, hit: [13, 18], speed: 5.2, xp: 40, spoils: 'chewed-collar', pelt: 'light-hide', tall: 1.4, shadow: 0.8, voice: 'bark', make: () => wolf({ coat: '#5a4030', belly: '#a88a68', eyes: '#ffb04a', size: 0.92 }) },
  grainrat: { name: 'Grain Rat', health: 80, hit: [8, 12], speed: 5.2, xp: 26, tame: true, spoils: 'rat-tail', tall: 0.8, shadow: 0.45, voice: 'rat', make: () => rat({ coat: '#8a7450', belly: '#c9b48a', skin: '#c49a8c', eyes: '#2a1a10', girth: 1.3, size: 0.72 }) },
  bruiser: { name: 'Magpie Bruiser', health: 210, hit: [16, 23], band: true, speed: 3.9, xp: 62, spoils: 'magpie-feather-token', cloth: 'linen-scrap', tall: 2.4, shadow: 0.75, as: 'cutpurse', make: () => humanoid(MAGPIES.slice(2), 'mace', { size: 1.14, wide: 1.12 }) },
  // The field's own horror wakes for whoever comes to burn it, and the Magpies' queen holds court in the last cellar.
  harrowed: { name: 'The Harrowed One', health: 390, hit: [17, 24], speed: 3.5, xp: 150, spoils: 'blighted-straw', wakes: true, tall: 3.4, shadow: 0.9, voice: 'rustle', make: () => strawHollow({ straw: '#8d7f5a', coat: '#2e2238', sack: '#8a8498', hat: '#1c1620', eyes: '#d9a8ff', size: 1.45 }) },
  mothermagpie: { name: 'Mother Magpie', health: 540, hit: [20, 28], speed: 4.3, xp: 200, spoils: 'magpie-ring', cloth: 'linen-scrap', tall: 2.5, shadow: 0.8, elite: true, make: () => humanoid([{ folk: 1, body: 0, calling: 3, skin: 1, hair: 13, style: 4, tunic: 6 }], 'dagger', { size: 1.12, wide: 1.02 }) },
  // The Wreckers' Hold under the crag of Pirate Cove's island: a dungeon, where nothing comes back. Its crew all count
  // as wreckers for the quest that wants the place cleared; its four keepers each carry one piece of their own.
  wrecker: { name: 'Hold Wrecker', health: 520, hit: [30, 39], band: true, speed: 4.5, xp: 124, spoils: 'wreck-tally', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(REDTIDE, 'saber', undefined, false, WRECKER_WEARS) },
  wrecklookout: { name: 'Hold Lookout', health: 420, hit: [28, 36], band: true, speed: 4.4, xp: 120, spoils: 'wreck-tally', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'wrecker', voice: 'twang', make: () => humanoid(REDTIDE, 'bow', undefined, true, WRECKER_WEARS) },
  breaker: { name: 'Hull Breaker', health: 780, hit: [36, 46], band: true, speed: 3.9, xp: 170, spoils: 'wreck-tally', cloth: 'linen-scrap', tall: 2.5, shadow: 0.8, as: 'wrecker', make: () => humanoid(BRUTES, 'axe', { size: 1.16, wide: 1.2 }, false, WRECKER_WEARS.slice(1, 3)) },
  holdcrab: { name: 'Salvage Crab', health: 480, hit: [29, 37], speed: 3.8, xp: 116, spoils: 'crab-claw', tall: 1.0, shadow: 0.9, as: 'wrecker', make: () => crab({ shell: '#4f5a5c', belly: '#c9c2a8', claw: '#6f7f80', eyes: '#ffb347', size: 1.2 }) },
  tallymaster: { name: 'Quartermaster Dessa Crookfinger', health: 3600, hit: [42, 56], speed: 4.3, xp: 1000, spoils: 'wreck-tally', prizes: ['tallymaster-coat', 'ledger-chain'], elite: true, tall: 2.5, shadow: 0.85, make: () => humanoid([{ folk: 1, body: 0, calling: 3, skin: 2, hair: 13, style: 16, tunic: 6 }], 'saber', { size: 1.14, wide: 1.05 }, false, [{ tunic: 'captain-coat', circlet: 'tricorn-hat', leggings: 'blackwater-breeches', boots: 'leather-boots' }]) },
  ironshell: { name: 'Old Ironshell', health: 4400, hit: [46, 60], speed: 3.3, xp: 1100, spoils: 'crab-claw', prizes: ['ironshell-buckler', 'pincer-gauntlets', 'ironshell-greaves'], elite: true, tall: 2.6, shadow: 2.2, reach: 3.2, make: () => crab({ shell: '#39464a', belly: '#b9b29a', claw: '#8a9a9c', eyes: '#ff7a3a', size: 2.7 }) },
  deadeye: { name: 'Deadeye Kessa Thorn', health: 3200, hit: [44, 58], speed: 4.4, xp: 1100, spoils: 'wreck-tally', prizes: ['deadeye-tricorn', 'reefshot-bracers', 'false-light'], elite: true, shoots: 16, voice: 'twang', tall: 2.5, shadow: 0.8, make: () => humanoid([{ folk: 1, body: 0, calling: 3, skin: 4, hair: 9, style: 5, tunic: 6 }], 'bow', { size: 1.1, wide: 1 }, true, [{ tunic: 'buccaneer-coat', circlet: 'corsair-hat', leggings: 'striped-breeches', boots: 'leather-boots' }]) },
  wreckking: { name: 'Gorrum, the Wreck-King', health: 6200, hit: [52, 68], speed: 3.9, xp: 1800, spoils: 'wreck-tally', prizes: ['wreck-king-mantle', 'drowned-crown-ring'], elite: true, voice: 'bellow', tall: 4.3, shadow: 1.6, reach: 2.2, make: () => troll({ hide: '#59685a', moss: '#2f4a44', eyes: '#ffb347', size: 1.45, pirate: { hat: '#1b1a1c', sash: '#c79a3e', patch: true } }) },
  // The Howling Wilds, the jungle dungeon inland of Pirate Cove (Antonia's son, 2026-12-30: "ganz viele Affen ... ein
  // riesiger Gorilla ... Schlangen und ein paar Skorpione, gerne möglichst groß"). Its beasts all count as howlers for
  // the quest that wants the place cleared; its four keepers each carry a piece of their own.
  howler: { name: 'Howler Monkey', health: 420, hit: [26, 34], speed: 6, xp: 104, spoils: 'howler-tooth', tall: 1.3, shadow: 0.55, voice: 'monkey', make: () => monkey({ coat: '#3a2a22', face: '#b8805a', belly: '#8a6a4a', eyes: '#ffb347', size: 1.15 }) },
  viper: { name: 'Canopy Viper', health: 380, hit: [30, 40], speed: 4.4, xp: 104, spoils: 'viper-fang', tall: 1.4, shadow: 0.8, as: 'howler', voice: 'hiss', make: () => snake({ back: '#3f7a3a', belly: '#d8d49a', mark: '#1f3a22', eyes: '#ffd24a' }) },
  stinger: { name: 'Giant Scorpion', health: 520, hit: [30, 39], speed: 3.8, xp: 116, spoils: 'scorpion-sting', tall: 2.2, shadow: 1.3, reach: 2.4, as: 'howler', voice: 'clack', make: () => scorpion({ shell: '#5a3a22', belly: '#b08a5a', sting: '#ffb347', eyes: '#1a1a1a' }) },
  prowler: { name: 'Jungle Prowler', health: 440, hit: [28, 36], speed: 6.2, xp: 108, spoils: 'saber-fang', pelt: 'heavy-hide', tall: 1.6, shadow: 0.85, as: 'howler', voice: 'snarl', make: () => cat({ coat: '#8a6a2a', belly: '#d8c08a', eyes: '#9fe8a0' }) },
  coilmother: { name: 'Sissara, the Great Coil', health: 3200, hit: [40, 54], speed: 4, xp: 1000, spoils: 'viper-fang', prizes: ['coilskin-sash', 'serpent-eye'], elite: true, tall: 3.4, shadow: 1.8, reach: 3.4, voice: 'hiss-great', make: () => snake({ back: '#2f5a4a', belly: '#e8dca0', mark: '#c8a23a', eyes: '#ff7a3a', size: 2.6, hood: true }) },
  needletail: { name: 'Old Needletail', health: 3800, hit: [42, 56], speed: 3.4, xp: 1000, spoils: 'scorpion-sting', prizes: ['stingtail-dirk', 'chitin-greaves'], elite: true, tall: 4.8, shadow: 2.8, reach: 4.9, voice: 'clack-great', make: () => scorpion({ shell: '#4d3d5c', belly: '#8a7a9a', sting: '#9fe8a0', eyes: '#ff5a3a', size: 2.3 }) },
  okk: { name: 'Okk the Howler', health: 3000, hit: [40, 52], speed: 5.4, xp: 1000, spoils: 'howler-tooth', prizes: ['howler-mask', 'whitefur-mantle'], elite: true, tall: 2.7, shadow: 1.2, reach: 2.2, voice: 'monkey-chief', make: () => monkey({ coat: '#b8b0a0', face: '#c8905a', belly: '#e8e0d0', eyes: '#ff7a3a', size: 2.4 }) },
  thunderback: { name: 'Mogrul, the Thunderback', health: 6000, hit: [50, 66], speed: 4.2, xp: 1800, spoils: 'howler-tooth', prizes: ['thunderback-fists', 'silverback-signet'], elite: true, tall: 5, shadow: 2.2, reach: 3.2, voice: 'pound', make: () => gorilla({ coat: '#3d3941', saddle: '#c4c8cc', skin: '#4b4248', eyes: '#ffb347', size: 2.2 }) },
  // The chiefs of four camps (Antonia, 2026-12-30: "towards the back of a camp ... some kind of a boss"), added last so
  // every other creature keeps its number. Each is the one of its kind, strong (`elite`), and surely carries one of
  // its pieces and a purse. Names are proposals.
  tollhand: { name: 'Harl Tollhand', health: 520, hit: [22, 30], speed: 4.3, xp: 170, spoils: 'stolen-coin-purse', prizes: ['tollhand-gloves', 'strongbox-belt', 'tollhand-signet'], cloth: 'linen-scrap', elite: true, chief: true, tall: 2.5, shadow: 0.8, make: () => humanoid(ROBBERS.slice(2, 3), 'mace', { size: 1.16, wide: 1.12 }) },
  tatterear: { name: 'Old Tatter-Ear', health: 460, hit: [21, 29], speed: 5.4, xp: 150, spoils: 'wolf-fang', prizes: ['tatterear-pelt', 'packleader-fang', 'greypad-boots'], pelt: 'light-hide', elite: true, chief: true, tall: 2, shadow: 1.1, voice: 'bark', make: () => wolf({ coat: '#3f4650', belly: '#d8d4c8', eyes: '#ffb347', size: 1.05 }) },
  keelhauler: { name: 'Brack the Keelhauler', health: 1300, hit: [36, 48], speed: 4.4, xp: 330, spoils: 'redtide-coin', prizes: ['keelhauler-belt', 'brack-seaboots', 'deck-whistle'], cloth: 'linen-scrap', elite: true, chief: true, tall: 2.6, shadow: 0.9, make: () => humanoid(REDTIDE.slice(4, 5), 'saber', { size: 1.18, wide: 1.12 }, false, REDTIDE_WEARS.slice(3, 4)) },
  nightpelt: { name: 'Old Nightpelt', health: 1200, hit: [34, 46], speed: 6.4, xp: 300, spoils: 'saber-fang', prizes: ['nightpelt-mantle', 'shadehide-wraps', 'panther-eye'], pelt: 'heavy-hide', elite: true, chief: true, tall: 2.1, shadow: 1.2, voice: 'snarl', make: () => cat({ coat: '#17151e', belly: '#34303f', eyes: '#c8ff8a', size: 1.25 }) },
  // The Drovers' Road between the Sheaflands and Stagwall (Antonia, 2026-12-30: "there needs to be an entire thing
  // in between"), added last so every other creature keeps its number. Shapes there are already, in new coats; the
  // Pennymen, false tollmen at the old toll tower, are the players' figure and stand in groups. Names are proposals.
  heathwolf: { name: 'Heath Wolf', level: 7, health: 132, hit: [12, 17], speed: 5.2, xp: 42, spoils: 'wolf-fang', pelt: 'light-hide', tall: 1.5, shadow: 0.8, voice: 'bark', make: () => wolf({ coat: '#8a7a62', belly: '#c9bca0', eyes: '#ffd24a', size: 0.96 }) },
  sootboar: { name: 'Sootwood Boar', level: 7, health: 160, hit: [13, 19], speed: 4.5, xp: 46, spoils: 'boar-meat', pelt: 'light-hide', tame: true, tall: 1.4, shadow: 0.9, voice: 'grunt', make: () => boar({ coat: '#3a3430', belly: '#5a4e46', eyes: '#ffb04a', size: 0.95 }) },
  marshlight: { name: 'Marsh Light', level: 8, health: 150, hit: [15, 21], speed: 4.6, xp: 52, spoils: 'wisp-dust', tall: 2.0, shadow: 0.4, voice: 'wail', make: () => wisp('#b6f08a') },
  grithollow: { name: 'Grit Hollow', level: 9, health: 196, hit: [16, 22], speed: 3.3, xp: 60, spoils: 'blighted-straw', tall: 2.4, shadow: 0.6, voice: 'rustle', make: () => strawHollow({ straw: '#9a968a', coat: '#4a4850', sack: '#b4b0a4', hat: '#33313a', eyes: '#b98cff' }) },
  pennyman: { name: 'Pennyman', level: 8, health: 108, hit: [9, 13], band: true, speed: 4.4, xp: 46, spoils: 'stolen-coin-purse', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(PENNYMEN, 'mace') },
  pennybow: { name: 'Pennyman Bowman', level: 8, health: 90, hit: [8, 12], band: true, speed: 4.4, xp: 46, spoils: 'stolen-coin-purse', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'pennyman', voice: 'twang', make: () => humanoid(PENNYMEN, 'bow', undefined, true) },
  // A training dummy: stands in a city's yard, never strikes, never falls, and teaches whoever has leave to train there.
  dummy: { name: 'Training Dummy', level: 1, health: 400, hit: [0, 0], speed: 0, xp: 0, spoils: 'blighted-straw', tame: true, still: true, tall: 2.2, shadow: 0.5, voice: 'rustle', make: () => dummy({ wood: '#6a4a30', sack: '#c9b48a', band: '#7a2a1c' }) },
  farthing: { name: 'Old Farthing', level: 10, health: 600, hit: [20, 28], speed: 4.2, xp: 210, spoils: 'stolen-coin-purse', cloth: 'linen-scrap', tall: 2.6, shadow: 0.85, elite: true, make: () => humanoid([{ folk: 1, body: 1, calling: 1, skin: 3, hair: 3, style: 8, beard: 2, tunic: 4 }], 'mace', { size: 1.16, wide: 1.1 }) },
  // The wreck of the Grey Heron on Pirate Cove (src/belowdecks.ts; Antonia, 2026-12-30: "lets add a boss skeleton in
  // here with a good drop"): her bosun, who keeps his fire and his watch in her hold. Added last, so every other
  // creature keeps its number. Her captain and crew are the drowned of the Drowned Stair. Names are proposals.
  heronbosun: { name: 'Bosun Marrow, the Last Watch', health: 1800, hit: [38, 50], speed: 3.8, xp: 450, spoils: 'old-bone', prizes: ['last-watch-lantern', 'bosun-tricorn', 'heron-watch-ring'], elite: true, voice: 'rattle', tall: 3.1, shadow: 0.95, make: () => undead({ skin: '#d9d2bc', cloth: '#4a2622', eyes: '#ff9648', hat: true, size: 1.5 }) },
  // The Tangle, the mainland jungle behind Pirate Cove's Landward Gate (src/tangleplan.ts; Antonia, 2026-12-30:
  // "let's make more use of the rest of this land"), levels 22 to 25. Added after every other kind, so each keeps
  // its number. All shapes there were, in new coats; the Warden only stands while its quest hunts it, the
  // smugglers' captain is her camp's chief. Names are proposals.
  dunestinger: { name: 'Dune Scorpion', level: 24, health: 580, hit: [33, 42], speed: 3.8, xp: 128, spoils: 'chitin-plate', tall: 2.2, shadow: 1.3, reach: 2.4, voice: 'clack', make: () => scorpion({ shell: '#b08a52', belly: '#e0c890', sting: '#d8502a', eyes: '#1a1a1a' }) },
  poolviper: { name: 'Pool Viper', level: 23, health: 410, hit: [31, 41], speed: 4.4, xp: 112, spoils: 'venom-sac', tall: 1.4, shadow: 0.8, voice: 'hiss', make: () => snake({ back: '#2f6a70', belly: '#cfe0c8', mark: '#17363a', eyes: '#ffd24a' }) },
  glasslurker: { name: 'Glass Lurker', level: 23, health: 460, hit: [28, 36], speed: 4.8, xp: 112, spoils: 'lurker-scale', swims: true, tall: 1.0, shadow: 0.5, voice: 'snap', make: () => lurker({ back: '#4a7a8a', belly: '#e0e8d8', eyes: '#9fe8ff' }) },
  blacksail: { name: 'Blacksail Smuggler', level: 23, health: 330, hit: [20, 26], band: true, speed: 4.6, xp: 108, spoils: 'smugglers-token', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, make: () => humanoid(REDTIDE.slice(1), 'saber', undefined, false, BLACKSAIL_WEARS) },
  blacksailshot: { name: 'Blacksail Lookout', level: 23, health: 260, hit: [19, 25], band: true, speed: 4.4, xp: 104, spoils: 'smugglers-token', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, shoots: 14, as: 'blacksail', voice: 'twang', make: () => humanoid(REDTIDE.slice(1), 'bow', undefined, true, BLACKSAIL_WEARS) },
  vinehollow: { name: 'Vine Hollow', level: 25, health: 520, hit: [34, 44], speed: 3.4, xp: 132, spoils: 'dimmed-vine', tall: 2.4, shadow: 0.6, voice: 'rustle', make: () => strawHollow({ straw: '#4f7a3a', coat: '#2a3a26', sack: '#7a8a5a', hat: '#1f2a1c', eyes: '#b98cff' }) },
  mosswarden: { name: 'The Mossbound Warden', level: 25, health: 2600, hit: [44, 58], speed: 3.6, xp: 700, spoils: 'dimmed-vine', elite: true, wakes: true, tall: 3.6, shadow: 1.3, reach: 2, voice: 'troll', make: () => troll({ hide: '#8a8a7c', moss: '#3f7a3a', eyes: '#b98cff', size: 1.25 }) },
  screecher: { name: 'Scarlet Screecher', level: 22, health: 300, hit: [24, 31], speed: 6.2, xp: 100, spoils: 'bright-feather', tall: 2.2, shadow: 0.4, voice: 'caw', make: () => crow({ coat: '#c0392b', sheen: '#f2b632', beak: '#e8dcc0', eyes: '#1a1a1a' }) },
  howlscout: { name: 'Howler Scout', level: 22, health: 380, hit: [25, 33], speed: 6, xp: 100, spoils: 'howler-tooth', tall: 1.3, shadow: 0.55, voice: 'monkey', make: () => monkey({ coat: '#4a3326', face: '#c08a5e', belly: '#8a6a4a', eyes: '#ffb347', size: 1.1 }) },
  tanglecat: { name: 'Tangle Stalker', level: 24, health: 470, hit: [30, 39], speed: 6.3, xp: 124, spoils: 'saber-fang', pelt: 'heavy-hide', tall: 1.6, shadow: 0.85, voice: 'snarl', make: () => cat({ coat: '#2f4a2c', belly: '#9aa878', eyes: '#ffe08a' }) },
  blackwake: { name: 'Captain Nell Blackwake', level: 25, health: 1500, hit: [38, 50], speed: 4.4, xp: 380, spoils: 'smugglers-token', prizes: ['blackwake-coat', 'blackwake-cutlass', 'smugglers-compass'], cloth: 'linen-scrap', elite: true, chief: true, tall: 2.6, shadow: 0.9, make: () => humanoid(REDTIDE.slice(1, 2), 'saber', { size: 1.14, wide: 1.06 }, false, [{ tunic: 'captain-coat', circlet: 'corsair-hat', leggings: 'blackwater-breeches', boots: 'leather-boots' }]) },
  // The Whitestair and the Brightseam Mine (Antonia, 2026-12-30: "snow bears, snow hares, other snow animals ...
  // The mines should, of course, have rats ... and maybe bandits ... flickers of the evil creeping in"), added
  // last so every other creature keeps its number. Shapes there are already, in winter coats; the Night Shift
  // are dwarves, the players' figure set short and broad. Names are proposals.
  snowhare: { name: 'Snow Hare', health: 40, hit: [2, 4], speed: 6, xp: 14, spoils: 'hare-meat', pelt: 'light-hide', tame: true, tall: 0.95, shadow: 0.35, voice: 'squeak', make: () => hare({ coat: '#f2f4f7', belly: '#ffffff', skin: '#d9b0aa', eyes: '#2a1a10', size: 1.2 }) },
  icetusk: { name: 'Icetusk Boar', health: 105, hit: [10, 15], speed: 4.4, xp: 34, spoils: 'boar-meat', pelt: 'light-hide', tame: true, tall: 1.2, shadow: 0.8, voice: 'grunt', make: () => boar({ coat: '#c9ced4', belly: '#e9edf1', eyes: '#3a2410', size: 0.9 }) },
  fellstag: { name: 'Highland Stag', health: 80, hit: [4, 7], speed: 5.8, xp: 20, spoils: 'venison', pelt: 'light-hide', tame: true, tall: 1.9, shadow: 0.7, make: () => deer(true) },
  snowsaber: { name: 'Snow Sabercat', level: 5, health: 140, hit: [10, 14], speed: 6, xp: 44, spoils: 'saber-fang', pelt: 'light-hide', tame: true, tall: 1.6, shadow: 0.85, voice: 'snarl', make: () => cat({ coat: '#e4e8ee', belly: '#ffffff', eyes: '#9fd8ff' }) },
  snowbear: { name: 'Snow Bear', level: 5, health: 170, hit: [13, 19], speed: 4.4, xp: 52, spoils: 'bear-claw', pelt: 'heavy-hide', tall: 2.1, shadow: 1.2, voice: 'bear', make: () => bear({ coat: '#eef1f5', muzzle: '#cdd3db', eyes: '#2a1a10', size: 0.92 }) },
  rimewolf: { name: 'Rime Wolf', level: 4, health: 112, hit: [11, 16], speed: 5.2, xp: 40, spoils: 'wolf-fang', pelt: 'light-hide', tall: 1.5, shadow: 0.8, voice: 'bark', make: () => wolf({ coat: '#dfe5ec', belly: '#ffffff', eyes: '#9fd8ff', size: 0.94 }) },
  frostcrow: { name: 'Frost Crow', health: 58, hit: [6, 10], speed: 5.6, xp: 22, spoils: 'crow-feather', tall: 2.0, shadow: 0.35, voice: 'caw', make: () => crow({ coat: '#e6eaf0', sheen: '#aebccd', beak: '#3a3d44', eyes: '#ffe27a', size: 0.88 }) },
  rimehollow: { name: 'Rime Hollow', level: 5, health: 125, hit: [13, 19], speed: 3.3, xp: 42, spoils: 'grey-rime', tall: 2.4, shadow: 0.6, voice: 'rustle', make: () => strawHollow({ straw: '#cfe1f0', coat: '#3a3550', sack: '#e4ecf5', hat: '#2a2838', eyes: '#b98cff' }) },
  rimebound: { name: 'The Rimebound One', level: 6, health: 400, hit: [17, 24], speed: 3.5, xp: 160, spoils: 'grey-rime', wakes: true, tall: 3.4, shadow: 0.9, voice: 'rustle', make: () => strawHollow({ straw: '#b9cbe0', coat: '#28233a', sack: '#cfd8e6', hat: '#17141f', eyes: '#d9a8ff', size: 1.45 }) },
  seamrat: { name: 'Seam Rat', health: 80, hit: [8, 12], speed: 5.2, xp: 26, tame: true, spoils: 'rat-tail', tall: 0.8, shadow: 0.45, voice: 'rat', make: () => rat({ coat: '#5c5a62', belly: '#928e98', skin: '#b08880', eyes: '#ffd24a', girth: 1.25, size: 0.76 }) },
  shaftbat: { name: 'Shaft Bat', health: 70, hit: [7, 11], speed: 6, xp: 26, spoils: 'bat-wing', tall: 2.3, shadow: 0.35, voice: 'screech', make: () => bat({ fur: '#4c4852', skin: '#383240', eyes: '#ffd24a', size: 0.8 }) },
  pitlight: { name: 'Pit Light', level: 7, health: 120, hit: [12, 17], speed: 4.6, xp: 44, spoils: 'wisp-dust', tall: 2.0, shadow: 0.4, voice: 'wail', make: () => wisp('#c9b8ff') },
  nightdigger: { name: 'Night Shift Digger', health: 92, hit: [9, 13], band: true, speed: 4.2, xp: 40, spoils: 'gold-dust', cloth: 'linen-scrap', tall: 1.75, shadow: 0.6, make: () => humanoid(NIGHT_SHIFT, 'mace', DWARF, false, NIGHT_WEARS) },
  nightshot: { name: 'Night Shift Lookout', health: 78, hit: [8, 12], band: true, speed: 4.2, xp: 40, spoils: 'gold-dust', cloth: 'linen-scrap', tall: 1.75, shadow: 0.6, shoots: 12, as: 'nightdigger', voice: 'twang', make: () => humanoid(NIGHT_SHIFT, 'bow', DWARF, true, NIGHT_WEARS) },
  pennyweight: { name: 'Shift-Boss Dolf Pennyweight', health: 560, hit: [20, 28], speed: 4, xp: 210, spoils: 'gold-dust', cloth: 'linen-scrap', tall: 2.1, shadow: 0.85, elite: true, make: () => humanoid([{ folk: 1, body: 1, calling: 1, skin: 2, hair: 13, style: 12, beard: 2, tunic: 6 }], 'mace', { size: 0.9, wide: 1.3 }, false, [{ tunic: 'mail-hauberk', leggings: 'hide-leggings', boots: 'leather-boots' }]) },
  // Vinegloom, the dim land south of the Tangle, and the Sunken Watch under its old elven watch (src/gloomplan.ts;
  // Antonia, 2026-12-30: "On the outside, there are these harpies and orcs", "a cave with ghosts ... the spirits of
  // fallen elves or something that fights us"), levels 26 to 30. Added after every other kind, so each keeps its
  // number. Wolf, crow, the risen, harpy and light are shapes there were, in new coats; the orcs (src/orc.ts) and
  // the spirits (src/wraith.ts) are shapes of their own. The orcs stand in groups; their warchief is their camp's
  // chief; the pirates' captain keeps the last vault. Names are proposals.
  gloomwolf: { name: 'Ashpelt Wolf', level: 26, health: 540, hit: [34, 44], speed: 5.6, xp: 140, spoils: 'wolf-fang', pelt: 'heavy-hide', tall: 1.6, shadow: 0.85, voice: 'bark', make: () => wolf({ coat: '#4a4a4e', belly: '#8a8782', eyes: '#d8e0ff', size: 1.12 }) },
  gloomcrow: { name: 'Dusk Crow', level: 26, health: 380, hit: [28, 36], speed: 6.2, xp: 124, spoils: 'crow-feather', tall: 2.2, shadow: 0.4, voice: 'caw', make: () => crow({ coat: '#1f2026', sheen: '#3a4458', beak: '#6a665e', eyes: '#cfd8ff' }) },
  risen: { name: 'Risen Watchman', level: 27, health: 600, hit: [38, 48], speed: 3.7, xp: 150, spoils: 'old-bone', cloth: 'linen-scrap', tall: 2.1, shadow: 0.6, voice: 'rattle', make: () => undead({ skin: '#cfd2c8', cloth: '#2f4046', eyes: '#9fd4ff', hood: true }) },
  gloomharpy: { name: 'Tor Harpy', level: 27, health: 520, hit: [36, 46], speed: 5.8, xp: 150, spoils: 'harpy-feather', tall: 3.5, shadow: 0.6, voice: 'shriek', make: () => harpy({ plume: '#3c3a44', breast: '#8a8690', skin: '#b9b0aa', eyes: '#ffb347' }) },
  merelight: { name: 'Mere Light', level: 27, health: 430, hit: [36, 46], speed: 4.8, xp: 146, spoils: 'wisp-dust', tall: 2.0, shadow: 0.4, voice: 'wail', make: () => wisp('#8fc4ff') },
  cindertusk: { name: 'Cindertusk Raider', level: 28, health: 520, hit: [31, 40], band: true, speed: 4.4, xp: 156, spoils: 'notched-tusk', cloth: 'linen-scrap', tall: 2.5, shadow: 0.75, voice: 'grunt', make: () => orc({ skin: '#6f7a52', paint: '#8a2f24', eyes: '#ffb347', arms: 'axe' }) },
  cinderspear: { name: 'Cindertusk Spearthrower', level: 28, health: 430, hit: [29, 37], band: true, speed: 4.3, xp: 152, spoils: 'notched-tusk', cloth: 'linen-scrap', tall: 2.5, shadow: 0.75, shoots: 15, as: 'cindertusk', voice: 'grunt', make: () => orc({ skin: '#7a8058', paint: '#8a2f24', eyes: '#ffb347', arms: 'spear' }) },
  palewarden: { name: 'Warden of the Pale Watch', level: 29, health: 700, hit: [44, 56], speed: 4.2, xp: 172, spoils: 'watch-leaf', tall: 2.8, shadow: 0.45, reach: 1.8, voice: 'wail', make: () => wraith({ kind: 'warden', glow: '#9fd8ff' }) },
  gullcorsair: { name: 'Corsair of the Gilded Gull', level: 29, health: 680, hit: [45, 57], speed: 4.4, xp: 172, spoils: 'gull-doubloon', tall: 2.3, shadow: 0.45, voice: 'wail', make: () => wraith({ kind: 'corsair', glow: '#a4e8d4' }) },
  oakum: { name: 'Captain Oakum of the Gilded Gull', level: 30, health: 3600, hit: [54, 70], speed: 4.2, xp: 1000, spoils: 'gull-doubloon', prizes: ['oakum-coat', 'gilded-gull-cutlass', 'oakum-hat'], elite: true, tall: 3.8, shadow: 0.8, reach: 2.3, voice: 'bellow', make: () => wraith({ kind: 'captain', glow: '#a4e8d4', stone: '#ffb060', size: 1.5 }) },
  cinderchief: { name: 'Dromm, Warchief of the Cindertusks', level: 29, health: 2000, hit: [46, 60], speed: 4.2, xp: 520, spoils: 'notched-tusk', prizes: ['cinder-warbelt', 'dromm-maul', 'warchief-tusk-ring'], cloth: 'linen-scrap', elite: true, chief: true, tall: 3.1, shadow: 1.0, reach: 1.8, voice: 'bellow', make: () => orc({ skin: '#5f6a48', paint: '#c9a23a', eyes: '#ffb347', arms: 'maul', chief: true, size: 1.2 }) },
};

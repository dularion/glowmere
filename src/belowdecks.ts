import * as THREE from 'three';
import { BELOW, belowWide } from './belowplan.ts';
import { harbourThings, woodMaps } from './cove.ts';
import { hearthFire } from './hearth.ts';
import { heap, sack } from './sacks.ts';
import { seat } from './seats.ts';
import { paint } from './textures.ts';
import { seeded } from './townparts.ts';
import { gathering, mesh, rope, spar, timber, vec } from './wreck.ts';

/**
 * The Grey Heron from the inside (Antonia, 2026-12-30: "can we make the wreck a small cave? but dont make it look
 * like a cave, make it look like the inside of a ship, dark, small fire light"). It is laid out as a warren, so
 * walking, the camera and the map treat it as one, and built here with no rock in it: the hold of her fore part,
 * planked floor, her ribs up both sides, the deck beams low overhead, the feet of two masts, what is left of her
 * cargo. She lies heeled to port (`BELOW.heel`): her floor falls away to that side and the sea stands along it,
 * while whatever hangs, floats or burns stays level. The dark is the land's own air; the light is one small fire
 * that somebody keeps on her high side, and a little cold light where her side is stove in, which is the way out.
 *
 * The plan is src/belowplan.ts. `cx` is the land's middle in the world.
 */
export function belowDecks(cx: number, obstacles: { x: number; z: number; r: number }[]): { group: THREE.Group; tick(time: number): void } {
  const roll = seeded(5519);
  const group = new THREE.Group();
  group.position.x = cx;
  const [sin, cos] = [Math.sin(BELOW.heel), Math.cos(BELOW.heel)];
  /** A spot of hers (x along the keel, y up from her floor, z to port) as a spot of the land. */
  const lies = (x: number, y: number, z: number): THREE.Vector3 => vec(x, y * cos - z * sin, y * sin + z * cos);
  const heeled = new THREE.Matrix4().makeRotationX(BELOW.heel);
  const blocks = (x: number, z: number, r: number): void => void obstacles.push({ x: cx + x, z: z * cos, r });

  const flat = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
  const looks = {
    planks: new THREE.MeshStandardMaterial({ map: woodMaps().planks, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    timber: flat('#3b3029'),
    spar: new THREE.MeshStandardMaterial({ color: '#6b5947', roughness: 1 }),
    rope: new THREE.MeshStandardMaterial({ color: '#6a5a40', roughness: 1 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2f2d2c', roughness: 0.7, metalness: 0.45, flatShading: true }),
    sand: new THREE.MeshStandardMaterial({ color: '#c9b189', vertexColors: true, roughness: 1 }),
    stone: flat('#615c59'),
    char: flat('#1d1613'),
    blanket: flat('#6b322b'),
    canvas: new THREE.MeshStandardMaterial({ color: '#a39478', roughness: 1, side: THREE.DoubleSide }),
    ember: new THREE.MeshBasicMaterial({ color: '#ff7a24' }),
  };
  const parts = gathering<keyof typeof looks>(looks, ['planks', 'sand']);
  /** Adds a shape of hers: it heels over with her. `level` keeps it as it is: for what hangs, floats or burns. */
  const add = (look: keyof typeof looks, geometry: THREE.BufferGeometry, level = false): void => parts.add(look, geometry, level ? undefined : heeled);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry =>
    new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(x, y, z));

  // --- Her shell: floor, both sides, the deck overhead. Stations lie three quarters of a metre apart. ---
  const xs = Array.from({ length: Math.round((BELOW.aft - BELOW.bow) / 0.75) + 1 }, (_, i) => BELOW.bow + i * 0.75);
  const half = (x: number): number => Math.max(belowWide(x), 0.14);
  /** Her side from the floor up to the deck: how far it stands out from the floor's edge at each height. */
  const SIDE: [out: number, up: number][] = [[0, 0], [0.42, 0.75], [0.68, 1.7], [0.64, 2.6], [0.52, BELOW.deck]];
  const breached = (x: number): boolean => x > BELOW.breach[0] - 0.01 && x < BELOW.breach[1] + 0.01;
  const tone = (shade: number): [number, number, number] => { const t = shade * (0.86 + roll() * 0.28); return [t, t * 0.93, t * 0.84]; };
  for (const hand of [-1, 1]) {
    const [position, uv, colour, index]: number[][] = [[], [], [], []];
    for (const x of xs) for (const [out, up] of SIDE) {
      position.push(x, up, hand * (half(x) + out));
      uv.push(x / 3.6, (up + out) / 1.8);
      colour.push(...tone(up < 1 ? 0.3 : 0.46));
    }
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < SIDE.length - 1; k++) {
      // The breach: her port side is gone there, from the floor up to the last strakes under the deck.
      if (hand > 0 && breached(xs[i]) && breached(xs[i + 1]) && k < 3) continue;
      const [a, b] = [i * SIDE.length + k, (i + 1) * SIDE.length + k];
      index.push(...(hand > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1]));
    }
    add('planks', mesh(position, uv, colour, index));
  }
  const sheet = (y: number, reach: number, shade: (x: number, z: number) => number, up: boolean): THREE.BufferGeometry => {
    const strips = 8;
    const [position, uv, colour, index]: number[][] = [[], [], [], []];
    for (const x of xs) for (let c = 0; c <= strips; c++) {
      const z = (half(x) + reach) * ((c / strips) * 2 - 1);
      position.push(x, y, z);
      uv.push(x / 3.6, z / 1.2);
      colour.push(...tone(shade(x, z)));
    }
    for (let i = 0; i < xs.length - 1; i++) for (let c = 0; c < strips; c++) {
      const [a, b] = [i * (strips + 1) + c, (i + 1) * (strips + 1) + c];
      index.push(...(up ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1]));
    }
    return mesh(position, uv, colour, index);
  };
  // The floor is dark with wet where the sea stands on it, and grimed along the sides.
  const flooded = (z: number): boolean => -z * Math.tan(BELOW.heel) < BELOW.water + 0.05;
  add('planks', sheet(0, 0, (x, z) => (flooded(z) ? 0.26 : 0.42) * (1 - 0.3 * (Math.abs(z) / half(x)) ** 3), true));
  add('planks', sheet(BELOW.deck, 0.52, () => 0.3, false));
  // Aft she is shut off by the deck that fell in when her back broke: a wall of it, and its beams lying against it.
  const wide = half(BELOW.aft) + 0.7;
  add('planks', mesh([BELOW.aft, 0, -wide, BELOW.aft, 0, wide, BELOW.aft, BELOW.deck, wide, BELOW.aft, BELOW.deck, -wide], [0, 0, wide / 1.8, 0, wide / 1.8, 1.9, 0, 1.9], [0.24, 0.22, 0.2, 0.24, 0.22, 0.2, 0.2, 0.18, 0.16, 0.2, 0.18, 0.16], [0, 1, 2, 0, 2, 3]));
  for (const [z, lean, reach] of [[-3.1, 0.3, 2.6], [-1.2, -0.2, 1.9], [0.9, 0.5, 2.9], [2.8, -0.4, 2.2]]) add('timber', timber([[BELOW.aft - 0.25, BELOW.deck - 0.15, z], [BELOW.aft - reach * 0.5, BELOW.deck * 0.48, z + lean * 0.6], [BELOW.aft - reach, 0.12, z + lean]], 0.14));
  for (const [z, long, turn] of [[-2.2, 1.5, 0.5], [0.2, 1.1, -0.35], [1.9, 1.7, 0.25], [3.4, 0.9, -0.6]]) add('planks', box(0.07, long, 0.3, BELOW.aft - 0.5 - Math.abs(turn) * 0.5, BELOW.deck - long / 2 - 0.05, z, [0, 0, turn]));
  add('sand', heap(1.5, 3.6, 0.8, 5).translate(BELOW.aft - 0.9, 0, 0.5));

  // --- Her bones: a rib up each side at every station, two stringers along them, the beams and carlings of the deck. ---
  for (const x of xs.slice(2, -1)) for (const hand of [-1, 1]) {
    if (hand > 0 && x > BELOW.breach[0] + 0.01 && x < BELOW.breach[1] - 0.01) continue;
    add('timber', timber(SIDE.map(([out, up]): [number, number, number] => [x, up, hand * (half(x) + out - 0.07)]), 0.075));
  }
  for (const hand of [-1, 1]) for (const k of [1, 2]) {
    const run = (stations: number[]): void => { if (stations.length > 1) add('timber', timber(stations.map((x): [number, number, number] => [x, SIDE[k][1], hand * (half(x) + SIDE[k][0] - 0.13)]), 0.06)); };
    const along = xs.slice(3).filter((_x, i) => i % 2 === 0);
    if (hand < 0) run(along);
    else { run(along.filter((x) => x <= BELOW.breach[0])); run(along.filter((x) => x >= BELOW.breach[1])); }
  }
  for (let x = BELOW.bow + 2; x < BELOW.aft - 0.2; x += 1.5) {
    add('timber', box(0.2, 0.26, (half(x) + 0.5) * 2, x, BELOW.deck - 0.13, 0));
    for (const hand of [-1, 1]) add('timber', box(0.12, 0.7, 0.12, x, BELOW.deck - 0.4, hand * (half(x) + 0.26), [hand * 0.75, 0, 0]));
  }
  for (const z of [-1.25, 1.25]) add('timber', box(BELOW.aft + 11, 0.16, 0.16, (BELOW.aft - 11) / 2, BELOW.deck - 0.3, z));
  add('timber', timber([[BELOW.bow - 0.02, 0, 0], [BELOW.bow - 0.02, BELOW.deck, 0]], 0.2));
  // The feet of her masts go down through the hold: the mainmast amidships, the foremast forward.
  for (const [x, thick] of [[3.2, 0.36], [-7, 0.3]]) {
    add('spar', spar(vec(x, 0, 0), vec(x, BELOW.deck, 0), thick, thick * 0.94, 9));
    add('timber', box(1.0, 0.18, 1.0, x, BELOW.deck - 0.1, 0));
    add('timber', box(0.9, 0.2, 0.9, x, 0.1, 0));
    blocks(x, 0, thick + 0.16);
  }

  // --- The breach: broken plank ends and snapped ribs round it, the sand the sea has carried in, and the night outside. ---
  const [from, to] = BELOW.breach;
  const mid = (from + to) / 2;
  for (const [edge, way] of [[from, 1], [to, -1]]) for (const [up, long, bend] of [[0.45, 0.5, 0.2], [1.05, 0.95, 0.35], [1.62, 0.3, 0.1], [2.25, 0.7, 0.3]]) {
    const out = half(edge) + (up < 0.75 ? 0.42 * (up / 0.75) : 0.42 + 0.26 * Math.min((up - 0.75) / 0.95, 1));
    add('planks', box(long, 0.27, 0.06, edge + (way * long) / 2, up, out + bend * 0.2, [0, -way * bend, 0]));
  }
  for (const [x, high] of [[from + 0.75, 0.9], [mid, 0.5], [to - 0.75, 1.2]]) {
    add('timber', timber([[x, 0, half(x) - 0.07], [x, high * 0.6, half(x) + 0.26], [x, high, half(x) + 0.42]], 0.075));
    add('timber', timber([[x, BELOW.deck, half(x) + 0.45], [x, BELOW.deck - 0.5, half(x) + 0.56]], 0.075));
  }
  add('sand', heap(2.3, 2.7, 0.72, 31).translate(mid, 0, half(mid) + 0.3));
  // Outside it is night over the sea: a hollow of sky and water round the hole, level whatever she does.
  const outside = lies(mid, 1.5, half(mid) + 1.7);
  const night = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 6, 5.4, 18, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshBasicMaterial({ fog: false, side: THREE.BackSide, map: paint([8, 128], '#0a1018', (pen) => {
      const sky = pen.createLinearGradient(0, 0, 0, 128);
      for (const [stop, colour] of [[0, '#16213d'], [0.4, '#3d4f78'], [0.52, '#7a8fb0'], [0.56, '#22384f'], [1, '#0a121c']] as const) sky.addColorStop(stop, colour);
      pen.fillStyle = sky;
      pen.fillRect(0, 0, 8, 128);
    }) }),
  );
  night.position.copy(outside);
  const moonlight = new THREE.PointLight('#9db8ff', 2.2, 10, 2);
  moonlight.position.copy(lies(mid, 1.9, half(mid) + 1.1));

  // --- The sea in her: a level sheet along the low side, and two barrels afloat in it. ---
  const shallow = -BELOW.water / Math.tan(BELOW.heel) - 0.12;
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(BELOW.aft - BELOW.bow, 8 - shallow).rotateX(-Math.PI / 2).translate((BELOW.aft + BELOW.bow) / 2, BELOW.water, (8 + shallow) / 2),
    new THREE.MeshStandardMaterial({ color: '#0b181d', roughness: 0.34, metalness: 0.2, transparent: true, opacity: 0.84 }),
  );
  const afloat = harbourThings();
  for (const [x, z, lying] of [[5.3, 3.5, 1.2], [-6.4, 3.1, 0.4]]) {
    afloat.barrel(x, BELOW.water - 0.42, z, lying);
    blocks(x, z / cos, 0.65);
  }

  // --- What is left of her cargo, standing on her floor as she heeled: crates, barrels and sacks aft, the cable forward.
  // Her bows are kept clear: the bosun walks his watch there (`CAMPS_HERON` in src/lands.ts). ---
  const cargo = harbourThings();
  for (const [x, z, size, y, turn] of [[6.4, -2.7, 0.9, 0, 0.2], [7.4, -3.1, 0.8, 0, 0.9], [6.8, -2.8, 0.7, 0.86, 0.5], [8.4, -2.0, 0.75, 0, 0.1], [8.7, -3.1, 0.9, 0, 1.3], [-8.5, -2.9, 0.8, 0, 0.7]]) cargo.crate(x, y, z, size, turn);
  for (const [x, z, lying] of [[8.6, -0.5, 0], [8.9, 0.6, 0], [4.7, -3.6, 0], [5.9, -3.5, 0.3]]) cargo.barrel(x, 0, z, lying);
  for (const [x, z, r] of [[7.2, -2.8, 1.5], [8.6, -2.5, 1.1], [8.7, 0, 0.95], [5.2, -3.6, 1.0], [-8.5, -2.9, 0.7]]) blocks(x, z, r);
  const heeling = new THREE.Group();
  heeling.rotation.x = BELOW.heel;
  heeling.add(cargo.build());
  for (const [n, [x, z, turn, tip]] of ([[2.3, -3.3, 0.4, 0], [3.0, -3.75, 1.9, 0], [3.7, -3.0, 3.1, 0], [1.6, -3.6, 0.8, 1.2]] as const).entries()) {
    const one = sack('plain', n + 3);
    one.position.set(x, tip ? 0.3 : 0, z);
    one.rotation.set(0, turn, tip);
    heeling.add(one);
  }
  blocks(2.7, -3.4, 1.25);
  for (let k = 0; k < 4; k++) add('rope', new THREE.TorusGeometry(0.56 - k * 0.03, 0.075, 5, 14).rotateX(Math.PI / 2).translate(-12.5, 0.08 + k * 0.14, 0.1));
  // A ladder up to a hatch that is battened down, its upper rungs gone.
  for (const z of [-1.0, -0.45]) add('timber', timber([[4.75, 0, z], [4.15, BELOW.deck - 0.1, z]], 0.05));
  for (let k = 1; k < 6; k++) add('timber', box(0.05, 0.05, 0.6, 4.75 - (0.6 * k * 0.42) / (BELOW.deck - 0.1), k * 0.42, -0.725));
  blocks(4.5, -0.72, 0.5);

  // --- Somebody shelters here. A small fire on a bed of sand and ballast stones, level on her slanting floor; a bedroll, a crate to sit on, a pot. ---
  const [fx, fz] = BELOW.fire;
  const hearth = lies(fx, 0, fz);
  add('sand', heap(0.95, 0.95, 0.2, 7).translate(hearth.x, hearth.y - 0.06, hearth.z), true);
  for (let i = 0; i < 7; i++) add('stone', new THREE.DodecahedronGeometry(0.13 + (i % 3) * 0.02, 0).scale(1, 0.7, 1).rotateY(i).translate(hearth.x + Math.sin(i * 0.9) * 0.52, hearth.y + 0.14, hearth.z + Math.cos(i * 0.9) * 0.52), true);
  for (const turn of [0.3, 1.5, 2.6]) add('char', new THREE.CylinderGeometry(0.06, 0.075, 0.78, 6).rotateZ(Math.PI / 2 - 0.14).rotateY(turn).translate(hearth.x, hearth.y + 0.22, hearth.z), true);
  add('ember', new THREE.SphereGeometry(0.2, 8, 5).scale(1, 0.35, 1).translate(hearth.x, hearth.y + 0.17, hearth.z), true);
  // The flames are the inn's own, made small: in their own measure they burn in a row a little before the middle.
  const fire = hearthFire();
  const small = 0.3;
  fire.group.scale.setScalar(small);
  fire.group.position.set(hearth.x, hearth.y + 0.26 - 0.58 * small, hearth.z - 1.7 * small);
  const firelight = new THREE.PointLight('#ff9648', 12, 15, 2);
  firelight.position.set(hearth.x, hearth.y + 0.8, hearth.z);
  blocks(fx, fz, 0.8);
  add('iron', new THREE.CylinderGeometry(0.2, 0.15, 0.24, 8).translate(hearth.x + 0.82, hearth.y + 0.2, hearth.z - 0.35), true);
  add('iron', new THREE.TorusGeometry(0.17, 0.018, 4, 10, Math.PI).translate(hearth.x + 0.82, hearth.y + 0.32, hearth.z - 0.35), true);
  add('blanket', box(1.9, 0.07, 0.75, -6.0, 0.04, -3.05, [0, 0.12, 0]));
  add('blanket', new THREE.CylinderGeometry(0.13, 0.13, 0.7, 7).rotateX(Math.PI / 2).translate(-6.85, 0.14, -3.15));
  add('canvas', box(0.9, 0.05, 0.6, -5.7, 0.1, -3.0, [0, 0.3, 0]));
  cargo.crate(-2.9, 0, -2.5, 0.6, 0.3);
  const sits = lies(-2.9, 0, -2.5);
  seat({ x: cx + sits.x, z: sits.z, ry: Math.atan2(fx - -2.9, fz - -2.5), top: 0.6, wide: 0.6, deep: 0.6, back: 0, sides: 1 });

  // --- What hangs, hangs straight down, and so shows how far over she lies: a dark lantern, hooks on ropes, a hammock. ---
  const plumb = vec(0, -1, 0);
  const lamp = lies(-1, BELOW.deck - 0.26, -0.4);
  add('rope', rope(lamp, lamp.clone().addScaledVector(plumb, 0.45), plumb), true);
  add('iron', new THREE.CylinderGeometry(0.1, 0.12, 0.26, 6).translate(lamp.x, lamp.y - 0.6, lamp.z), true);
  add('iron', new THREE.ConeGeometry(0.16, 0.12, 6).translate(lamp.x, lamp.y - 0.42, lamp.z), true);
  for (const [x, z, long] of [[2, 1.5, 1.3], [-6, 0.8, 0.9], [6.5, -0.5, 1.1], [-3.4, 2.6, 0.7]]) {
    const hook = lies(x, BELOW.deck - 0.26, z);
    add('rope', rope(hook, hook.clone().addScaledVector(plumb, long), plumb), true);
    add('iron', new THREE.TorusGeometry(0.07, 0.016, 4, 8, Math.PI * 1.4).translate(hook.x, hook.y - long - 0.06, hook.z), true);
  }
  const [head, foot] = [lies(6.1, 2.35, -(half(6.1) + 0.55)), lies(8.0, 2.95, -1.4)];
  const across = vec(0, 1, 0).cross(foot.clone().sub(head)).normalize();
  const [position, uv, colour, index]: number[][] = [[], [], [], []];
  for (let r = 0; r <= 10; r++) for (let c = 0; c <= 3; c++) {
    const [t, v] = [r / 10, c / 3 - 0.5];
    const spot = head.clone().lerp(foot, t).addScaledVector(plumb, 0.55 * 4 * t * (1 - t) - Math.abs(v) * 0.26 * Math.sin(Math.PI * t)).addScaledVector(across, v * 0.72 * (0.12 + 0.88 * Math.sin(Math.PI * t)));
    position.push(spot.x, spot.y, spot.z);
    uv.push(t, v + 0.5);
    colour.push(1, 1, 1);
    if (r < 10 && c < 3) index.push(r * 4 + c, r * 4 + c + 1, (r + 1) * 4 + c, (r + 1) * 4 + c, r * 4 + c + 1, (r + 1) * 4 + c + 1);
  }
  add('canvas', mesh(position, uv, colour, index), true);

  group.add(parts.build(), heeling, afloat.build(), sea, night, fire.group, firelight, moonlight);
  return {
    group,
    tick(time) {
      fire.tick(time);
      // A small fire breathes: its light is never still.
      firelight.intensity = 11.5 + 1.7 * Math.sin(time * 9.7) + 1.1 * Math.sin(time * 17.3 + 1) + 0.9 * Math.sin(time * 4.1);
    },
  };
}

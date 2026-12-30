import * as THREE from 'three';
import { plankHouse } from './cove.ts';
import { CINDER, CROSS, DOOR_OUT, GLOOM_GATE, GLOOM_HOUSES, GLOOM_IN, GLOOM_REACH, GULLS, HOLT_GATE, STAVEHOLT, WATCH, WATCH_DOOR, palisadeAt, rowStones, torRocks } from './gloomplan.ts';
import { horizon } from './horizon.ts';
import { HEDGE, Heap, oldRoadGate, oldRoadThicket, pier, pointedArch } from './oldroad.ts';
import { fallenColumn } from './standingstones.ts';
import { boat } from './tanglethings.ts';
import type { Warren } from './warren.ts';

/**
 * What stands in Vinegloom beyond the small things of its plan (src/gloomplan.ts): the palisade of Staveholt with
 * its gate, watch stands and torches, the village's plank houses with their lit windows, the pale stones of the
 * Old Rows, the harpies' rocks and nests, the orcs' hide tents in the burnt farm, what the Gilded Gull's landing
 * party left, the Pale Watch on its hill and the doorway under it, the broken arch in the north, and dark
 * mountains beyond. The land has no lamps of its own: its lights are the village's windows and fires, the orcs'
 * fire, and the cold light under the hill. Everything is built in the land's own coordinates and moved to where
 * the land lies. `furnishSunken` furnishes the vaults under the Watch when somebody first goes in.
 */

const flat = (colour: string, more: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true, ...more });

interface Kit {
  stone: THREE.MeshStandardMaterial;
  obstacles: { x: number; z: number; r: number }[];
  occluder(thing: THREE.Object3D, x: number, z: number, r: number, more?: { x: number; z: number; r: number }[]): void;
}

/** A round fire of a few tongues that are never still, with its light. `tick` moves both. */
function campfire(size: number, colour: string, bright: number, reach: number): { group: THREE.Group; tick(time: number): void } {
  const group = new THREE.Group();
  const tongues = [0, 1, 2, 3, 4].map((i) => {
    const tongue = new THREE.Mesh(
      new THREE.ConeGeometry(0.2 - i * 0.022, 0.9 - i * 0.1, 6).translate(0, 0.45 - i * 0.05, 0),
      new THREE.MeshBasicMaterial({ color: i < 2 ? '#ff7a2a' : i < 4 ? '#ffae45' : '#ffe08a', transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    tongue.position.set(Math.sin(i * 2.4) * 0.16 * (i < 4 ? 1 : 0), 0.1, Math.cos(i * 2.4) * 0.16 * (i < 4 ? 1 : 0));
    group.add(tongue);
    return tongue;
  });
  const light = new THREE.PointLight(colour, bright, reach, 2);
  light.position.y = 1.1;
  group.add(light);
  group.scale.setScalar(size);
  return {
    group,
    tick(time) {
      tongues.forEach((tongue, i) => {
        const beat = Math.sin(time * (7 + i * 1.7) + i * 2.1);
        tongue.scale.set(1 + beat * 0.12, 1 + Math.sin(time * (9.3 + i) + i) * 0.22, 1 - beat * 0.1);
        tongue.rotation.z = Math.sin(time * 3.1 + i * 1.9) * 0.14;
      });
      light.intensity = bright * (0.84 + 0.1 * Math.sin(time * 9.7) + 0.06 * Math.sin(time * 17.3 + 1));
    },
  };
}

/** A watch stand behind the palisade: a floor on four posts a head above the points of the logs, a rail, a ladder, a roof of boards. */
function watchStand(heap: Heap, wood: THREE.Material, dark: THREE.Material): void {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) heap.add(new THREE.CylinderGeometry(0.11, 0.14, 5.5, 6), dark, x, 2.75, z, [x * 0.03, 0, -z * 0.03]);
  heap.add(new THREE.BoxGeometry(2.6, 0.12, 2.6), wood, 0, 3.3, 0);
  for (const [x, z, long] of [[0, 1.25, 1], [1.25, 0, 0], [-1.25, 0, 0]]) heap.add(new THREE.BoxGeometry(long ? 2.6 : 0.08, 0.08, long ? 0.08 : 2.6), wood, x, 4.15, z);
  // The roof leans to the land side, so the rain runs off behind.
  heap.add(new THREE.BoxGeometry(3, 0.1, 3), dark, 0, 5.55, 0, [-0.16, 0, 0]);
  // The ladder stands at the back.
  for (const x of [-0.3, 0.3]) heap.add(new THREE.BoxGeometry(0.07, 3.5, 0.07), wood, x, 1.7, -1.55, [0.13, 0, 0]);
  for (let step = 0; step < 7; step++) heap.add(new THREE.BoxGeometry(0.6, 0.05, 0.06), wood, 0, 0.35 + step * 0.45, -1.76 + step * 0.06);
}

/** An orc tent: hides laid over a ring of poles that cross at the top, a dark way in, a band of red paint round its foot. */
function hideTent(heap: Heap, hides: THREE.Material[], pole: THREE.Material, paint: THREE.Material, dark: THREE.Material, seed: number): void {
  heap.add(new THREE.ConeGeometry(2.3, 3.3, 7, 1, true), hides[seed % hides.length], 0, 1.65, 0, [0, seed * 0.9, 0]);
  heap.add(new THREE.ConeGeometry(2.34, 0.5, 7, 1, true), paint, 0, 0.26, 0, [0, seed * 0.9, 0], [1, 1, 1]);
  for (let i = 0; i < 4; i++) heap.add(new THREE.CylinderGeometry(0.045, 0.06, 4.6, 5), pole, Math.sin(i * 1.57 + seed) * 0.35, 2.3, Math.cos(i * 1.57 + seed) * 0.35, [Math.cos(i * 1.57 + seed) * 0.5, 0, -Math.sin(i * 1.57 + seed) * 0.5]);
  heap.add(new THREE.ConeGeometry(0.8, 1.9, 3, 1, true), dark, 0, 0.95, 1.72, [-0.42, Math.PI / 6, 0], [1, 1, 0.3]);
}

/**
 * Builds the land's own things. `cx` is where the land's middle lies in the world, `high` the ground's height in
 * the land's own coordinates. What a walker cannot pass goes to `obstacles`, what may stand between the camera and
 * the walker to `occluder`; `rails` are the lines of the palisade that nobody steps over.
 */
export function gloomThings(cx: number, high: (x: number, z: number) => number, kit: Kit): { group: THREE.Group; rails: { ax: number; az: number; bx: number; bz: number }[]; tick(time: number): void } {
  const group = new THREE.Group();
  const rails: { ax: number; az: number; bx: number; bz: number }[] = [];
  const fires: ((time: number) => void)[] = [];
  const put = <T extends THREE.Object3D>(thing: T, x: number, z: number, turn = 0, lift = 0): T => {
    thing.position.set(cx + x, high(x, z) + lift, z);
    thing.rotation.y = turn;
    group.add(thing);
    return thing;
  };
  const stood = (x: number, z: number, r: number): void => void kit.obstacles.push({ x: cx + x, z, r });
  const [bark, plank, dark, iron] = [flat('#4a3a2c'), flat('#6e5a42'), flat('#2e2620'), flat('#33312f')];
  const pale = kit.stone.clone();
  pale.color.set('#b4b2a8');
  const dummy = new THREE.Object3D();

  // The palisade of Staveholt: pointed logs shoulder to shoulder all round the village, with one gap in the east.
  // It stands in six stretches, so that only the stretch between the camera and the walker fades.
  const STRETCHES = 6;
  const logs: { x: number; z: number; tall: number; turn: number }[][] = Array.from({ length: STRETCHES }, () => []);
  let run: { x: number; z: number }[] = [];
  const rail = (): void => {
    if (run.length > 1) rails.push({ ax: cx + run[0].x, az: run[0].z, bx: cx + run[run.length - 1].x, bz: run[run.length - 1].z });
    run = run.slice(-1);
  };
  for (let turn = 0; turn < Math.PI * 2; ) {
    const out = palisadeAt(turn);
    const [x, z] = [STAVEHOLT.x + Math.sin(turn) * out, STAVEHOLT.z + Math.cos(turn) * out];
    if (Math.hypot(x - HOLT_GATE.x, z - HOLT_GATE.z) > HOLT_GATE.half + 0.3) {
      logs[Math.min(Math.floor((turn / (Math.PI * 2)) * STRETCHES), STRETCHES - 1)].push({ x, z, tall: 3.55 + 0.4 * Math.sin(turn * 23) + 0.22 * Math.sin(turn * 61), turn });
      run.push({ x, z });
      if (run.length >= 7) rail();
    } else {
      rail();
      run = [];
    }
    turn += 0.6 / out;
  }
  rail();
  for (const stretch of logs) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.31, 1, 6).translate(0, 0.5, 0), bark, stretch.length);
    const points = new THREE.InstancedMesh(new THREE.ConeGeometry(0.27, 0.62, 6).translate(0, 0.31, 0), bark, stretch.length);
    stretch.forEach((log, i) => {
      const foot = high(log.x, log.z) - 0.6;
      dummy.position.set(cx + log.x, foot, log.z);
      dummy.rotation.set(Math.sin(log.turn * 31) * 0.04, log.turn * 5, Math.cos(log.turn * 37) * 0.04);
      dummy.scale.set(1, log.tall + 0.6, 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y = foot + log.tall + 0.6;
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      points.setMatrixAt(i, dummy.matrix);
    });
    const piece = new THREE.Group();
    piece.add(trunks, points);
    group.add(piece);
    const rings = stretch.filter((_, i) => i % 6 === 0).map((log) => ({ x: cx + log.x, z: log.z, r: 2.3 }));
    if (rings.length) kit.occluder(piece, rings[0].x, rings[0].z, rings[0].r, rings.slice(1));
  }
  // The gate: two tall posts with a beam across, its two leaves swung in and held open, a torch to either side.
  const gate = new Heap();
  for (const side of [-1, 1]) {
    gate.add(new THREE.CylinderGeometry(0.36, 0.42, 5.4, 7), bark, 0, 2.7, side * (HOLT_GATE.half + 0.1));
    stood(HOLT_GATE.x, HOLT_GATE.z + side * (HOLT_GATE.half + 0.1), 0.55);
    // A leaf: boards on two ledges, hung on its post and swung in until it stands along the inside of the wall.
    const [ax, az] = [-Math.sin(1.9), -side * Math.cos(1.9)];
    const [lx, lz, turn] = [ax * 1.08 - 0.2, side * (HOLT_GATE.half - 0.2) + az * 1.08, Math.atan2(-az, ax)];
    gate.add(new THREE.BoxGeometry(2.1, 3.2, 0.13), plank, lx, 1.7, lz, [0, turn, 0]);
    for (const y of [0.8, 2.6]) gate.add(new THREE.BoxGeometry(2.1, 0.16, 0.19), iron, lx, y, lz, [0, turn, 0]);
    // The torch stands outside, in an iron basket on a post.
    gate.add(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 6), iron, 1.5, 1.35, side * (HOLT_GATE.half + 1.5));
    gate.add(new THREE.CylinderGeometry(0.24, 0.13, 0.32, 7, 1, true), iron, 1.5, 2.8, side * (HOLT_GATE.half + 1.5));
  }
  gate.add(new THREE.BoxGeometry(0.44, 0.42, HOLT_GATE.half * 2 + 1.5), bark, 0, 5.1, 0);
  put(gate.build(), HOLT_GATE.x, HOLT_GATE.z);
  for (const side of [-1, 1]) {
    const torch = campfire(0.55, '#ffb05a', 15, 17);
    put(torch.group, HOLT_GATE.x + 1.5, HOLT_GATE.z + side * (HOLT_GATE.half + 1.5), 0, 2.72);
    fires.push(torch.tick);
    stood(HOLT_GATE.x + 1.5, HOLT_GATE.z + side * (HOLT_GATE.half + 1.5), 0.3);
  }
  // Three watch stands behind the wall: beside the gate, in the west and in the south-west.
  for (const turn of [1.93, -1.9, -0.75]) {
    const out = palisadeAt(turn) - 2.3;
    const [x, z] = [STAVEHOLT.x + Math.sin(turn) * out, STAVEHOLT.z + Math.cos(turn) * out];
    const stand = new Heap();
    watchStand(stand, plank, dark);
    const built = put(stand.build(), x, z, turn);
    stood(x, z, 1.5);
    kit.occluder(built, cx + x, z, 2.2);
  }

  // The houses of Staveholt: plank houses close together, every window lit, a lantern at every door.
  GLOOM_HOUSES.forEach((spec, at) => {
    const built = plankHouse({ wide: spec.wide, deep: spec.deep, high: spec.high, roof: spec.roof }, at + 31);
    const house = put(built.group, spec.x, spec.z, spec.face);
    // From the house's own place (so far to its right, so far to its front) to the land's.
    const out = (aside: number, ahead: number): [number, number] => [spec.x + Math.cos(spec.face) * aside + Math.sin(spec.face) * ahead, spec.z - Math.sin(spec.face) * aside + Math.cos(spec.face) * ahead];
    stood(spec.x, spec.z, Math.max(spec.wide, spec.deep) * 0.5 + 0.4);
    for (const aside of [-spec.wide * 0.27, spec.wide * 0.27]) {
      const [x, z] = out(aside, spec.deep / 2 + 0.9);
      stood(x, z, spec.wide * 0.3);
    }
    kit.occluder(house, cx + spec.x, spec.z, Math.max(spec.wide, spec.deep) * 0.75);
    const [lx, lz] = out(built.lantern[0], built.lantern[2]);
    const lamp = new THREE.PointLight('#ffb866', 9, 13, 2);
    lamp.position.set(cx + lx, high(spec.x, spec.z) + built.lantern[1], lz);
    group.add(lamp);
  });
  // The fire in the middle of the village, which is never let go out.
  const hearth = campfire(1.15, '#ff9a4a', 20, 26);
  put(hearth.group, -38, -75.5, 0, 0.15);
  fires.push(hearth.tick);

  // The Old Rows: the grave field of the Pale Watch. Slim pale stones in rows, each a little out of true, a few
  // fallen. They are what the elves set for their dead on the mainland; nobody has tended them for forty years.
  const graves = rowStones();
  const headstones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.2, 1, 5).translate(0, 0.5, 0), pale, graves.length);
  graves.forEach((grave, i) => {
    dummy.position.set(cx + grave.x, high(grave.x, grave.z) - 0.1, grave.z);
    dummy.rotation.set(grave.down ? 1.42 : grave.lean, i * 1.3, grave.down ? 0 : grave.lean * 0.6);
    dummy.scale.set(1.5, grave.tall, 0.75);
    dummy.updateMatrix();
    headstones.setMatrixAt(i, dummy.matrix);
    if (!grave.down) stood(grave.x, grave.z, 0.32);
  });
  group.add(headstones);

  // The harpies' rocks: boulders on and round the three knolls, and the nests of sticks they have built on the largest.
  const rocks = torRocks().map((rock): [number, number, number] => [rock.x, rock.z, rock.big]);
  const boulders = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), flat('#5c5b5a'), rocks.length);
  const nests = new Heap();
  const [twigs, sticks, down] = [flat('#4a3c2e'), flat('#5e4e3a'), flat('#a9a498')];
  rocks.forEach(([x, z, big], i) => {
    const y = high(x, z) + big * 0.3;
    dummy.position.set(cx + x, y, z);
    dummy.rotation.set(i * 0.9, i * 1.7, i * 0.5);
    dummy.scale.set(big * 1.2, big * (0.8 + (i % 3) * 0.25), big);
    dummy.updateMatrix();
    boulders.setMatrixAt(i, dummy.matrix);
    if (big > 0.85) stood(x, z, big * 0.95);
    if (big > 1.75) {
      // A nest: a rough ring of sticks, each lying a little across the last, with down in its hollow.
      const top = y + big * 0.95;
      nests.add(new THREE.TorusGeometry(0.8, 0.2, 4, 7), twigs, cx + x, top, z, [Math.PI / 2, 0, i], [1.08, 0.94, 0.8]);
      for (let n = 0; n < 11; n++) {
        const at = n * 0.571 + i;
        nests.add(new THREE.CylinderGeometry(0.035, 0.05, 1.5 + (n % 3) * 0.35, 4).rotateZ(Math.PI / 2), n % 2 ? twigs : sticks, cx + x + Math.sin(at) * 0.82, top + 0.08 + (n % 4) * 0.06, z + Math.cos(at) * 0.82, [0, at + 0.35 * (n % 2 ? 1 : -1), 0.12 * ((n % 3) - 1)]);
      }
      nests.add(new THREE.SphereGeometry(0.6, 7, 4), down, cx + x, top - 0.02, z, [0, 0, 0], [1, 0.28, 1]);
    }
  });
  group.add(boulders, nests.build());

  // The burnt farm: the Cindertusks' tents of hide in its yard, their totem, spiked logs across the way in.
  const hides = [flat('#6a5846', { side: THREE.DoubleSide }), flat('#574838', { side: THREE.DoubleSide }), flat('#75624c', { side: THREE.DoubleSide })];
  const [red, bone] = [flat('#7c2c22', { side: THREE.DoubleSide }), flat('#d9d2bc')];
  const hollow = new THREE.MeshBasicMaterial({ color: '#0d0b09', side: THREE.DoubleSide });
  [[-13, 8, 2.4], [-4, 15, 3.0], [12, -11, -0.6], [17, 12, -2.3], [-15, -6, 1.4]].forEach(([dx, dz, turn], i) => {
    const tent = new Heap();
    hideTent(tent, hides, dark, red, hollow, i);
    put(tent.build(), CINDER.x + dx, CINDER.z + dz, turn);
    stood(CINDER.x + dx, CINDER.z + dz, 2);
  });
  const camp = new Heap();
  // The totem: a trunk with two great horns, painted shields and strips of red cloth.
  camp.add(new THREE.CylinderGeometry(0.17, 0.24, 5.4, 6), dark, 6, 2.7, 6);
  // Two horns stand out of the trunk's head, up and apart.
  for (const side of [-1, 1]) camp.add(new THREE.ConeGeometry(0.13, 1.5, 6), bone, 6 + side * 0.48, 5.75, 6, [0, 0, side * -0.72]);
  for (const [y, turn, paint] of [[3.9, 0.3, 0], [3.1, 2.3, 1], [2.4, 4.4, 0]] as const) camp.add(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 9).rotateX(Math.PI / 2), paint ? bone : red, 6 + Math.sin(turn) * 0.3, y, 6 + Math.cos(turn) * 0.3, [0, turn, 0]);
  for (const [dx, long] of [[-0.45, 1.3], [0.5, 1], [0.1, 1.6]]) camp.add(new THREE.BoxGeometry(0.12, long, 0.02), red, 6 + dx, 4.6 - long / 2, 6.2);
  // Spiked logs: a trunk on crossed stakes, the points outward.
  for (const [dx, dz, turn] of [[-21, 5, 1.2], [-20, -4, 1.75], [-17, 13, 0.7]]) {
    camp.add(new THREE.CylinderGeometry(0.16, 0.16, 3.4, 6).rotateX(Math.PI / 2), bark, dx, 0.75, dz, [0, turn, 0]);
    for (let n = -2; n <= 2; n++) for (const lean of [-0.95, 0.95]) camp.add(new THREE.ConeGeometry(0.08, 1.9, 5), bark, dx + Math.sin(turn) * n * 0.7, 0.75, dz + Math.cos(turn) * n * 0.7, [lean * Math.cos(turn), 0, -lean * Math.sin(turn)]);
    stood(CINDER.x + dx, CINDER.z + dz, 1.5);
  }
  put(camp.build(), CINDER.x, CINDER.z);
  stood(CINDER.x + 6, CINDER.z + 6, 0.5);
  const bonfire = campfire(1.6, '#ff7a3a', 24, 30);
  put(bonfire.group, CINDER.x + 2, CINDER.z, 0, 0.15);
  fires.push(bonfire.tick);

  // Gull's Rest: the camp of the Gilded Gull's landing party. Their longboat, hauled inland on rollers to carry
  // the plunder back and never used; an anchor against a crate; their flag on its pole, in rags.
  const longboat = put(boat('#3b332b'), GULLS.x + 1, GULLS.z + 1, 0.9, 0.42);
  longboat.scale.setScalar(1.5);
  longboat.rotation.z = 0.13;
  stood(GULLS.x + 1, GULLS.z + 1, 2.3);
  const left = new Heap();
  const rust = flat('#5c3a2a');
  for (const along of [-2.2, 0, 2.2]) left.add(new THREE.CylinderGeometry(0.17, 0.17, 2.6, 7).rotateX(Math.PI / 2), bark, 1 + Math.sin(0.9) * along, 0.17, 1 + Math.cos(0.9) * along, [0, 0.9 + Math.PI / 2, 0]);
  // The anchor lies in the grass where they dropped it: shaft, ring, stock, and the two arms with their flukes.
  const [ax, az] = [-6, -3];
  left.add(new THREE.CylinderGeometry(0.07, 0.08, 2, 6).rotateZ(Math.PI / 2), rust, ax, 0.12, az);
  left.add(new THREE.TorusGeometry(0.17, 0.045, 5, 9).rotateX(Math.PI / 2), rust, ax + 1.12, 0.1, az);
  left.add(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 5).rotateX(Math.PI / 2), rust, ax + 0.78, 0.14, az);
  left.add(new THREE.TorusGeometry(0.62, 0.07, 5, 10, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), rust, ax - 0.5, 0.12, az);
  for (const side of [-1, 1]) left.add(new THREE.ConeGeometry(0.16, 0.36, 4).rotateZ(-Math.PI / 2), rust, ax - 0.42, 0.13, az + side * 0.62);
  // The flag: black once, with a gilded gull; the pole leans.
  left.add(new THREE.CylinderGeometry(0.06, 0.09, 5.6, 6), bark, 7, 2.8, -7, [0.05, 0, -0.07]);
  const flag = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.9, -0.1), new THREE.Vector2(1.5, -0.42), new THREE.Vector2(2.0, -0.7), new THREE.Vector2(1.2, -0.85), new THREE.Vector2(1.55, -1.15), new THREE.Vector2(0, -1.1)]);
  left.add(new THREE.ShapeGeometry(flag), flat('#33302c', { side: THREE.DoubleSide }), 7.28, 5.35, -7.25, [0, 0, 0], [0.62, 0.62, 1]);
  for (const side of [-1, 1]) left.add(new THREE.BoxGeometry(0.3, 0.05, 0.02), flat('#b9984a'), 7.7 + side * 0.12, 5.02, -7.23, [0, 0, side * -0.5]);
  // The ring of their fire, cold.
  for (let i = 0; i < 7; i++) left.add(new THREE.DodecahedronGeometry(0.2, 0), flat('#55524e'), -1.5 + Math.sin(i * 0.9) * 0.7, 0.1, -4 + Math.cos(i * 0.9) * 0.7, [i, i, 0]);
  put(left.build(), GULLS.x, GULLS.z);
  stood(GULLS.x + 7, GULLS.z - 7, 0.3);

  // The Pale Watch on its hill: what stands of its ring wall, the arch the road came in by, the stump of its
  // tower, the pillars of its court, and in the middle the round floor where the Heart of the Watch was set.
  const ruin = new Heap();
  const WALL = 8.6;
  const HIGHS = [0, 4.3, 2.9, 1.3, 4.9, 3.6, 0.7, 2.2, 0, 3.9, 5.2, 2.6];
  const northward = Math.atan2(-1, -11);
  const floor = high(WATCH.x, WATCH.z);
  // Each piece that stands tall is a thing of its own, so that only the piece between the camera and the walker fades.
  const raise = (heap: Heap, x: number, z: number, turn: number, fades: number, rings: { x: number; z: number; r: number }[]): void => {
    const piece = heap.build();
    piece.position.set(cx + WATCH.x + x, floor, WATCH.z + z);
    piece.rotation.y = turn;
    group.add(piece);
    const walls = rings.map((ring) => ({ x: cx + WATCH.x + x + ring.x * Math.cos(turn) + ring.z * Math.sin(turn), z: WATCH.z + z - ring.x * Math.sin(turn) + ring.z * Math.cos(turn), r: ring.r }));
    kit.obstacles.push(...walls);
    kit.occluder(piece, cx + WATCH.x + x, WATCH.z + z, fades);
  };
  HIGHS.forEach((tall, k) => {
    const turn = northward + (k / HIGHS.length) * Math.PI * 2;
    const [x, z] = [Math.sin(turn) * WALL, Math.cos(turn) * WALL];
    if (k === 0) return;
    if (tall > 0) {
      const stretch = new Heap();
      stretch.add(new THREE.BoxGeometry(4.3, tall + 0.6, 0.95), pale, 0, tall / 2 - 0.3, 0);
      // Where it broke, the top steps down.
      stretch.add(new THREE.BoxGeometry(1.7, 0.7, 0.95), pale, 1.2, tall + 0.3, 0, [0, 0, 0.04]);
      if (tall > 3.5) stretch.add(new THREE.BoxGeometry(0.9, 0.6, 0.95), pale, 1.55, tall + 0.95, 0, [0, 0, -0.05]);
      raise(stretch, x, z, turn, 2.7, [{ x: -1.3, z: 0, r: 1.15 }, { x: 1.3, z: 0, r: 1.15 }]);
    } else {
      // A stretch that fell outward lies as blocks in the grass.
      for (let n = 0; n < 4; n++) ruin.add(new THREE.BoxGeometry(1.1, 0.6, 0.8), pale, x * (1.12 + n * 0.05) + Math.cos(turn) * (n - 1.5) * 1.1, 0.12, z * (1.12 + n * 0.05) - Math.sin(turn) * (n - 1.5) * 1.1, [0.2 * n, turn + n, 0.15]);
    }
  });
  // The arch in the north, whole: the one part of the watch that did not fall.
  const arch = new Heap();
  pointedArch(arch, pale, 3.3, 3.3, 2.5);
  raise(arch, Math.sin(northward) * WALL, Math.cos(northward) * WALL, northward, 2.9, [{ x: -2.1, z: 0, r: 0.7 }, { x: 2.1, z: 0, r: 0.7 }]);
  // The stump of the tower, in the south-west.
  const towerAt = northward + 2.2;
  const tower = new Heap();
  tower.add(new THREE.CylinderGeometry(2.5, 2.9, 6.8, 9), pale, 0, 3, 0);
  for (const [dx, dz, tall] of [[1.2, 0.6, 1.5], [-0.9, 1.3, 0.9], [0.2, -1.5, 1.2]]) tower.add(new THREE.BoxGeometry(1.5, tall, 1.1), pale, dx, 6.4 + tall / 2, dz, [0, dx, 0]);
  raise(tower, Math.sin(towerAt) * (WALL + 1.6), Math.cos(towerAt) * (WALL + 1.6), 0, 3.5, [{ x: 0, z: 0, r: 3 }]);
  // Four pillars round the middle; two still carry their heads.
  [[3.6, 3.4, 4.6], [-3.5, 3.6, 2.1], [3.4, -3.6, 1.4], [-3.6, -3.4, 4.6]].forEach(([x, z, tall], i) => {
    ruin.add(new THREE.BoxGeometry(1.05, 0.34, 1.05), pale, x, 0.1, z);
    ruin.add(new THREE.CylinderGeometry(0.33, 0.38, tall, 9), pale, x, tall / 2 + 0.2, z, [0, i, 0]);
    if (tall > 4) ruin.add(new THREE.BoxGeometry(0.95, 0.32, 0.95), pale, x, tall + 0.36, z);
    stood(WATCH.x + x, WATCH.z + z, 0.6);
  });
  // The round floor in the middle, a hand high, with a ring cut into it.
  ruin.add(new THREE.CylinderGeometry(1.9, 2, 0.12, 16), pale, 0, 0.02, 0);
  ruin.add(new THREE.TorusGeometry(1.35, 0.05, 4, 20), flat('#6f6e68'), 0, 0.09, 0, [Math.PI / 2, 0, 0]);
  put(ruin.build(), WATCH.x, WATCH.z, 0, 0.02);
  // Two of its pillars lie where they fell, beside the way up.
  [[WATCH.x - 9, WATCH.z - 17, 0.6, 4.4], [WATCH.x + 13, WATCH.z - 9, 2.2, 3.6]].forEach(([x, z, turn, long], i) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const column = fallenColumn(57 + i * 13, long, 'lichen', kit.stone, (ax, az) => high(x + ax * cos + az * sin, z - ax * sin + az * cos) - high(x, z));
    put(column.group, x, z, turn);
    for (const wall of column.walls) stood(x + wall.x * cos + wall.z * sin, z - wall.x * sin + wall.z * cos, wall.r);
  });

  // The doorway under the hill: a wall of the watch's stone holding back the slope, a pointed doorway in it, the
  // dark of the vaults behind and a cold light just inside.
  const door = new Heap();
  door.add(new THREE.BoxGeometry(11, 3.6, 1.3), pale, 0, 1.6, -1.1);
  for (const side of [-1, 1]) {
    door.add(new THREE.BoxGeometry(1.3, 4.3, 1.7), pale, side * 5.2, 1.95, -0.7, [0, 0, side * -0.03]);
    door.add(new THREE.BoxGeometry(2.6, 1.2, 1.2), pale, side * 3.6, 3.9 + side * 0.15, -1.1, [0, 0, side * 0.06]);
  }
  pointedArch(door, pale, 2.5, 2.2, 1.7, 1, 1, 0.7);
  for (const [x, z, turn] of [[2.9, 1.6, 0.5], [-3.3, 2.2, 2.2], [3.9, 2.9, 1.1]]) door.add(new THREE.BoxGeometry(0.9, 0.5, 0.7), pale, x, 0.16, z, [0.2, turn, 0.1]);
  // The slope behind it, as far as the hill itself does not reach.
  door.add(new THREE.SphereGeometry(6.6, 12, 7), new THREE.MeshStandardMaterial({ color: '#4c5545', roughness: 1 }), 0, 0.2, -6.4, [0, 0, 0], [1.25, 0.58, 0.95]);
  const doorway = new THREE.Group();
  doorway.add(door.build());
  const opening = new THREE.Shape([new THREE.Vector2(-1.25, 0), new THREE.Vector2(1.25, 0), new THREE.Vector2(1.25, 2.3), new THREE.Vector2(0, 3.95), new THREE.Vector2(-1.25, 2.3)]);
  const depth = new THREE.Mesh(new THREE.ShapeGeometry(opening), new THREE.MeshBasicMaterial({ color: '#06080b' }));
  depth.position.set(0, 0, -0.42);
  doorway.add(depth);
  const doorTurn = Math.atan2(DOOR_OUT[0], DOOR_OUT[1]);
  put(doorway, WATCH_DOOR.x - DOOR_OUT[0] * 0.9, WATCH_DOOR.z - DOOR_OUT[1] * 0.9, doorTurn, -0.05);
  for (let side = -5; side <= 5.01; side += 1.25) if (Math.abs(side) > 1.3) stood(WATCH_DOOR.x - DOOR_OUT[0] * 1.8 + DOOR_OUT[1] * side, WATCH_DOOR.z - DOOR_OUT[1] * 1.8 - DOOR_OUT[0] * side, 1);
  kit.occluder(doorway, cx + WATCH_DOOR.x - DOOR_OUT[0] * 2, WATCH_DOOR.z - DOOR_OUT[1] * 2, 4.5);
  const cold = new THREE.PointLight('#8fc4ff', 7, 11, 2);
  cold.position.set(cx + WATCH_DOOR.x + DOOR_OUT[0] * 0.6, high(WATCH_DOOR.x, WATCH_DOOR.z) + 1.6, WATCH_DOOR.z + DOOR_OUT[1] * 0.6);
  group.add(cold);

  // The broken arch in the north, where the old road comes in from the Tangle, and dead thorn from either flank
  // back to the land's edge, so nobody gets behind the arch (src/oldroad.ts).
  const north = put(oldRoadGate(kit.stone), GLOOM_GATE.x, GLOOM_GATE.z, Math.atan2(GLOOM_IN[0], GLOOM_IN[1]), -0.05);
  kit.occluder(north, cx + GLOOM_GATE.x, GLOOM_GATE.z, 5);
  for (const { piece, spots } of oldRoadThicket(GLOOM_GATE, [-GLOOM_IN[0], -GLOOM_IN[1]], GLOOM_REACH, high)) {
    piece.position.x = cx;
    group.add(piece);
    for (const spot of spots) stood(spot.x, spot.z, HEDGE.r);
    const rings = spots.map((spot) => ({ x: cx + spot.x, z: spot.z, r: 2.2 }));
    kit.occluder(piece, rings[0].x, rings[0].z, rings[0].r, rings.slice(1));
  }

  // A way stone where the ways part: a pale post with three faces, its letters worn away.
  const stone = new Heap();
  pier(stone, pale, 0, 0, 0.55, 1.5, 5);
  stone.add(new THREE.ConeGeometry(0.42, 0.5, 4), pale, 0, 1.74, 0, [0, Math.PI / 4, 0]);
  put(stone.build(), CROSS.x + 2.6, CROSS.z - 2.4, 0.3);
  stood(CROSS.x + 2.6, CROSS.z - 2.4, 0.5);

  // Beyond the rim: dark mountains under a low sky.
  const beyond = horizon({ haze: '#2d3742', near: '#10151c', seed: 5501 });
  beyond.position.x = cx;
  group.add(beyond);
  return { group, rails, tick: (time) => fires.forEach((fire) => fire(time)) };
}

/**
 * Furnishes the Sunken Watch (the warren `SUNKEN` of src/lands.ts) when somebody first goes in: the pillars of the
 * watch's halls, standing and fallen, the arms it never took down, the stone with the names of its people, its
 * cistern, the plunder the Gilded Gull's crew heaped up and never carried out, and in the last vault the rubble
 * of the court that fell in, with a shaft of dull daylight from the hole above it.
 */
export function furnishSunken(vaults: Warren, obstacles: { x: number; z: number; r: number }[]): THREE.Group {
  const group = new THREE.Group();
  const heap = new Heap();
  const pale = flat('#a9a8a0');
  const [wood, darkWood, bronze, cloth] = [flat('#5c4630'), flat('#2e2620'), flat('#6f8a78', { metalness: 0.4, roughness: 0.6 }), flat('#5a3a34')];
  const silver = new THREE.MeshStandardMaterial({ color: '#c9d0d6', roughness: 0.35, metalness: 0.8, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: '#d9b048', roughness: 0.4, metalness: 0.75, flatShading: true });
  const at = (room: string, dx = 0, dz = 0): [number, number] => vaults.inRoom(room, dx, dz);
  const stood = (x: number, z: number, r: number): void => void obstacles.push({ x, z, r });
  const pillar = (room: string, dx: number, dz: number, tall: number): void => {
    const [x, z] = at(room, dx, dz);
    heap.add(new THREE.BoxGeometry(1.2, 0.36, 1.2), pale, x, 0.18, z);
    heap.add(new THREE.CylinderGeometry(0.4, 0.46, tall, 9), pale, x, tall / 2 + 0.3, z);
    if (tall > 5) heap.add(new THREE.BoxGeometry(1.15, 0.4, 1.15), pale, x, tall + 0.5, z);
    stood(x, z, 0.7);
  };
  const fallen = (room: string, dx: number, dz: number, turn: number, long: number): void => {
    const [x, z] = at(room, dx, dz);
    for (let n = 0; n < 3; n++) heap.add(new THREE.CylinderGeometry(0.42, 0.42, long / 3 - 0.15, 9), pale, x + Math.sin(turn) * (n - 1) * (long / 3), 0.4, z + Math.cos(turn) * (n - 1) * (long / 3), [Math.PI / 2, 0, -turn + n * 0.04]);
    for (const along of [-1, 0, 1]) stood(x + Math.sin(turn) * along * (long / 3), z + Math.cos(turn) * along * (long / 3), 0.6);
  };
  const glow = (room: string, dx: number, dz: number, colour: string, bright: number, reach: number, up = 2.4): void => {
    const [x, z] = at(room, dx, dz);
    const light = new THREE.PointLight(colour, bright, reach, 2);
    light.position.set(x, up, z);
    group.add(light);
  };

  // The guard hall: four pillars, all standing. The watch kept its first hall whole.
  for (const [dx, dz] of [[-4, -3.5], [4, -3.5], [-4, 3.5], [4, 3.5]]) pillar('guard-hall', dx, dz, 6);
  // The armoury: racks of spears and leaf shields that nobody took down that night.
  for (const [dx, turn] of [[-3.4, 0.5], [3.2, -0.4]]) {
    const [x, z] = at('armoury', dx, -3.6);
    heap.add(new THREE.BoxGeometry(2.6, 0.1, 0.3), wood, x, 1.5, z, [0, turn, 0]);
    heap.add(new THREE.BoxGeometry(2.6, 0.1, 0.3), wood, x, 0.25, z, [0, turn, 0]);
    for (const side of [-1.2, 1.2]) heap.add(new THREE.BoxGeometry(0.1, 1.7, 0.3), wood, x + Math.cos(turn) * side, 0.85, z - Math.sin(turn) * side, [0, turn, 0]);
    for (let n = -2; n <= 2; n++) {
      heap.add(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 5), darkWood, x + Math.cos(turn) * n * 0.45, 1.3, z - Math.sin(turn) * n * 0.45 + 0.12, [0.08, 0, 0]);
      heap.add(new THREE.ConeGeometry(0.06, 0.3, 4), bronze, x + Math.cos(turn) * n * 0.45, 2.68, z - Math.sin(turn) * n * 0.45 + 0.02);
    }
    stood(x, z, 1.4);
  }
  for (const [dx, dz, turn] of [[-1.2, 3.8, 0.4], [1.4, 4.2, -0.7], [0.2, 2.9, 2.1]]) {
    const [x, z] = at('armoury', dx, dz);
    heap.add(new THREE.SphereGeometry(0.5, 8, 5), bronze, x, 0.18, z, [0.2, turn, 0], [0.75, 0.14, 1.25]);
  }
  // The roll chamber: the stone with the names of the watch, row under row, and a cold light on it.
  {
    const [x, z] = at('roll-chamber', 0, -4.6);
    heap.add(new THREE.BoxGeometry(3.4, 3.2, 0.6), pale, x, 1.75, z);
    heap.add(new THREE.BoxGeometry(4, 0.4, 1), pale, x, 0.2, z);
    for (let row = 0; row < 9; row++) heap.add(new THREE.BoxGeometry(2.2 + Math.sin(row * 2.3) * 0.5, 0.05, 0.03), flat('#5e5d58'), x + Math.sin(row * 1.7) * 0.15, 3.0 - row * 0.29, z + 0.31);
    stood(x, z, 1.9);
    glow('roll-chamber', 0, -2.4, '#9fd4ff', 6, 10, 2.2);
  }
  // The broken court: here the two sides met. Pillars snapped off, one across the floor.
  pillar('broken-court', -5, -4, 6);
  pillar('broken-court', 5, 4, 2.2);
  pillar('broken-court', -5, 4.5, 1.2);
  fallen('broken-court', 3.5, -3.5, 0.9, 5.4);
  // The cistern: a round basin the watch drank from, still full, and black.
  {
    const [x, z] = at('cistern', 0, 0);
    heap.add(new THREE.TorusGeometry(2.4, 0.38, 6, 18), pale, x, 0.3, z, [Math.PI / 2, 0, 0]);
    heap.add(new THREE.CircleGeometry(2.3, 18), new THREE.MeshStandardMaterial({ color: '#0c1318', roughness: 0.12, metalness: 0.5 }), x, 0.34, z, [-Math.PI / 2, 0, 0]);
    for (let n = 0; n < 12; n++) stood(x + Math.sin(n * 0.5236) * 2.4, z + Math.cos(n * 0.5236) * 2.4, 0.5);
    stood(x, z, 2);
    glow('cistern', 0, 0, '#8fd0ff', 4, 9, 1.2);
  }
  // The plunder heap: chests, sacks, the watch's silver. Forty years it has lain ready to be carried out.
  {
    const [x, z] = at('plunder-heap', 0.5, -2.5);
    for (const [dx, dz, turn, lid] of [[-1.6, 0, 0.3, 0.5], [0.2, -0.8, -0.4, 0], [1.7, 0.3, 1.1, 0.9], [0.1, 0.9, 2.0, 0]]) {
      heap.add(new THREE.BoxGeometry(1.1, 0.6, 0.7), wood, x + dx, 0.3, z + dz, [0, turn, 0]);
      heap.add(new THREE.BoxGeometry(1.14, 0.12, 0.74), darkWood, x + dx - Math.sin(turn) * lid * 0.3, 0.66 + lid * 0.25, z + dz - Math.cos(turn) * lid * 0.3, [-lid, turn, 0]);
      if (lid) heap.add(new THREE.BoxGeometry(0.9, 0.12, 0.5), gold, x + dx, 0.58, z + dz, [0, turn, 0]);
    }
    for (const [dx, dz, big] of [[-0.6, -1.7, 0.5], [1.1, -1.5, 0.42], [-2.3, 1.1, 0.46]]) heap.add(new THREE.SphereGeometry(big, 7, 5), cloth, x + dx, big * 0.62, z + dz, [0, dx, 0], [1, 0.85, 1]);
    for (const [dx, dz, turn] of [[2.6, -0.9, 0.4], [-0.9, 1.8, 1.9], [0.9, 1.9, 0.9], [2.2, 1.6, 2.6], [-2.6, -0.8, 0.2]]) {
      heap.add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 12), silver, x + dx, 0.05 + Math.abs(Math.sin(turn)) * 0.1, z + dz, [Math.sin(turn) * 0.3, turn, 0]);
      heap.add(new THREE.CylinderGeometry(0.05, 0.09, 0.42, 6), silver, x + dx + 0.5, 0.21, z + dz + 0.3, [turn > 1.5 ? Math.PI / 2 : 0, turn, 0]);
    }
    stood(x, z, 2.4);
    glow('plunder-heap', 0.5, -1, '#ffd9a0', 2.4, 7, 1.4);
  }
  // The captain's stand: a ship's hatch on two barrels for a table, where he laid out how to carry it all away.
  {
    const [x, z] = at('captains-stand', -3, -2.5);
    for (const side of [-0.8, 0.8]) heap.add(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 9), wood, x + side, 0.45, z);
    heap.add(new THREE.BoxGeometry(2.6, 0.1, 1.4), darkWood, x, 0.95, z);
    heap.add(new THREE.CylinderGeometry(0.07, 0.1, 0.36, 7), flat('#2f4a3a'), x - 0.7, 1.18, z + 0.2);
    heap.add(new THREE.BoxGeometry(1.1, 0.02, 0.8), flat('#b9ad8c'), x + 0.3, 1.01, z, [0, 0.3, 0]);
    stood(x, z, 1.5);
  }
  pillar('captains-stand', 4.5, 3, 6);
  pillar('captains-stand', -4.5, 4, 3);
  // The heart vault: the court above fell in here. Its flagstones and pillars lie in a heap under the hole they left.
  {
    const [x, z] = at('heart-vault', 0, -5.5);
    for (let n = 0; n < 16; n++) {
      const turn = n * 2.399, out = 0.6 + ((n * 0.618) % 1) * 3.6;
      heap.add(new THREE.BoxGeometry(1.5 + (n % 3) * 0.5, 0.34, 1.2 + (n % 2) * 0.5), pale, x + Math.sin(turn) * out, 0.2 + (1 - out / 4.4) * 1.5 + (n % 4) * 0.07, z + Math.cos(turn) * out, [Math.sin(n) * 0.35, turn, Math.cos(n * 1.7) * 0.3]);
    }
    for (const [turn, long] of [[0.7, 4.2], [2.6, 3.4]]) heap.add(new THREE.CylinderGeometry(0.4, 0.4, long, 9), pale, x + Math.sin(turn) * 2.6, 1.1, z + Math.cos(turn) * 2.6, [1.15, turn, 0]);
    stood(x, z, 3.3);
    // Dull daylight falls through the hole in the roof and ends on the heap.
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.6, 9, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#8fa6bb', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    shaft.position.set(x, 4.6, z);
    group.add(shaft);
    glow('heart-vault', 0, -5.5, '#a9c2d8', 9, 16, 4);
  }
  for (const [dx, dz] of [[-7, 2], [7, 2]]) pillar('heart-vault', dx, dz, 6);
  // The long dark has nothing in it but what fell from the roof.
  for (let n = 0; n < 7; n++) {
    const [x, z] = at('long-dark', Math.sin(n * 2.4) * 4.5, Math.cos(n * 2.4) * 4.5);
    heap.add(new THREE.DodecahedronGeometry(0.5 + (n % 3) * 0.2, 0), flat('#5a5f68'), x, 0.25, z, [n, n * 1.3, 0]);
  }
  // The fallen stair, where the way in comes down: its last steps, and the rest of it as rubble.
  {
    const [x, z] = at('fallen-stair', -4, -1);
    for (let step = 0; step < 5; step++) heap.add(new THREE.BoxGeometry(2.6, 0.28, 0.6), pale, x, 0.14 + step * 0.28, z + step * 0.6, [0, 0.5, 0]);
    stood(x, z + 1.2, 1.7);
  }
  group.add(heap.build());
  return group;
}

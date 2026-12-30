import { type CityRace, bridgeCrown, streetLanterns, guildSign, moonHouse } from './mooncourt.ts';
import { GROVES } from './treekinds.ts';
import * as THREE from 'three';
import { zoneDisc } from '../shared/protocol.ts';
import { houseSign } from './character.ts';
import { tr } from './lang.ts';
import { horizon } from './horizon.ts';
import { VERGE, shadeOver, vergeOver } from './shade.ts';
import { FRAYED, cobbleRelief, cobbleTexture, grassTexture, softDot } from './textures.ts';
import { forest, rooted, type TreeSpot } from './trees.ts';
import { WORKSHOPS } from './workshop.ts';
import type { LandKit, Place } from './lands.ts';
import { HALL_BLOCKS, PAVILION_BENCH, bridge, fountain, houseSize, pavilion, stairwell, townHall, townHouse, treeLanterns, type TownLooks } from './townparts.ts';
import { seat } from './seats.ts';
import { DECKS, FOUNTAIN, ISLETS, PAVILIONS, QUARTERS, SQUARES, STAIRWELLS, STONES, TERRACE, WATER_LEVEL, WAYS, bed, nearWay, quarterOf, shore, spanned, swell, townRim } from './townplan.ts';

/**
 * Raises Amberford: the lake and its bed, the paved ways, the bridges, every house on its bank, the Town Hall and
 * the fountain on the island, great trees in autumn colours, lamps, and what moves in the air over it all.
 */

function seeded(seed: number): () => number {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
}
const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The great trees: where each stands and how thick its trunk is. One grows on the island, beside the Town Hall. */
export const GIANTS: [number, number, number][] = [
  [-26.5, 19.5, 1.8], [-22, -70, 2.7], [11, -96, 2.3], [-98.5, -46, 2.6], [-47, 71, 2.7], [109.5, -30.5, 2.5], [62, 77, 2.7], [-18.5, 80.5, 2.3], [-98, 59.5, 2.4], [95.5, 65.5, 2.4], [50, -97.5, 2.2], [-64.5, -98, 2.4],
];
/** Small trees that stand for themselves: on the blossom island, by the pavilions, on the square. */
export const BLOSSOMS: [number, number, number][] = [
  [ISLETS[1].x, ISLETS[1].z, 7.5], [ISLETS[1].x + 2.6, ISLETS[1].z - 2.2, 4.6], [ISLETS[0].x - 4.4, ISLETS[0].z + 1.8, 4.8], [-17, -29, 5.2],
  [22, 18, 5.6], [-30, 6, 5], [32, 8, 4.8], [-14.5, -67.5, 5.4], [7.5, -67, 5.2], [-83, 8, 5], [80, 22.5, 5.2], [-15.5, 72.5, 5.6], [37.5, 79.5, 5],
];
const AUTUMN = { saplings: ['#c9963f', '#b5622e', '#8a2f3c', '#d9a441', '#a8482f', '#7a2a44', '#e0b65a'], giants: ['#b5622e', '#8a2f3c', '#c9963f', '#a8482f'] };

export interface Town {
  looks: TownLooks;
  group: THREE.Group;
  /** Once a frame while a walker is in town: the fountain runs, lights drift over the water, leaves fall round the walker. */
  tick(time: number, dt: number, focus: THREE.Vector3): void;
}

export function buildTown(places: Place[], props: { x: number; z: number; kind?: string }[], kit: LandKit, cityRace: CityRace): Town {
  const group = new THREE.Group();
  const disc = zoneDisc('town');
  const rand = seeded(5303);
  const stoneMap = kit.stone.map;
  const tinted = (from: THREE.MeshStandardMaterial, colour: string, more: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => {
    const made = from.clone();
    made.color.set(colour);
    made.setValues(more);
    return made;
  };
  const looks: TownLooks = {
    stone: tinted(kit.stone, '#a89c88'),
    ashlar: tinted(kit.stone, '#dccfb4'),
    paving: tinted(kit.stone, '#c9bb9d'),
    // An elven town paves with stones as they were found, a town of men with cut stones in courses.
    cobbles: tinted(kit.stone, '#c9bb9d', { map: cobbleTexture(cityRace === 'elf' ? 'natural' : 'coursed'), bumpMap: cobbleRelief(cityRace === 'elf' ? 'natural' : 'coursed'), bumpScale: 2.2 }),
    plaster: new THREE.MeshStandardMaterial({ color: '#e8dabb', roughness: 0.95 }),
    timber: tinted(kit.wood, '#4e3626'),
    wood: tinted(kit.wood, '#8a6444'),
    door: tinted(kit.wood, '#3d2a1e'),
    roof: (kit.hall.roof as THREE.MeshStandardMaterial).clone(),
    copper: new THREE.MeshStandardMaterial({ color: '#b9773c', roughness: 0.45, metalness: 0.55, flatShading: true }),
    glow: new THREE.MeshStandardMaterial({ color: '#2a1806', emissive: '#ffb352', emissiveIntensity: 1.5 }),
  };
  const elven = cityRace === 'elf';
  const palette = elven ? { saplings: ['#9e3758','#ae69a4','#568998','#7b529b','#db5474'], giants: ['#67488d','#86416e','#416f76'] } : AUTUMN;
  if (elven) {
    looks.ashlar.color.set('#f1edfc');
    looks.stone.color.set('#9996b9');
    looks.plaster.color.set('#ebe4e6');
    looks.roof.color.set('#299087');
    looks.roof.side = THREE.DoubleSide;
    looks.copper.color.set('#edaa52');
    looks.copper.metalness = .28;
    looks.glow.emissive.set('#7cdcff');
    looks.glow.emissiveIntensity = .95;
    looks.plaster.map = stoneMap;
  }
  const nearSquare = (x: number, z: number): number => Math.min(...SQUARES.map((square) => Math.hypot(x - square.x, z - square.z) - square.r));

  // The ground: meadow on the banks, worn earth beside the ways, sand at the water's edge, and the bed falling
  // away under the lake and the river.
  const size = (disc.r + 30) * 2;
  // The town lies in gloom: what stands on the ground throws a soft shadow on it, and each lamp along the ways a pool
  // of light (doors, pavilions, bridges and the fountain have lights of their own). Both are painted while the town
  // is built and laid on the lawns and the paving at the end.
  const dusk = shadeOver(size);
  const grounds: [material: THREE.MeshStandardMaterial, channel: number][] = [];
  const geometry = new THREE.PlaneGeometry(size, size, 300, 300).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  const [meadow, moss, earth, sand, deep, tint] = ['#5f8f4e', '#3f7350', '#a8916a', '#c2ae84', '#23443f', '#000000'].map((colour) => new THREE.Color(colour));
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const edge = shore(x, z);
    position.setY(i, (edge > 0 ? swell(x, z, edge) : bed(edge)) + townRim(x, z));
    tint.copy(meadow).lerp(moss, (0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.15) * 2)) * 0.7);
    tint.lerp(earth, 0.8 * (1 - smooth(2.2, 4.6, Math.min(nearWay(x, z), nearSquare(x, z) + 2.6))));
    tint.lerp(sand, 1 - smooth(0.3, 2.4, edge));
    tint.lerp(deep, smooth(0.4, 3, -edge));
    // The hills of the rim are grown over, whatever lies at their foot.
    tint.lerp(moss, smooth(0.3, 5, townRim(x, z)));
    colours.set([tint.r, tint.g, tint.b], i * 3);
  }
  // Where stairs lead down into the ground the lawn has a hole: the lines of the grid are pulled onto the well's
  // edges, and the squares between them are left out. Each well is then built into its hole.
  const [cell, across] = [size / 300, 301];
  const corners = geometry.index!;
  const lie = geometry.attributes.uv as THREE.BufferAttribute;
  for (const well of STAIRWELLS) {
    const [x0, x1, z0, z1] = [well.x - well.wide / 2, well.x + well.wide / 2, well.z - well.long, well.z];
    const [i0, i1, j0, j1] = [Math.floor((x0 + size / 2) / cell), Math.ceil((x1 + size / 2) / cell), Math.floor((z0 + size / 2) / cell), Math.ceil((z1 + size / 2) / cell)];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const at = j * across + i;
        const [x, z] = [Math.min(Math.max(-size / 2 + i * cell, x0), x1), Math.min(Math.max(-size / 2 + j * cell, z0), z1)];
        position.setXYZ(at, x, swell(x, z) + townRim(x, z), z);
        lie.setXY(at, (x + size / 2) / size, 1 - (z + size / 2) / size);
        if (i < i1 && j < j1) for (let k = 0; k < 6; k++) corners.setX((j * 300 + i) * 6 + k, 0);
      }
    }
    const stairs = stairwell(well, looks, 4117);
    stairs.group.position.set(disc.x + well.x, 0, well.z);
    group.add(stairs.group);
    const sign = houseSign(tr('The Sunken Cellars'), 1.7);
    sign.position.set(disc.x + well.x, 2.75, well.z - well.long - 0.2);
    group.add(sign);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const grass = grassTexture();
  grass.repeat.set(70, 70);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 1 }));
  ground.position.x = disc.x;
  group.add(ground);
  grounds.push([ground.material, 0]);

  // One sheet of water under everything: it shows wherever the ground dips below it, and south of the town it runs
  // on to the far shore.
  const sheet = new THREE.Shape();
  sheet.absarc(0, 0, disc.r + 100, 0, Math.PI * 2, false);
  // No water stands in a stairwell: the sheet has a hole where one goes down, its edge inside the well's walls.
  for (const well of STAIRWELLS) {
    const [x0, x1, y0, y1] = [well.x - well.wide / 2 - 0.15, well.x + well.wide / 2 + 0.15, -well.z - 0.1, -well.z + well.long + 0.15];
    sheet.holes.push(new THREE.Path([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]));
  }
  const water = new THREE.Mesh(new THREE.ShapeGeometry(sheet, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2b6672', roughness: 0.1, metalness: 0.45, transparent: true, opacity: 0.84 }));
  water.position.set(disc.x, WATER_LEVEL, 0);
  group.add(water);

  // Paved ways and squares: flat stone laid on the ground, each quarter in its own tone.
  {
    const spots: number[] = [];
    const tones: number[] = [];
    const uvs: number[] = [];
    // Where each point lies in the town as a whole, for the shadows and lights that are laid over all of it.
    const spans: number[] = [];
    const ups: number[] = [];
    const tone = new THREE.Color();
    const lay = (points: [number, number][], x: number, z: number): void => {
      tone.set(QUARTERS[quarterOf(x, z)].paving);
      // A fan of triangles round the first point.
      for (let i = 1; i < points.length - 1; i++) {
        // Whichever way round the points were given, the stone lies face up.
        const [[ax, az], [bx, bz], [cx, cz]] = [points[0], points[i], points[i + 1]];
        const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0;
        for (const [px, pz] of up ? [points[0], points[i], points[i + 1]] : [points[0], points[i + 1], points[i]]) {
          spots.push(disc.x + px, 0.04, pz);
          tones.push(tone.r, tone.g, tone.b);
          uvs.push(px / 3.2, pz / 3.2);
          spans.push(0.5 + px / size, 0.5 - pz / size);
          ups.push(0, 1, 0);
        }
      }
    };
    const round = (x: number, z: number, r: number): void => lay(Array.from({ length: 14 }, (_, k): [number, number] => [x + Math.sin((k / 14) * 6.283) * r, z + Math.cos((k / 14) * 6.283) * r]), x, z);
    // The paving is laid wider than each way and square: where it really ends is drawn in `verge`, with an edge that
    // wanders and frays out stone by stone over the trodden earth beside it.
    const verge = vergeOver(size);
    for (const [ax, az, bx, bz] of WAYS) {
      const half = ax === 0 && bx === 0 && az < -50 ? 3.1 : 2.4;
      const length = Math.hypot(bx - ax, bz - az);
      const [nx, nz] = [(-(bz - az) / length) * (half + VERGE), ((bx - ax) / length) * (half + VERGE)];
      verge.way(ax, az, bx, bz, half);
      // In stretches, so a long way takes each quarter's tone as it passes through.
      const stretches = Math.max(Math.round(length / 12), 1);
      for (let k = 0; k < stretches; k++) {
        const [fx, fz, tx, tz] = [ax + ((bx - ax) * k) / stretches, az + ((bz - az) * k) / stretches, ax + ((bx - ax) * (k + 1)) / stretches, az + ((bz - az) * (k + 1)) / stretches];
        lay([[fx + nx, fz + nz], [tx + nx, tz + nz], [tx - nx, tz - nz], [fx - nx, fz - nz]], (fx + tx) / 2, (fz + tz) / 2);
      }
      round(ax, az, half + VERGE);
      round(bx, bz, half + VERGE);
    }
    for (const square of SQUARES) {
      round(square.x, square.z, square.r + VERGE);
      verge.round(square.x, square.z, square.r);
    }
    const paved = new THREE.BufferGeometry();
    paved.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    paved.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
    paved.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    paved.setAttribute('uv1', new THREE.Float32BufferAttribute(spans, 2));
    paved.setAttribute('normal', new THREE.Float32BufferAttribute(ups, 3));
    const paving = new THREE.MeshStandardMaterial({ map: looks.cobbles.map, bumpMap: looks.cobbles.bumpMap, bumpScale: looks.cobbles.bumpScale, alphaMap: verge.texture(1), alphaTest: FRAYED, vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    group.add(new THREE.Mesh(paved, paving));
    grounds.push([paving, 1]);
  }

  // Bridges and landing stages.
  for (const deck of DECKS) {
    const made = bridge(deck, looks, elven);
    if (elven && deck.kind === 'stone' && deck.half > 2) {
      const arch = bridgeCrown(looks, deck.half);
      arch.position.set(Math.hypot(deck.bx-deck.ax,deck.bz-deck.az)/2,deck.rise,0);
      made.add(arch);
    }
    made.position.x += disc.x;
    group.add(made);
  }
  // Stepping stones to the blossom island.
  const stones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.0, 0.7, 7), looks.stone, STONES.length);
  const dummy = new THREE.Object3D();
  STONES.forEach((stone, i) => {
    dummy.position.set(disc.x + stone.x, Math.max(0.08, WATER_LEVEL + 0.25) - 0.35, stone.z);
    dummy.rotation.y = i * 1.3;
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
  });
  group.add(stones);

  // Every house: turned to its way, with its sign, its place in the walker's way and its part in hiding the camera's view.
  const blocks = (x: number, z: number, r: number): void => void kit.obstacles.push({ x: disc.x + x, z, r });
  places.forEach((place, at) => {
    let face = place.face;
    if (face === undefined) {
      // The door looks towards the nearest way.
      let nearest = Infinity;
      for (let turn = 0; turn < 6.28; turn += Math.PI / 2) {
        const d = nearWay(place.x + Math.sin(turn) * (place.r + 5), place.z + Math.cos(turn) * (place.r + 5));
        if (d < nearest) [nearest, face] = [d, turn];
      }
    }
    const turn = face ?? 0;
    const [fx, fz] = [Math.sin(turn), Math.cos(turn)];
    const hall = place.style === 'townhall';
    const built = elven ? moonHouse(place, looks, at) : hall ? townHall(place.roof, looks) : townHouse(place, looks, 97 + at * 131);
    built.position.set(disc.x + place.x, 0, place.z);
    built.rotation.y = turn;
    group.add(built);
    const { wide, deep, eave } = houseSize(place.r, place.h);
    if (hall) dusk.block(place.x, place.z, TERRACE.wide, TERRACE.deep, turn, 9, 5);
    else dusk.block(place.x, place.z, wide, deep, turn, eave, deep * 0.45);
    if (hall) {
      for (const [x, z, r] of HALL_BLOCKS) blocks(place.x + x * fz + z * fx, place.z - x * fx + z * fz, r);
    } else {
      // A long house is three circles in a row, and a small one at each corner.
      const along = wide / 2 - deep / 2;
      for (const side of [-1, 0, 1]) blocks(place.x + side * along * fz, place.z - side * along * fx, deep / 2 + 0.55);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) blocks(place.x + sx * (wide / 2 - 1.3) * fz + sz * (deep / 2 - 1.3) * fx, place.z - sx * (wide / 2 - 1.3) * fx + sz * (deep / 2 - 1.3) * fz, 1.6);
    }
    kit.occluder(built, disc.x + place.x, place.z, hall ? 13 : place.r * 1.5);
    if (place.label) {
      if (!hall) {
        const board = guildSign(looks, place.label);
        board.position.set(wide*.34,0,deep/2);
        built.add(board);
        if(place.label==='Covered Exchange'){
          const cloth=guildSign(looks,'Cloth');
          cloth.position.set(-wide*.34,0,deep/2);
          built.add(cloth);
        }
      }
      const sign = houseSign(tr(place.label));
      const out = hall ? TERRACE.deep / 2 + 0.8 : deep / 2 + 1.5;
      sign.position.set(disc.x + place.x + fx * out, hall ? 7.9 : eave + 1.0, place.z + fz * out);
      group.add(sign);
    }
  });

  // Pavilions, each with its six columns in the walker's way.
  PAVILIONS.forEach((spot, i) => {
    const made = pavilion(looks, 311 + i * 17);
    made.position.set(disc.x + spot.x, 0, spot.z);
    made.rotation.y = Math.atan2(FOUNTAIN.x - spot.x, FOUNTAIN.z - spot.z);
    group.add(made);
    // Its bench can be sat on, looking into the pavilion or out of it.
    const { z: off, ...bench } = PAVILION_BENCH;
    seat({ ...bench, x: disc.x + spot.x + Math.sin(made.rotation.y) * off, z: spot.z + Math.cos(made.rotation.y) * off, ry: made.rotation.y, back: 0, sides: 2 });
    dusk.round(spot.x, spot.z, spot.r, 4.4);
    for (let k = 0; k < 6; k++) {
      const turn = (k / 6) * Math.PI * 2 + Math.PI / 6 + made.rotation.y;
      blocks(spot.x + Math.sin(turn) * 2.55, spot.z + Math.cos(turn) * 2.55, 0.4);
    }
  });

  // The fountain.
  const well = fountain(looks);
  well.group.position.set(disc.x + FOUNTAIN.x, 0, FOUNTAIN.z);
  group.add(well.group);
  blocks(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r);
  dusk.round(FOUNTAIN.x, FOUNTAIN.z, 2.6, 5.5, 2.2);
  kit.occluder(well.solid, disc.x + FOUNTAIN.x, FOUNTAIN.z, 4.5);

  // Trees: a few giants, and small ones in autumn colours on the banks. None in the water, on a way or against a house.
  // The workshop pieces (src/workshop.ts) came after the trees were sown. They take no part in the sowing, so that
  // every other tree keeps its place; a small tree that would stand in one of them is left out afterwards.
  const late = props.filter((item) => (WORKSHOPS as readonly string[]).includes(item.kind ?? '') || item.kind === 'graveyard');
  const sownRound = props.filter((item) => !late.includes(item));
  const clear = (x: number, z: number, room: number): boolean =>
    Math.hypot(x, z) < disc.r + 22 &&
    shore(x, z) > 2.5 + room &&
    nearWay(x, z) > 4.2 + room &&
    nearSquare(x, z) > 2 + room &&
    places.every((place) => Math.hypot(x - place.x, z - place.z) > place.r * 1.6 + 3 + room) &&
    sownRound.every((item) => Math.hypot(x - item.x, z - item.z) > 4 + room) &&
    STAIRWELLS.every((well) => Math.hypot(x - well.x, z - (well.z - well.long / 2)) > well.long / 2 + 4.6 + room) &&
    PAVILIONS.every((spot) => Math.hypot(x - spot.x, z - spot.z) > spot.r + 2.5 + room);
  // Each tree stands on the swell of the lawn under it.
  const giants: TreeSpot[] = GIANTS.map(([x, z, trunk]) => ({ x: disc.x + x, y: rooted((gx, gz) => swell(gx, gz) + townRim(gx, gz), x, z, trunk), z, turn: rand() * 6.28, size: trunk }));
  for (const [x, z, trunk] of GIANTS) blocks(x, z, trunk * 1.7);
  const saplings: TreeSpot[] = BLOSSOMS.map(([x, z, tall]) => ({ x: disc.x + x, y: swell(x, z) - 0.1, z, turn: rand() * 6.28, size: tall }));
  if(elven) {
    for(const [x,z,height] of [[-11,-38,15],[11,-39,18],[-18,-23,10],[14,14,13],[-33,10,16],[32,19,16],[-13,-64,21],[14,-64,20],[-35,-6,9],[34,-4,9]]){
      if(shore(x,z)>1) saplings.push({x:disc.x+x,y:swell(x,z)-.1,z,turn:rand()*6.28,size:height});
    }
  }
  for (let tries = 0; saplings.length < 120 && tries < 30000; tries++) {
    const x = (rand() * 2 - 1) * (disc.r + 20);
    const z = (rand() * 2 - 1) * (disc.r + 20);
    // Thin in the town, thicker towards its edge.
    if (rand() > 0.18 + 0.82 * smooth(56, 108, Math.hypot(x, z))) continue;
    if (!clear(x, z, 0) || GIANTS.some(([gx, gz, trunk]) => Math.hypot(gx - x, gz - z) < trunk * 2.6)) continue;
    saplings.push({ x: disc.x + x, y: swell(x, z) + townRim(x, z) - 0.1, z, turn: rand() * 6.28, size: 5 + rand() * 5 });
  }
  // (It keeps its place in the list with no size, because a tree's colour goes by its number.)
  for (const tree of saplings) if (late.some((item) => Math.hypot(tree.x - disc.x - item.x, tree.z - item.z) < (item.kind === 'graveyard' ? 9.5 : 3))) tree.size = 0;
  group.add(forest(saplings, giants, kit.bark, palette, elven ? GROVES.elven : GROVES.farmland).group);
  // A great tree's crown is too high to be seen in its shadow: only its trunk darkens the ground.
  for (const [x, z, trunk] of GIANTS) dusk.round(x, z, trunk * 2.4, 10, trunk * 1.8);
  for (const tree of saplings) if (tree.size > 0) dusk.round(tree.x - disc.x, tree.z, tree.size * 0.3, tree.size * 0.6, 0.3);
  const lanterns = treeLanterns(GIANTS.map(([x, z, trunk]) => ({ x: disc.x + x, y: swell(x, z), z, size: trunk })), looks, 733);
  group.add(lanterns);

  // Lamps along the ways, on alternating sides, each quarter with its own light.
  const posts: [number, number][] = [];
  for (const [ax, az, bx, bz] of WAYS) {
    const length = Math.hypot(bx - ax, bz - az);
    for (let d = 8, side = 1; d < length - 4; d += 17, side = -side) {
      const x = ax + ((bx - ax) * d) / length + (-(bz - az) / length) * 3.5 * side;
      const z = az + ((bz - az) * d) / length + ((bx - ax) / length) * 3.5 * side;
      if (clear(x, z, -2.6) && shore(x, z) > 1.2 && nearWay(x, z) > 2.9 && posts.every(([px, pz]) => Math.hypot(px - x, pz - z) > 9)) posts.push([x, z]);
    }
  }
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 6).translate(0, 1.6, 0), looks.timber, posts.length);
  const bulb = new THREE.InstancedMesh(elven ? new THREE.OctahedronGeometry(.19).scale(1,1.58,1).translate(0,3.34,0) : new THREE.SphereGeometry(0.18, 8, 6).translate(0, 3.3, 0), new THREE.MeshBasicMaterial(), posts.length);
  posts.forEach(([x, z], i) => {
    dummy.position.set(disc.x + x, swell(x, z), z);
    dummy.rotation.y = 0;
    dummy.updateMatrix();
    pole.setMatrixAt(i, dummy.matrix);
    bulb.setMatrixAt(i, dummy.matrix);
    bulb.setColorAt(i, tint.set(QUARTERS[quarterOf(x, z)].lamp));
    dusk.pool(x, z, 7.5, QUARTERS[quarterOf(x, z)].lamp);
  });
  if (bulb.instanceColor) bulb.instanceColor.needsUpdate = true;
  if (elven) {
    group.add(streetLanterns(looks, posts.map(([x,z])=>[disc.x+x,swell(x,z),z])));
  }
  group.add(pole, bulb);

  // Lilies on the still water and reeds along its edge.
  {
    const pads: [number, number, number][] = [];
    const reeds: [number, number, number][] = [];
    for (let tries = 0; tries < 9000 && (pads.length < 150 || reeds.length < 320); tries++) {
      const [x, z] = [(rand() * 2 - 1) * 76, (rand() * 2 - 1) * 76];
      const edge = shore(x, z);
      if (spanned(x, z) && edge < 0) continue;
      if (edge < -1.4 && edge > -8 && pads.length < 150 && Math.sin(x * 0.21) * Math.cos(z * 0.17) + rand() > 0.9) pads.push([x, z, 0.3 + rand() * 0.34]);
      else if (edge < 0.2 && edge > -1.1 && reeds.length < 320 && Math.sin(x * 0.4 + 2) * Math.cos(z * 0.33) + rand() * 0.7 > 0.45) reeds.push([x, z, 0.8 + rand() * 0.9]);
    }
    const pad = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7, 0.4, 5.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4d7f48', roughness: 0.8, side: THREE.DoubleSide }), pads.length);
    const bloom = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 0.5, 6).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#f2d9a8', emissive: '#c98a3c', emissiveIntensity: 0.35, flatShading: true }), Math.ceil(pads.length / 4));
    pads.forEach(([x, z, r], i) => {
      dummy.position.set(disc.x + x, WATER_LEVEL + 0.02, z);
      dummy.rotation.set(0, rand() * 6.28, 0);
      dummy.scale.setScalar(r);
      dummy.updateMatrix();
      pad.setMatrixAt(i, dummy.matrix);
      if (i % 4 === 0) {
        dummy.position.y = WATER_LEVEL + 0.02 + r * 0.42;
        dummy.scale.setScalar(r * 0.75);
        dummy.updateMatrix();
        bloom.setMatrixAt(i / 4, dummy.matrix);
      }
    });
    const reed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.04, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#7d8a42', roughness: 1 }), reeds.length);
    reeds.forEach(([x, z, tall], i) => {
      dummy.position.set(disc.x + x, WATER_LEVEL - 0.25, z);
      dummy.rotation.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25);
      dummy.scale.set(1, tall + 0.3, 1);
      dummy.updateMatrix();
      reed.setMatrixAt(i, dummy.matrix);
    });
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
    group.add(pad, bloom, reed);
  }

  // Small lights drifting over the water.
  const MOTES = 90;
  const moteHomes: [number, number, number, number][] = [];
  for (let tries = 0; moteHomes.length < MOTES && tries < 6000; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 82, 14 + (rand() * 2 - 1) * 108];
    if (shore(x, z) < -1.5) moteHomes.push([x, 0.3 + rand() * 2.4, z, rand() * 6.28]);
  }
  const moteSpots = new Float32Array(moteHomes.length * 3);
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(moteSpots, 3));
  const motes = new THREE.Points(moteGeometry, new THREE.PointsMaterial({ map: softDot(), color: '#ffd9a0', size: 0.55, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  group.add(motes);

  // Leaves falling round the walker, wherever in town they are.
  const LEAVES = 110;
  const leafSpots = new Float32Array(LEAVES * 3);
  const leafTints = new Float32Array(LEAVES * 3);
  const leafWays: [number, number, number][] = [];
  for (let i = 0; i < LEAVES; i++) {
    leafSpots.set([(rand() - 0.5) * 46, rand() * 16, (rand() - 0.5) * 46], i * 3);
    tint.set(palette.saplings[i % palette.saplings.length]);
    leafTints.set([tint.r, tint.g, tint.b], i * 3);
    leafWays.push([0.45 + rand() * 0.5, rand() * 6.28, 0.5 + rand()]);
  }
  const leafGeometry = new THREE.BufferGeometry();
  leafGeometry.setAttribute('position', new THREE.BufferAttribute(leafSpots, 3));
  leafGeometry.setAttribute('color', new THREE.BufferAttribute(leafTints, 3));
  const leaves = new THREE.Points(leafGeometry, new THREE.PointsMaterial({ map: leafDot(), size: 0.3, vertexColors: true, transparent: true, alphaTest: 0.35 }));
  leaves.frustumCulled = false;
  group.add(leaves);

  for (const [material, channel] of grounds) dusk.apply(material, channel);
  // Beyond the town's rim: mountains in the haze and long clouds, and across the river in the south a far shore.
  const beyond = horizon({ haze: elven ? '#3a3566' : '#54404a', near: elven ? '#0e0d22' : '#1c1418', seed: 9173, shore: { towards: 0, spread: 1.2, out: disc.r + 88, lights: '#ffc978' } });
  beyond.position.x = disc.x;
  group.add(beyond);
  return {
    looks, group,
    tick(time, dt, focus) {
      well.tick(dt);
      moteHomes.forEach(([x, y, z, phase], i) => {
        moteSpots[i * 3] = disc.x + x + Math.sin(time * 0.23 + phase) * 1.6;
        moteSpots[i * 3 + 1] = y + Math.sin(time * 0.5 + phase * 3) * 0.35;
        moteSpots[i * 3 + 2] = z + Math.cos(time * 0.19 + phase * 2) * 1.6;
      });
      moteGeometry.attributes.position.needsUpdate = true;
      // Each leaf sinks and sways; one that reaches the ground, or is left behind, starts again overhead.
      leaves.position.set(focus.x, 0, focus.z);
      leafWays.forEach(([fall, phase, sway], i) => {
        let [x, y, z] = [leafSpots[i * 3], leafSpots[i * 3 + 1], leafSpots[i * 3 + 2]];
        y -= fall * dt;
        x += Math.sin(time * sway + phase) * 0.5 * dt;
        z += Math.cos(time * sway * 0.8 + phase) * 0.5 * dt;
        if (y < 0.05) [x, y, z] = [(Math.random() - 0.5) * 46, 12 + Math.random() * 5, (Math.random() - 0.5) * 46];
        leafSpots.set([x, y, z], i * 3);
      });
      leafGeometry.attributes.position.needsUpdate = true;
    },
  };
}

/** A single leaf as a small picture: a pointed oval, pale so each leaf can take its own colour. */
function leafDot(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.translate(16, 16);
    pen.rotate(0.6);
    pen.fillStyle = '#ffffff';
    pen.beginPath();
    pen.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
    pen.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

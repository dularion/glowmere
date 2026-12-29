import * as THREE from 'three';
import { VERGE, vergeOver } from './shade.ts';
import { FRAYED } from './textures.ts';

/**
 * Ways of field stones, laid on rolling ground as a picture and not as single shapes (Antonia, 2026-12-29: "instead
 * of real 3d this should be a texture like in the city, but more natural"). The picture is a photographed stone
 * floor she chose (`public/textures/glade-way.webp` with its normal map, made by
 * `_automatic_testing/stone-way-make.py`): rounded stones as they were found, with gravel between them. Its alpha
 * is full on the stones and faint in the gravel, so with the wandering, fading edge of `vergeOver` the way does not
 * end on a line: first the gravel goes, then the stones one by one, the lowest first.
 */

/** How many metres one repeat of the stone picture covers: its stones come out about as long as a foot and a half. */
const TILE = 5;
/** The picture lies askew to every way, so that no way runs along a row of the same stones. */
const ASKEW = 0.47;

let stones: { map: THREE.Texture; normalMap: THREE.Texture } | undefined;
/** The two pictures, loaded once. Until they have arrived the ways show plain; the material fills in by itself. */
function stoneMaps(): { map: THREE.Texture; normalMap: THREE.Texture } {
  if (stones) return stones;
  const load = (file: string, colour: boolean): THREE.Texture => {
    const texture = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${file}`);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    if (colour) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  return (stones = { map: load('glade-way.webp', true), normalMap: load('glade-way-normal.jpg', false) });
}

/**
 * The paving of a land's ways as one mesh. `ways` are straight pieces in the land's own coordinates, `half` is half
 * a way's width, `size` the side of the square the land's ground covers (its middle at nought), and `heightAt` the
 * height of the ground as it is drawn, so the paving lies on it and not through it. `places` are round paved
 * places, each a middle and a radius: the floor of a stone ring, a small square.
 */
export function stoneWays(
  ways: [number, number, number, number][],
  half: number,
  size: number,
  heightAt: (x: number, z: number) => number,
  places: [number, number, number][] = [],
): THREE.Mesh {
  const spots: number[] = [];
  const uvs: number[] = [];
  // Where each point lies in the land as a whole, for the picture that says where the paving ends.
  const spans: number[] = [];
  const index: number[] = [];
  // A narrow way: its edge fades over a short stretch, or nothing would be left of its middle.
  const verge = vergeOver(size, 4.5);
  const [cos, sin] = [Math.cos(ASKEW), Math.sin(ASKEW)];
  // The stones are laid wider than the way: the edge wanders, and it needs room to thin out in.
  const reach = half + VERGE + 0.5;
  const across = Math.ceil((reach * 2) / 0.7);
  /** A sheet of small squares, `rows` by `cols` of them, its corners where `at` says. Small squares, because the ground under them rolls. */
  const sheet = (rows: number, cols: number, at: (i: number, k: number) => [number, number]): void => {
    const first = spots.length / 3;
    for (let i = 0; i <= rows; i++) {
      for (let k = 0; k <= cols; k++) {
        const [x, z] = at(i, k);
        spots.push(x, heightAt(x, z), z);
        uvs.push((x * cos - z * sin) / TILE, (x * sin + z * cos) / TILE);
        spans.push(0.5 + x / size, 0.5 - z / size);
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < cols; k++) {
        const a = first + i * (cols + 1) + k;
        const b = a + cols + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  };
  for (const [ax, az, bx, bz] of ways) {
    verge.way(ax, az, bx, bz, half + 0.2);
    const length = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / length, (bz - az) / length];
    // A strip, a little longer than the way so that its rounded ends have room too.
    const along = Math.ceil((length + reach * 2) / 0.7);
    sheet(along, across, (i, k) => {
      const d = -reach + ((length + reach * 2) * i) / along;
      const side = -reach + (reach * 2 * k) / across;
      return [ax + dx * d - dz * side, az + dz * d + dx * side];
    });
  }
  // A round place is a square sheet over it: the picture that says where the paving ends cuts it round.
  for (const [cx, cz, r] of places) {
    verge.round(cx, cz, r);
    const out = r + VERGE + 0.5;
    const cells = Math.ceil((out * 2) / 0.7);
    sheet(cells, cells, (i, k) => [cx - out + (out * 2 * i) / cells, cz - out + (out * 2 * k) / cells]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(spans, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    ...stoneMaps(),
    normalScale: new THREE.Vector2(0.9, 0.9),
    alphaMap: verge.texture(1),
    alphaTest: FRAYED,
    color: '#f2eee4',
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

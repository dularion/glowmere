import * as THREE from 'three';
import { steady } from './steady.ts';

/** One ring of a lofted skin: its middle, its two half widths, and the bones that carry it (bone, second bone, the second one's share). */
export type Ring = [x: number, y: number, z: number, a: number, b: number, bone: number, other?: number, share?: number];

/** Where a joint lies, and the joint it hangs on (-1: none). */
export type Joint = [x: number, y: number, z: number, parent: number];

/** Colours a point of a loft from its place round the ring (1 on top or in front, -1 opposite) and the ring's number. */
export type Paint = (round: number, ring: number) => THREE.Color;

const sole = new THREE.Vector3();
/**
 * Raises or lowers a leg at its root so that its sole lies `high` above the ground, whatever the joints above it
 * have turned to: a planted paw then stays on the ground, and a lifted one clears it. `tread` is where the sole
 * lies under the paw's joint; `hold` below 1 lets the leg go its own way by that much (a paw thrown out to strike).
 * To be called once the leg's bones are turned for this moment.
 */
export function plant(bones: THREE.Bone[], joints: Joint[], root: number, paw: number, tread: [number, number, number], high: number, hold = 1): void {
  const thigh = bones[root];
  thigh.position.y = joints[root][1] - joints[joints[root][3]][1];
  sole.set(...tread);
  for (let k = paw; k >= 0; k = joints[k][3]) sole.applyQuaternion(bones[k].quaternion).add(bones[k].position);
  thigh.position.y += (high - sole.y) * hold;
}

/**
 * One skin over a skeleton, for a creature. `loft` lays a closed tube of skin over rings, each of which hangs on one
 * or two bones; `build` makes the skinned mesh and its bones, in the order of `joints`. Joints may be added until then.
 */
export function skinOver(joints: Joint[]) {
  const spots: number[] = [];
  const tints: number[] = [];
  const bonesOf: number[] = [];
  const shares: number[] = [];
  const faces: number[] = [];
  const spot = new THREE.Vector3();
  const point = (x: number, y: number, z: number, colour: THREE.Color, ring: Ring): number => {
    spots.push(x, y, z);
    tints.push(colour.r, colour.g, colour.b);
    bonesOf.push(ring[5], ring[6] ?? ring[5], 0, 0);
    shares.push(1 - (ring[7] ?? 0), ring[7] ?? 0, 0, 0);
    return spots.length / 3 - 1;
  };
  return {
    /**
     * Lays a skin over rings that stand across `axis`, closed at both ends. With `turn` the whole piece is turned
     * about the middle of its first ring, for what does not stand straight: an ear, a whisker.
     */
    loft(rings: Ring[], axis: 'x' | 'y' | 'z', paint: Paint, seg = 10, turn?: THREE.Euler): void {
      const first = spots.length / 3;
      const place = (x: number, y: number, z: number, colour: THREE.Color, ring: Ring): number => {
        if (!turn) return point(x, y, z, colour, ring);
        spot.set(x - rings[0][0], y - rings[0][1], z - rings[0][2]).applyEuler(turn);
        return point(spot.x + rings[0][0], spot.y + rings[0][1], spot.z + rings[0][2], colour, ring);
      };
      rings.forEach((ring, at) => {
        for (let k = 0; k < seg; k++) {
          const t = (k / seg) * Math.PI * 2;
          const [u, v] = [Math.cos(t) * ring[3], Math.sin(t) * ring[4]];
          if (axis === 'x') place(ring[0], ring[1] + v, ring[2] + u, paint(Math.sin(t), at), ring);
          else place(ring[0] + u, ring[1] + (axis === 'z' ? v : 0), ring[2] + (axis === 'y' ? v : 0), paint(Math.sin(t), at), ring);
        }
      });
      for (let at = 0; at < rings.length - 1; at++) {
        for (let k = 0; k < seg; k++) {
          const [a, b] = [first + at * seg + k, first + at * seg + ((k + 1) % seg)];
          faces.push(a, a + seg, b, b, a + seg, b + seg);
        }
      }
      // The two ends face opposite ways, so the far one is wound the other way round: all faces of a piece then look
      // the same way, which a rounded skin needs for its shading.
      for (const at of [0, rings.length - 1]) {
        const ring = rings[at];
        const middle = place(ring[0], ring[1], ring[2], paint(0, at), ring);
        for (let k = 0; k < seg; k++) {
          const [a, b] = [first + at * seg + k, first + at * seg + ((k + 1) % seg)];
          faces.push(middle, at ? b : a, at ? a : b);
        }
      }
    },
    /** The finished skin on its bones. `flat` shades it in facets, otherwise it is rounded. */
    build(flat = true): { body: THREE.SkinnedMesh; bones: THREE.Bone[] } {
      const skin = new THREE.BufferGeometry();
      skin.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
      skin.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
      skin.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bonesOf, 4));
      skin.setAttribute('skinWeight', new THREE.Float32BufferAttribute(shares, 4));
      skin.setIndex(faces);
      skin.computeVertexNormals();
      const bones = joints.map(() => new THREE.Bone());
      const body = new THREE.SkinnedMesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: flat, side: THREE.DoubleSide }));
      joints.forEach(([x, y, z, parent], at) => {
        const [px, py, pz] = parent < 0 ? [0, 0, 0] : joints[parent];
        bones[at].position.set(x - px, y - py, z - pz);
        (parent < 0 ? body : bones[parent]).add(bones[at]);
      });
      body.bind(new THREE.Skeleton(bones));
      steady(body);
      // The skin moves with its bones, so its resting bounds say nothing about where it is.
      body.frustumCulled = false;
      return { body, bones };
    },
  };
}

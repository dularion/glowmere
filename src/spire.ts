import * as THREE from 'three';
import { stoneMaps } from './paving.ts';
import { fuse } from './stead.ts';
import { SPIRE, SPIRE_HIGH, SPIRE_TURN, stairHigh, stairOut, stairSpot } from './spireplan.ts';

/**
 * The Lantern Spire as a shape (its numbers are in src/spireplan.ts): the spiral tower with its stair, the roofed
 * lantern house on its platform and the Great Lantern in it, and the tower as it is seen from the Drovers' Road,
 * far off on the skyline. Whether the lantern burns is each player's own: it burns for whoever has lit it
 * (`lightSpire`, told by the game whenever the quest log changes).
 */

const TURN = 2 * Math.PI;
/** A metre of wall is this share of the stone picture, a metre of floor this share of the setts. */
const WALL_TILE = 2.1, FLOOR_TILE = 3.4;
/** How far a wall leans in for every metre it rises, as high walls do. */
const LEAN = 0.035;
/** How long a piece of the tower's ribbon is, measured along the stair's outer edge. */
const PIECE = 1.2;
/** The band of pale dressed stone under each turn's kerb: how far it stands out, how far under the stair's floor it begins, how high its face is. */
const BAND = { out: 0.3, under: 0.55, high: 0.38 };
/**
 * The blind arches in the tower's walls, one to every fourth piece of the ribbon: tall pointed niches framed in
 * dressed stone. `sill` is how high over the wall's foot one begins, `under` how far under the band its point
 * ends, `frame` and `ledge` how broad the dressed stone round it and under it is, and `least` how high a wall
 * has to be to have one (the first turn's wall rises out of the ground, and its arches grow with it).
 */
const NICHE = { wide: 2.4, deep: 0.55, sill: 1.4, under: 1.3, frame: 0.26, ledge: 0.22, least: 5.6 };

/**
 * A wall as large as the tower's shows any stone picture hundreds of times side by side, and the eye finds the
 * one dark stone in it at once: a wallpaper. So the picture is read at two places that change from patch to
 * patch of wall (the patches' borders wander, and follow the joints where they can), which leaves no stone where
 * the last one was; and the wall as a whole is a little lighter here and darker there, as old walls are.
 */
const UNREPEATED = /* glsl */ `
vec2 spireA, spireB;
float spireBlend;
float spireHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float spireNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(spireHash(i), spireHash(i + vec2(1.0, 0.0)), f.x), mix(spireHash(i + vec2(0.0, 1.0)), spireHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
const UNREPEATED_MAP = /* glsl */ `
#ifdef USE_MAP
  float spirePatch = (spireNoise(vMapUv * 0.23) * 0.7 + spireNoise(vMapUv * 0.61 + 7.3) * 0.3) * 9.0;
  float spireOne = floor(spirePatch);
  spireA = vMapUv + fract(sin(vec2(3.0, 7.0) * spireOne) * 4.7);
  spireB = vMapUv + fract(sin(vec2(3.0, 7.0) * (spireOne + 1.0)) * 4.7);
  vec2 spireDx = dFdx(vMapUv), spireDy = dFdy(vMapUv);
  vec4 spireFirst = textureGrad(map, spireA, spireDx, spireDy), spireNext = textureGrad(map, spireB, spireDx, spireDy);
  spireBlend = smoothstep(0.3, 0.7, fract(spirePatch) - 0.4 * dot(spireFirst.rgb - spireNext.rgb, vec3(1.0)));
  vec4 sampledDiffuseColor = mix(spireFirst, spireNext, spireBlend);
  sampledDiffuseColor.rgb *= 0.8 + 0.36 * (spireNoise(vMapUv * 0.065 + 3.1) * 0.6 + spireNoise(vMapUv * 0.17 + 11.0) * 0.4);
  diffuseColor *= sampledDiffuseColor;
#endif
`;
const UNREPEATED_NORMAL = /* glsl */ `
#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = mix(textureGrad(normalMap, spireA, spireDx, spireDy).xyz, textureGrad(normalMap, spireB, spireDx, spireDy).xyz, spireBlend) * 2.0 - 1.0;
  mapN.xy *= normalScale;
  normal = normalize(tbn * mapN);
#endif
`;
/** Makes a stone look read its picture without repeating it (see `UNREPEATED`). */
function unrepeated(look: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  look.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${UNREPEATED}`)
      .replace('#include <map_fragment>', UNREPEATED_MAP)
      .replace('#include <normal_fragment_maps>', UNREPEATED_NORMAL);
  };
  look.customProgramCacheKey = () => 'spire-unrepeated';
  return look;
}

let lit = false;
const watching: ((on: boolean) => void)[] = [];
/** The Great Lantern burns, or is dark: for this player. */
export function lightSpire(on: boolean): void {
  if (on === lit) return;
  lit = on;
  for (const tell of watching) tell(on);
}
function watch(tell: (on: boolean) => void): void {
  watching.push(tell);
  tell(lit);
}

let dot: THREE.Texture | null = null;
/** A soft round glow, for the light that is seen from afar. */
function glowDot(): THREE.Texture {
  if (dot) return dot;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255, 244, 214, 1)');
  fade.addColorStop(0.18, 'rgba(255, 214, 140, 0.75)');
  fade.addColorStop(0.5, 'rgba(255, 180, 90, 0.2)');
  fade.addColorStop(1, 'rgba(255, 170, 80, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  dot = new THREE.CanvasTexture(canvas);
  dot.colorSpace = THREE.SRGBColorSpace;
  return dot;
}
const glowLook = (): THREE.SpriteMaterial => new THREE.SpriteMaterial({ map: glowDot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

/** Gathers triangles with a place, a spot of a picture and a colour at each corner, each turned to face the way it is meant to. */
class Sheet {
  private at: number[] = [];
  private uv: number[] = [];
  private tone: number[] = [];
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private corner(p: number[]): void {
    this.at.push(p[0], p[1], p[2]);
    this.uv.push(p[3], p[4]);
    this.tone.push(p[5], p[5] * (p[6] ?? 1), p[5] * (p[7] ?? 1));
  }
  /** A triangle of corners [x, y, z, u, v, shade, green?, blue?], facing `want`. */
  tri(p: number[], q: number[], r: number[], want: THREE.Vector3): void {
    this.a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    this.b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    this.a.cross(this.b);
    if (this.a.lengthSq() < 1e-10) return;
    const turned = this.a.dot(want) < 0;
    this.corner(p);
    this.corner(turned ? r : q);
    this.corner(turned ? q : r);
  }
  quad(p: number[], q: number[], r: number[], s: number[], want: THREE.Vector3): void {
    this.tri(p, q, r, want);
    this.tri(p, r, s, want);
  }
  mesh(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tone, 3));
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }
}

/**
 * The Great Lantern itself, standing on the platform's floor at nought: a stepped plinth of dressed stone with
 * a brass rosette on each of its eight sides, and on it an eight-sided lantern as tall as two people: a cage of
 * brass that draws in towards the top, each pane with a cross-braced foot and a pointed arch in its head (the
 * arches of the tower's own walls), smoky glass, a swept hood with a drop and a spike at each corner, a ball and
 * a ring on top, and a chain from the ring to the roof. Inside stands the burner: a bowl on a stem and a grey
 * heart in it. `burn` lights it: the heart glows, a flame stands over it, the glass takes its colour, and the
 * light and the glow that are seen from afar come up.
 */
function greatLantern(stone: THREE.Material, roof: number): { group: THREE.Group; burn(burning: number, breath: number, time: number): void } {
  const group = new THREE.Group();
  const still = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: '#c2933f', roughness: 0.42, metalness: 0.6, side: THREE.DoubleSide });
  const cut = new THREE.MeshStandardMaterial({ color: '#b98636', roughness: 0.46, metalness: 0.6, flatShading: true, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: '#9db2b4', emissive: '#ffcf7a', emissiveIntensity: 0, roughness: 0.15, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const heart = new THREE.MeshStandardMaterial({ color: '#4a4a52', emissive: '#ffb85a', emissiveIntensity: 0, roughness: 0.35, flatShading: true });
  const put = (shape: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn = 0): THREE.Mesh => {
    const made = new THREE.Mesh(shape, material);
    made.position.set(x, y, z);
    made.rotation.y = turn;
    still.add(made);
    return made;
  };
  /** A shape turned on a lathe from a row of [how far out, how high]. */
  const turned = (row: [number, number][], sides: number): THREE.LatheGeometry => new THREE.LatheGeometry(row.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  const upright = new THREE.Vector3(0, 1, 0);
  /** A rod from one spot to another. */
  const rod = (from: THREE.Vector3, to: THREE.Vector3, r: number): void => {
    const made = put(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 6), brass, 0, 0, 0);
    made.position.copy(from).add(to).multiplyScalar(0.5);
    made.quaternion.setFromUnitVectors(upright, to.clone().sub(from).normalize());
  };
  // The cage stands from `low` to `high` and draws in on the way; a corner of it at a height, and a spot of one
  // pane's face a share of the way from its one corner to the next.
  const [low, high] = [1.42, 4.5];
  const corner = (i: number, y: number, more = 0): THREE.Vector3 => {
    const [turn, r] = [(i / 8) * TURN, 1.34 - (0.2 * (y - low)) / (high - low) + more];
    return new THREE.Vector3(Math.sin(turn) * r, y, Math.cos(turn) * r);
  };
  const onPane = (i: number, across: number, y: number): THREE.Vector3 => corner(i, y).lerp(corner(i + 1, y), across);

  // The plinth: a step, a drum with a rosette on each side, and a cornice that stands out over it.
  put(new THREE.CylinderGeometry(2.08, 2.18, 0.26, 8), stone, 0, 0.13, 0);
  put(new THREE.CylinderGeometry(1.74, 1.86, 0.58, 8), stone, 0, 0.55, 0);
  put(new THREE.CylinderGeometry(1.97, 1.78, 0.16, 8), stone, 0, 0.92, 0);
  put(new THREE.CylinderGeometry(1.9, 1.97, 0.1, 8), stone, 0, 1.05, 0);
  for (let i = 0; i < 8; i++) {
    const turn = ((i + 0.5) / 8) * TURN;
    const [x, z] = [Math.sin(turn) * 1.69, Math.cos(turn) * 1.69];
    put(new THREE.TorusGeometry(0.17, 0.032, 6, 14), brass, x, 0.55, z, turn);
    put(new THREE.SphereGeometry(0.075, 8, 6), brass, x, 0.55, z);
  }
  // The lantern's foot, with a stud at each corner.
  put(turned([[1.62, 1.1], [1.62, 1.19], [1.5, 1.25], [1.5, 1.34], [1.4, 1.42], [1.26, 1.42]], 8), cut, 0, 0, 0);
  for (let i = 0; i < 8; i++) put(new THREE.SphereGeometry(0.075, 8, 6), brass, Math.sin((i / 8) * TURN) * 1.53, 1.3, Math.cos((i / 8) * TURN) * 1.53);
  // The cage: a post at each corner, two rails, a cross in each pane's foot and a pointed arch in its head.
  const arch: [number, number][] = [[0, 3.7], [0.12, 4.03], [0.29, 4.28], [0.5, 4.43]];
  for (let i = 0; i < 8; i++) {
    rod(corner(i, low), corner(i, high), 0.062);
    for (const y of [2.05, 3.7]) rod(corner(i, y), corner(i + 1, y), 0.042);
    rod(onPane(i, 0.04, low + 0.04), onPane(i, 0.96, 2.02), 0.028);
    rod(onPane(i, 0.96, low + 0.04), onPane(i, 0.04, 2.02), 0.028);
    const boss = onPane(i, 0.5, (low + 0.04 + 2.02) / 2);
    put(new THREE.SphereGeometry(0.07, 8, 6), brass, boss.x, boss.y, boss.z);
    for (let k = 0; k + 1 < arch.length; k++) {
      rod(onPane(i, arch[k][0], arch[k][1]), onPane(i, arch[k + 1][0], arch[k + 1][1]), 0.034);
      rod(onPane(i, 1 - arch[k][0], arch[k][1]), onPane(i, 1 - arch[k + 1][0], arch[k + 1][1]), 0.034);
    }
  }
  // The hood: a collar, a swept roof with a drop and a spike at each corner, a ball, a ring, and the chain it hangs by.
  put(turned([[1.08, 4.46], [1.24, 4.5], [1.24, 4.6], [1.16, 4.64]], 8), cut, 0, 0, 0);
  put(turned([[1.18, 4.63], [1.8, 4.6], [1.72, 4.7], [1.3, 4.92], [0.95, 5.08], [0.66, 5.3], [0.46, 5.6], [0.34, 5.86], [0.41, 5.9], [0.41, 5.98], [0.2, 6.04]], 8), cut, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const [x, z] = [Math.sin((i / 8) * TURN), Math.cos((i / 8) * TURN)];
    put(new THREE.ConeGeometry(0.06, 0.3, 6), brass, x * 1.7, 4.86, z * 1.7);
    put(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 4), brass, x * 1.76, 4.5, z * 1.76);
    put(new THREE.SphereGeometry(0.075, 8, 6), brass, x * 1.76, 4.37, z * 1.76);
  }
  put(new THREE.SphereGeometry(0.2, 12, 10), brass, 0, 6.16, 0);
  put(new THREE.TorusGeometry(0.2, 0.045, 6, 14), brass, 0, 6.52, 0);
  for (let y = 6.84, link = 0; y < roof; y += 0.15, link++) put(new THREE.TorusGeometry(0.09, 0.026, 5, 10), brass, 0, y, 0, link % 2 ? Math.PI / 2 : 0);
  // The burner inside: a bowl on a stem, and in it the heart that the grey got into.
  put(turned([[0.36, 1.42], [0.3, 1.5], [0.1, 1.58], [0.1, 2.1], [0.16, 2.17], [0.46, 2.42], [0.5, 2.5], [0.43, 2.5], [0.2, 2.4]], 12), brass, 0, 0, 0);
  const wick = put(new THREE.OctahedronGeometry(0.2), heart, 0, 2.72, 0);
  wick.scale.y = 1.6;
  fuse(still);
  group.add(still);

  // What burns: the flame over the heart, the glass round it, the light it throws and the glow seen from afar.
  const tongue = turned([[0, 0], [0.17, 0.08], [0.25, 0.27], [0.2, 0.52], [0.1, 0.82], [0, 1.08]], 10);
  const flames = (['#ffe6b0', '#ff9c3c'] as const).map((colour, i) => {
    const made = new THREE.Mesh(tongue, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    made.position.y = 2.62 - i * 0.12;
    made.renderOrder = 1;
    made.visible = false;
    group.add(made);
    return made;
  });
  const panes = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.32, high - low, 8, 1, true), glass);
  panes.position.y = (low + high) / 2;
  panes.renderOrder = 2;
  const light = new THREE.PointLight('#ffd9a0', 0, 60, 1.8);
  light.position.y = 3;
  const glow = new THREE.Sprite(glowLook());
  glow.position.y = 3;
  glow.renderOrder = 3;
  // The glow is for whoever sees the lantern from the ground or from the gate. To someone on the platform it
  // would be a white sheet before the lantern, so it thins out as the eye comes near.
  let shine = 0;
  const from = new THREE.Vector3();
  glow.onBeforeRender = (_renderer, _scene, camera) => {
    const far = camera.position.distanceTo(glow.getWorldPosition(from));
    glow.material.opacity = shine * (0.06 + 0.94 * Math.min(Math.max((far - 12) / 30, 0), 1));
  };
  group.add(panes, light, glow);
  return {
    group,
    burn(burning, breath, time) {
      heart.emissiveIntensity = 2.4 * burning;
      // A flame is never still: it leans and stretches a little, the outer tongue more than the inner.
      flames.forEach((made, i) => {
        made.visible = burning > 0.01;
        const reach = (i ? 1.75 : 1.15) * (0.35 + 0.65 * burning);
        made.scale.set(reach, reach * (1 + 0.1 * Math.sin(time * (9 + i * 4)) + 0.06 * Math.sin(time * 23.7 + i)), reach);
        made.rotation.z = 0.05 * Math.sin(time * 5.3 + i * 2);
        made.material.opacity = (i ? 0.4 : 0.9) * burning;
      });
      // Bright enough to be seen from the gate, not so bright that whoever stands under it sees nothing else.
      glass.emissiveIntensity = 0.55 * burning * breath;
      light.intensity = 34 * burning * breath;
      shine = 0.6 * burning;
      glow.scale.setScalar(3 + 9 * burning * breath);
    },
  };
}

/**
 * The tower. `obstacles` takes what stands in a walker's way on its platform (the lantern's plinth, the columns
 * of its house), with `cx` the land's middle in the world.
 */
export function spireTower(cx: number, obstacles: { x: number; z: number; r: number }[]): { group: THREE.Group; tick(time: number): void } {
  const group = new THREE.Group();
  const [wallMaps, floorMaps] = [stoneMaps('field-wall'), stoneMaps('village-setts')];
  const stone = unrepeated(new THREE.MeshStandardMaterial({ map: wallMaps.map, normalMap: wallMaps.normalMap, vertexColors: true, roughness: 0.96 }));
  // The bands, the kerbs and the arches' frames are of dressed stone: pale, smooth, block by block.
  const dressed = new THREE.MeshStandardMaterial({ color: '#ddd3be', normalMap: wallMaps.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), vertexColors: true, roughness: 0.9 });
  const paving = new THREE.MeshStandardMaterial({ map: floorMaps.map, normalMap: floorMaps.normalMap, vertexColors: true, roughness: 1 });
  const walls = new Sheet(), trims = new Sheet(), floors = new Sheet();
  const out = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0), inward = new THREE.Vector3(), along = new THREE.Vector3(), slope = new THREE.Vector3(), into = new THREE.Vector3();
  /** Which way the tower's wall looks, a way `s` along the stair. */
  const facing = (s: number): void => {
    const [ox, oz] = stairSpot(s, 1);
    out.set(ox, 0, oz);
    inward.set(-ox, 0, -oz);
    slope.set(ox, 1, oz);
  };
  /** One block of dressed stone is a little lighter or darker than the next. */
  const block = (n: number): number => 0.92 + 0.14 * (Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1);

  // Where a turn's wall ends under its band, where it stands (in the first turn on the ground, after that on the
  // turn below), and how far the stair's outer edge has run.
  const topOf = (s: number): number => stairHigh(s) - BAND.under;
  const footOf = (s: number): number => Math.min(s <= TURN ? -1.4 : stairHigh(s - TURN), topOf(s));
  const runAt = (s: number): number => SPIRE.r * s - (SPIRE.pitch * s * s) / (2 * TURN);
  /** A spot of a wall: a way along the stair, a height, and how deep inside the wall's face. */
  const wallAt = (s: number, y: number, deep: number, shade: number, green = 1, blue = 1): number[] => {
    const [x, z] = stairSpot(s, stairOut(s) + LEAN * (topOf(s) - y) - deep);
    // Going into the wall the stone picture goes on sideways, or a niche's sides would be streaks.
    return [x, y, z, (runAt(s) + deep) / WALL_TILE, y / WALL_TILE, shade, green, blue];
  };
  /** The heights a wall's tone turns at: its foot, where the damp ends, where the band's shade begins, its top. */
  const rowsOf = (s: number): number[] => {
    const [foot, top] = [footOf(s), topOf(s)];
    const low = Math.min(foot + 2.4, top);
    return [foot, low, Math.max(low, top - 1.3), top];
  };
  /** A spot of a wall's face in the tone it has at that height: dark and a little green at its foot, shaded under the band. */
  const toned = (s: number, y: number): number[] => {
    const [foot, low, dim, top] = rowsOf(s);
    const share = (from: number, to: number): number => Math.min(Math.max((y - from) / Math.max(to - from, 0.01), 0), 1);
    if (y <= low) return wallAt(s, y, 0, 0.56 + 0.39 * share(foot, low), 1.07 - 0.07 * share(foot, low), 0.9 + 0.1 * share(foot, low));
    return wallAt(s, y, 0, y <= dim ? 0.95 + 0.05 * share(low, dim) : 1 - 0.3 * share(dim, top));
  };
  /** A stretch of wall from one height to another (each given for both of its sides), split where its tone turns. */
  const wall = (s0: number, s1: number, from: [number, number], to: [number, number]): void => {
    const [a, b] = [rowsOf(s0), rowsOf(s1)];
    let [y0, y1] = from;
    for (let k = 1; k < 3; k++) {
      if (a[k] > y0 + 0.05 && a[k] < to[0] - 0.05 && b[k] > y1 + 0.05 && b[k] < to[1] - 0.05) {
        walls.quad(toned(s0, y0), toned(s0, a[k]), toned(s1, b[k]), toned(s1, y1), out);
        [y0, y1] = [a[k], b[k]];
      }
    }
    walls.quad(toned(s0, y0), toned(s0, to[0]), toned(s1, to[1]), toned(s1, y1), out);
  };

  // The stair is laid as a ribbon along its own spiral: every pace a cut through wall, band, kerb and floor, and
  // the pieces between two cuts. Past the stair's end the same ribbon goes once more round as the platform's
  // edge, its floor drawn in to the middle.
  const steps: number[] = [0];
  const ends = SPIRE_TURN + TURN;
  while (steps[steps.length - 1] < ends - 1e-6) {
    const s = steps[steps.length - 1];
    const next = s + PIECE / stairOut(s);
    // One cut lies exactly where the stair ends and the platform's edge begins.
    steps.push(s < SPIRE_TURN && next > SPIRE_TURN - 0.02 ? SPIRE_TURN : Math.min(next, ends));
  }

  /**
   * A blind arch in the four pieces of wall that begin at step `first`, if the wall is high enough there: the
   * wall's face round it, its frame and sill of dressed stone, and the dark niche behind. Says whether it built one.
   */
  const arch = (first: number): boolean => {
    const from = steps.slice(first, first + 5);
    if (from.length < 5) return false;
    for (let j = 0; j < 4; j++) if (Math.abs(runAt(from[j + 1]) - runAt(from[j]) - PIECE) > PIECE * 0.03) return false;
    if (from.some((s) => topOf(s) - Math.max(footOf(s), 0) < NICHE.least)) return false;
    const middle = from[2];
    const [half, sill, point] = [NICHE.wide / 2, Math.max(footOf(middle), 0) + NICHE.sill, topOf(middle) - NICHE.under];
    // A pointed arch: each side is struck from the foot of the other.
    const curve = (a: number, reach: number): number => Math.sqrt(Math.max(reach * reach - (Math.abs(a) + half) ** 2, 0));
    const spring = point - curve(0, NICHE.wide);
    const sAt = (a: number): number => {
      const pieces = Math.min(Math.max((a + 2 * PIECE) / PIECE, 0), 4);
      const j = Math.min(Math.floor(pieces), 3);
      return from[j] + (from[j + 1] - from[j]) * (pieces - j);
    };
    const marks = [-2 * PIECE, -(half + NICHE.frame), -(half + NICHE.frame * 0.45), -half];
    for (let k = 1; k < 12; k++) marks.push(-half + (NICHE.wide * k) / 12);
    marks.push(half, half + NICHE.frame * 0.45, half + NICHE.frame, 2 * PIECE);
    const heart = wallAt(middle, (sill + point) / 2, NICHE.deep / 2, 1);
    /** Which way a side of the niche looks: from where it is towards the niche's middle. */
    const within = (s: number, y: number): THREE.Vector3 => {
      const at = wallAt(s, y, NICHE.deep / 2, 1);
      return into.set(heart[0] - at[0], heart[1] - at[1], heart[2] - at[2]);
    };
    for (let k = 0; k + 1 < marks.length; k++) {
      const [a0, a1] = [marks[k], marks[k + 1]];
      const [s0, s1] = [sAt(a0), sAt(a1)];
      const mid = (a0 + a1) / 2;
      facing(sAt(mid));
      if (Math.abs(mid) > half + NICHE.frame) {
        wall(s0, s1, [footOf(s0), footOf(s1)], [topOf(s0), topOf(s1)]);
        continue;
      }
      const [in0, in1, out0, out1] = [spring + curve(a0, NICHE.wide), spring + curve(a1, NICHE.wide), spring + curve(a0, NICHE.wide + NICHE.frame), spring + curve(a1, NICHE.wide + NICHE.frame)];
      const shade = block(first * 31 + k);
      wall(s0, s1, [footOf(s0), footOf(s1)], [sill - NICHE.ledge, sill - NICHE.ledge]);
      wall(s0, s1, [out0, out1], [topOf(s0), topOf(s1)]);
      if (Math.abs(mid) > half) {
        // Beside the niche: the frame from under the sill up to its outer curve.
        trims.quad(wallAt(s0, sill - NICHE.ledge, 0, shade), wallAt(s0, out0, 0, shade), wallAt(s1, out1, 0, shade), wallAt(s1, sill - NICHE.ledge, 0, shade), out);
        continue;
      }
      // The sill's face and top, the frame over the arch, the niche's back, and the underside of the arch.
      trims.quad(wallAt(s0, sill - NICHE.ledge, 0, 0.98), wallAt(s0, sill, 0, 0.98), wallAt(s1, sill, 0, 0.98), wallAt(s1, sill - NICHE.ledge, 0, 0.98), out);
      trims.quad(wallAt(s0, sill, 0, 1.04), wallAt(s0, sill, NICHE.deep, 0.7), wallAt(s1, sill, NICHE.deep, 0.7), wallAt(s1, sill, 0, 1.04), up);
      trims.quad(wallAt(s0, in0, 0, shade), wallAt(s0, out0, 0, shade), wallAt(s1, out1, 0, shade), wallAt(s1, in1, 0, shade), out);
      walls.quad(wallAt(s0, sill, NICHE.deep, 0.5), wallAt(s0, in0, NICHE.deep, 0.34), wallAt(s1, in1, NICHE.deep, 0.34), wallAt(s1, sill, NICHE.deep, 0.5), out);
      walls.quad(wallAt(s0, in0, 0, 0.62), wallAt(s0, in0, NICHE.deep, 0.36), wallAt(s1, in1, NICHE.deep, 0.36), wallAt(s1, in1, 0, 0.62), within(sAt(mid), (in0 + in1) / 2));
    }
    // The niche's two sides, from the sill to where the arch springs.
    for (const a of [-half, half]) {
      const s = sAt(a);
      walls.quad(wallAt(s, sill, 0, 0.72), wallAt(s, spring, 0, 0.66), wallAt(s, spring, NICHE.deep, 0.38), wallAt(s, sill, NICHE.deep, 0.46), within(s, (sill + spring) / 2));
    }
    return true;
  };

  type Cut = { band: number[][]; kerb: number[][]; floor: number[][] };
  const cut = (s: number, tone: number): Cut => {
    const [edge, high, top] = [stairOut(s), stairHigh(s), topOf(s)];
    const at = (reach: number, y: number, v: number, shade: number): number[] => {
      const [x, z] = stairSpot(s, reach);
      return [x, y, z, runAt(s) / WALL_TILE, v / WALL_TILE, shade, 1, 1];
    };
    const inner = edge - SPIRE.pitch;
    return {
      band: [at(edge, top, top, 0.5), at(edge + BAND.out, top, top + BAND.out, 0.56), at(edge + BAND.out, top + BAND.high, top + BAND.out + BAND.high, tone), at(edge, high + 0.08, high + 0.6, tone * 1.05)],
      kerb: [at(edge, high + 0.08, high + 0.6, tone * 0.94), at(edge, high + SPIRE.kerbHigh, high + 1.2, tone * 0.98), at(edge - SPIRE.kerb, high + SPIRE.kerbHigh, high + 1.7, tone * 1.05), at(edge - SPIRE.kerb, high, high + 2.3, tone * 0.78)],
      // The floor is darker under the wall of the next turn.
      floor: s > SPIRE_TURN
        ? [at(edge - SPIRE.kerb, high, 0, 1), [0, SPIRE_HIGH, 0, 0, 0, 1, 1, 1]]
        : [at(edge - SPIRE.kerb, high, 0, 1), at(inner + 1.6, high, 0, 0.97), at(inner + 0.4, high, 0, 0.56), at(inner - 0.05, high, 0, 0.56)],
    };
  };
  /** The floor's picture lies flat over the tower, by the metre. */
  const flat = (p: number[]): number[] => [p[0], p[1], p[2], p[0] / FLOOR_TILE, p[2] / FLOOR_TILE, p[5], 1, 1];
  let arched = -1;
  for (let i = 1; i < steps.length; i++) {
    const [from, to] = [steps[i - 1], steps[i]];
    // Every fourth piece begins a stretch with a blind arch in it; where the wall is too low for one it is plain.
    if ((i - 1) % 4 === 0 && arch(i - 1)) arched = i + 3;
    facing((from + to) / 2);
    if (i > arched) wall(from, to, [footOf(from), footOf(to)], [topOf(from), topOf(to)]);
    // The band and the kerb are laid in blocks two pieces long.
    const tone = block(Math.floor(i / 2));
    const [before, now] = [cut(from, tone), cut(to, tone)];
    trims.quad(before.band[0], before.band[1], now.band[1], now.band[0], down);
    trims.quad(before.band[1], before.band[2], now.band[2], now.band[1], out);
    trims.quad(before.band[2], before.band[3], now.band[3], now.band[2], slope);
    trims.quad(before.kerb[0], before.kerb[1], now.kerb[1], now.kerb[0], out);
    trims.quad(before.kerb[1], before.kerb[2], now.kerb[2], now.kerb[1], up);
    trims.quad(before.kerb[2], before.kerb[3], now.kerb[3], now.kerb[2], inward);
    // Where the stair gives way to the platform one cut has a floor of four points and the next of two.
    const [a, b] = [before.floor, now.floor];
    for (let k = 0; k + 1 < Math.max(a.length, b.length); k++) {
      const [a0, a1, b0, b1] = [a[Math.min(k, a.length - 1)], a[Math.min(k + 1, a.length - 1)], b[Math.min(k, b.length - 1)], b[Math.min(k + 1, b.length - 1)]];
      floors.quad(flat(a0), flat(a1), flat(b1), flat(b0), up);
    }
  }
  // The kerb's two ends: at the stair's mouth, and where the platform's kerb stops to let the stair in.
  for (const [s, ahead] of [[0, -1], [ends, 1]] as const) {
    const [ax, az] = stairSpot(s + 0.001 * ahead, 1), [bx, bz] = stairSpot(s, 1);
    along.set(ax - bx, 0, az - bz);
    const [edge, high] = [stairOut(s), stairHigh(s)];
    const at = (reach: number, y: number): number[] => {
      const [x, z] = stairSpot(s, reach);
      return [x, y, z, reach / WALL_TILE, y / WALL_TILE, 0.9, 1, 1];
    };
    trims.quad(at(edge, high - 0.3), at(edge, high + SPIRE.kerbHigh), at(edge - SPIRE.kerb, high + SPIRE.kerbHigh), at(edge - SPIRE.kerb, high - 0.3), along);
  }
  group.add(walls.mesh(stone), trims.mesh(dressed), floors.mesh(paving));

  // The lantern house on the platform: eight columns, a ring of stone and a pointed roof of slate.
  const house = new THREE.Group();
  house.position.y = SPIRE_HIGH;
  // Of the same dressed stone as the tower's bands.
  const plain = new THREE.MeshStandardMaterial({ color: '#ddd3be', normalMap: wallMaps.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.9 });
  const slate = new THREE.MeshStandardMaterial({ color: '#4c525e', roughness: 0.85, flatShading: true });
  const brass = new THREE.MeshStandardMaterial({ color: '#c2933f', roughness: 0.42, metalness: 0.6 });
  const part = (shape: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const made = new THREE.Mesh(shape, material);
    made.position.set(x, y, z);
    house.add(made);
    return made;
  };
  obstacles.push({ x: cx, z: 0, r: 2.2 });
  const [posts, postsOut, postsHigh] = [8, 5.1, 6.4];
  for (let i = 0; i < posts; i++) {
    const turn = ((i + 0.5) / posts) * TURN;
    const [x, z] = [Math.sin(turn) * postsOut, Math.cos(turn) * postsOut];
    part(new THREE.CylinderGeometry(0.3, 0.38, postsHigh, 8), plain, x, postsHigh / 2, z);
    part(new THREE.CylinderGeometry(0.5, 0.34, 0.4, 8), plain, x, postsHigh - 0.2, z);
    obstacles.push({ x: cx + x, z, r: 0.55 });
  }
  part(new THREE.CylinderGeometry(5.9, 5.9, 0.75, 16), plain, 0, postsHigh + 0.37, 0);
  part(new THREE.ConeGeometry(6.6, 6.2, 8), slate, 0, postsHigh + 0.75 + 3.1, 0);
  part(new THREE.SphereGeometry(0.42, 8, 6), brass, 0, postsHigh + 0.75 + 6.4, 0);
  // The Great Lantern, under the roof's floor (the foot of the cone).
  const lamp = greatLantern(plain, postsHigh + 0.75);
  house.add(lamp.group);
  group.add(house);

  // It catches slowly, and breathes once it burns.
  let [wanted, burning, last] = [0, 0, 0];
  watch((on) => (wanted = on ? 1 : 0));
  return {
    group,
    tick(time) {
      const dt = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      burning += (wanted - burning) * Math.min(dt * 0.7, 1);
      const breath = 0.94 + 0.06 * Math.sin(time * 2.3) * Math.sin(time * 0.71);
      lamp.burn(burning, breath, time);
    },
  };
}

/**
 * The spire as the Drovers' Road sees it: a dark needle on the northern skyline, drawn without haze like the far
 * hills of a land. Its top shines once the lantern burns.
 */
export function farSpire(x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  const shade = new THREE.MeshBasicMaterial({ color: '#8c7a6c', fog: false });
  // Taller and nearer than the tower really is: it has to stand over the hills at the land's rim to be seen at all.
  const [turns, high] = [5, 205];
  for (let i = 0; i < turns; i++) {
    const [wide, narrow] = [34 - i * 4.6, 34 - (i + 1) * 4.6 + 0.8];
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(narrow, wide, high / turns, 14), shade);
    drum.position.y = (high / turns) * (i + 0.5);
    group.add(drum);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 26, 8), shade);
  roof.position.y = high + 22;
  group.add(roof);
  const glow = new THREE.Sprite(glowLook());
  glow.position.y = high + 5;
  glow.scale.setScalar(95);
  group.add(glow);
  watch((on) => (glow.material.opacity = on ? 0.95 : 0));
  group.position.set(x, -12, z);
  return group;
}

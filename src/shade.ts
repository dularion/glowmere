import * as THREE from 'three';

/**
 * Shadows and lamplight for the ground of a land, painted once when it is built and laid on the ground like the soft
 * shadows in the inn: nothing is worked out while the game runs. Whatever stands on the ground is named here as a
 * plain shape (a house is a block, a tree's crown a round thing on a stem), and its shadow falls the way the moon
 * shines. Lamps and lit doors add pools of warm light.
 */

/** The moon stands in the north-west, a little over half way up (the light in `world.ts`): a shadow reaches this far over the ground, east and south, for each metre its caster is high. */
const FALL: [number, number] = [0.75, 0.83];
/** How much of the sky's light is left in the deepest shadow. */
const DEEPEST = 0.3;

export interface Shade {
  /** A house: a rectangle turned like the house, its walls `eave` high, its roof rising `peak` more over its middle. */
  block(x: number, z: number, wide: number, deep: number, turn: number, eave: number, peak?: number): void;
  /** A crown or a dome: `r` wide, with its middle `high` over the ground, on a stem that is `stem` thick. */
  round(x: number, z: number, r: number, high: number, stem?: number): void;
  /** A pool of light on the ground, `r` from its middle to where it is gone. The colour is given as `#rrggbb`. */
  pool(x: number, z: number, r: number, colour: string): void;
  /**
   * Lays the finished pictures on a ground's material. Its `uv` has to run once across the whole land, west to east
   * and south to north; a ground with a texture of its own in `uv` carries such a set as `uv1` and says `channel` 1.
   */
  apply(material: THREE.MeshStandardMaterial, channel?: number): void;
}

/** A pen for a picture of a whole square land: it draws in metres, with the land's middle in the middle of the picture. */
function penOver(size: number, pixels: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const pen = canvas.getContext('2d')!;
  pen.setTransform(pixels / size, 0, 0, pixels / size, pixels / 2, pixels / 2);
  return pen;
}

/** A picture drawn with `penOver`, with its edges softened by so many pixels where the browser can blur. */
function softened(from: HTMLCanvasElement, ground: string, by: number, strength = 1): HTMLCanvasElement {
  const soft = document.createElement('canvas');
  soft.width = soft.height = from.width;
  const brush = soft.getContext('2d')!;
  brush.fillStyle = ground;
  brush.fillRect(0, 0, soft.width, soft.height);
  // A browser that cannot blur a picture shows it with the plain softness of a stretched picture.
  if ('filter' in brush) brush.filter = `blur(${by}px)`;
  brush.globalAlpha = strength;
  brush.drawImage(from, 0, 0);
  return soft;
}

export interface Verge {
  /** A paved way from one spot to another, so wide to either side of its middle line. */
  way(ax: number, az: number, bx: number, bz: number, half: number): void;
  /** A paved round, such as a square. */
  round(x: number, z: number, r: number): void;
  /** The finished picture, for a paving whose `uv` (or `uv1`, with `channel` 1) runs once across the whole land. */
  texture(channel?: number): THREE.CanvasTexture;
}

/** How far beyond its own width the ground of a paved way has to be laid, so that its frayed edge has room. */
export const VERGE = 1.8;

/**
 * Where a land is paved, as a picture to fade its paving by (an `alphaMap`): solid along the middle of each way,
 * gone a little beyond its edge, and the edge between wanders, as no way keeps to a ruled line. With the cobbles'
 * own picture (`cobbleTexture` in `textures.ts`) that makes an edge of single stones thinning out. `soft` is how
 * far the edge fades, in points of the picture (2048 across the land): less for a narrow way.
 */
export function vergeOver(size: number, soft = 8): Verge {
  const pen = penOver(size, 2048);
  pen.strokeStyle = pen.fillStyle = '#ffffff';
  pen.lineCap = pen.lineJoin = 'round';
  let made: THREE.CanvasTexture | undefined;
  // The same way wanders the same on every device: its place decides, not chance.
  const drift = (x: number, z: number, salt: number): number => Math.sin(x * 0.37 + z * 0.23 + salt) * 0.6 + Math.sin(x * 0.11 - z * 0.29 + salt * 2.3) * 0.4;
  return {
    way(ax, az, bx, bz, half) {
      const length = Math.hypot(bx - ax, bz - az);
      const [nx, nz] = [-(bz - az) / length, (bx - ax) / length];
      const steps = Math.max(Math.round(length / 2.2), 1);
      // In short stretches, each a little to one side and a little wider or narrower than the last. The two ends
      // keep their place, so ways still meet.
      const spot = (k: number): [number, number, number] => {
        const [x, z] = [ax + ((bx - ax) * k) / steps, az + ((bz - az) * k) / steps];
        const aside = k === 0 || k === steps ? 0 : drift(x, z, 1.7) * 0.5;
        return [x + nx * aside, z + nz * aside, half * 2 * (1 + 0.13 * drift(x, z, 4.1))];
      };
      for (let k = 0; k < steps; k++) {
        const [from, to] = [spot(k), spot(k + 1)];
        pen.lineWidth = (from[2] + to[2]) / 2;
        pen.beginPath();
        pen.moveTo(from[0], from[1]);
        pen.lineTo(to[0], to[1]);
        pen.stroke();
      }
    },
    round(x, z, r) {
      pen.beginPath();
      for (let k = 0; k < 48; k++) {
        const turn = (k / 48) * Math.PI * 2;
        const out = r * (1 + 0.05 * Math.sin(turn * 3 + x) + 0.035 * Math.sin(turn * 7 + z));
        pen.lineTo(x + Math.sin(turn) * out, z + Math.cos(turn) * out);
      }
      pen.fill();
    },
    texture(channel = 0) {
      made ??= new THREE.CanvasTexture(softened(pen.canvas, '#000000', soft));
      if (!channel) return made;
      const other = made.clone();
      other.channel = channel;
      return other;
    },
  };
}

/** The shadows and lights of a square land, `size` metres across, in its own coordinates with its middle at nought. */
export function shadeOver(size: number): Shade {
  const dark = penOver(size, 1024);
  const lit = penOver(size, 512);
  lit.globalCompositeOperation = 'lighter';
  const fill = (points: [number, number][]): void => {
    dark.beginPath();
    points.forEach(([x, z], i) => (i ? dark.lineTo(x, z) : dark.moveTo(x, z)));
    dark.fill();
  };
  const thrown = (x: number, z: number, high: number): [number, number] => [x + FALL[0] * high, z + FALL[1] * high];
  let maps: [THREE.CanvasTexture, THREE.CanvasTexture] | undefined;
  /** The two pictures as they are laid on the ground: the shadows softened at their edges, the lights as painted. */
  const finished = (): [THREE.CanvasTexture, THREE.CanvasTexture] => {
    if (maps) return maps;
    const glow = new THREE.CanvasTexture(lit.canvas);
    glow.colorSpace = THREE.SRGBColorSpace;
    return (maps = [new THREE.CanvasTexture(softened(dark.canvas, '#ffffff', 3, 1 - DEEPEST)), glow]);
  };
  return {
    block(x, z, wide, deep, turn, eave, peak = 0) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): [number, number] => [x + (u * wide * c) / 2 + (v * deep * s) / 2, z - (u * wide * s) / 2 + (v * deep * c) / 2]);
      const top = foot.map(([fx, fz]) => thrown(fx, fz, eave));
      const tip = thrown(x, z, eave + peak);
      fill(foot);
      fill(top);
      for (let i = 0; i < 4; i++) {
        // Each wall throws the stretch between its foot and its eave; each side of the roof the stretch up to the ridge.
        fill([foot[i], foot[(i + 1) % 4], top[(i + 1) % 4], top[i]]);
        if (peak) fill([top[i], top[(i + 1) % 4], tip]);
      }
    },
    round(x, z, r, high, stem = 0) {
      const [mx, mz] = thrown(x, z, high);
      const along = Math.atan2(FALL[1], FALL[0]);
      dark.beginPath();
      dark.ellipse(mx, mz, r * 1.25, r, along, 0, Math.PI * 2);
      dark.fill();
      if (stem) {
        const [nx, nz] = [(-Math.sin(along) * stem) / 2, (Math.cos(along) * stem) / 2];
        fill([[x + nx, z + nz], [mx + nx, mz + nz], [mx - nx, mz - nz], [x - nx, z - nz]]);
      }
    },
    pool(x, z, r, colour) {
      const fade = lit.createRadialGradient(x, z, 0, x, z, r);
      fade.addColorStop(0, `${colour}cc`);
      fade.addColorStop(0.35, `${colour}57`);
      fade.addColorStop(1, `${colour}00`);
      lit.fillStyle = fade;
      lit.fillRect(x - r, z - r, r * 2, r * 2);
    },
    apply(material, channel = 0) {
      const [shadows, lights] = finished().map((map) => {
        if (!channel) return map;
        const other = map.clone();
        other.channel = channel;
        return other;
      });
      material.aoMap = shadows;
      material.lightMap = lights;
      material.lightMapIntensity = 0.85;
      material.needsUpdate = true;
    },
  };
}

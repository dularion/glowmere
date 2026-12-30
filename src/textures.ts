import * as THREE from 'three';

/**
 * Hand-painted looking, tileable textures, drawn once at start. They are kept pale on purpose:
 * the colour comes from the material or the vertex colours, the texture adds brushwork.
 */

type Pen = CanvasRenderingContext2D;

/** Paints a picture once. `size` is the side of a square one, or its width and height. */
export function paint(size: number | readonly [number, number], base: string, draw: (pen: Pen, rand: () => number) => void): THREE.CanvasTexture {
  const [wide, high] = typeof size === 'number' ? [size, size] : size;
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = high;
  const pen = canvas.getContext('2d');
  let seed = wide * 7919 + base.length * 104729;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  if (pen) {
    pen.fillStyle = base;
    pen.fillRect(0, 0, wide, high);
    draw(pen, rand);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Runs a brush stroke nine times, shifted by the tile size, so it continues across the edges. */
function wrapped(pen: Pen, size: number, stroke: (dx: number, dy: number) => void): void {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) stroke(dx, dy);
  void pen;
}

export function grassTexture(): THREE.CanvasTexture {
  const size = 512;
  const texture = paint(size, '#dfe5d2', (pen, rand) => {
    for (let i = 0; i < 60; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 40 + rand() * 70;
      const tone = rand() < 0.5 ? '70, 110, 80' : '255, 250, 215';
      wrapped(pen, size, (dx, dy) => {
        const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        blot.addColorStop(0, `rgba(${tone}, 0.22)`);
        blot.addColorStop(1, `rgba(${tone}, 0)`);
        pen.fillStyle = blot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    pen.lineCap = 'round';
    const tones = ['rgba(60, 96, 66, 0.42)', 'rgba(255, 255, 228, 0.5)', 'rgba(74, 140, 122, 0.36)', 'rgba(120, 150, 70, 0.4)'];
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const lean = (rand() - 0.5) * 0.9;
      const length = 7 + rand() * 13;
      pen.strokeStyle = tones[Math.floor(rand() * tones.length)];
      pen.lineWidth = 1.2 + rand() * 1.8;
      wrapped(pen, size, (dx, dy) => {
        pen.beginPath();
        pen.moveTo(x + dx, y + dy);
        pen.quadraticCurveTo(x + dx + lean * length * 0.3, y + dy - length * 0.6, x + dx + lean * length, y + dy - length);
        pen.stroke();
      });
    }
  });
  return texture;
}

/**
 * The surface of dressed stone, for its picture and for its relief alike, so that the two agree: clouds of lighter
 * and darker stone, the faint bands it was laid down in, fine grain, small pits, and a few hairline cracks that
 * wander and fork. Every step asks the dice the same way whichever of the two is painted.
 */
function dressStone(pen: Pen, rand: () => number, size: number, relief: boolean): void {
  const cloud = (r: number, strength: number): void => {
    const [x, y] = [rand() * size, rand() * size];
    const tone = rand() < 0.5 ? (relief ? '36, 36, 36' : '62, 66, 80') : relief ? '224, 224, 224' : '255, 250, 236';
    wrapped(pen, size, (dx, dy) => {
      const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      blot.addColorStop(0, `rgba(${tone}, ${strength})`);
      blot.addColorStop(1, `rgba(${tone}, 0)`);
      pen.fillStyle = blot;
      pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    });
  };
  for (let i = 0; i < 26; i++) cloud(34 + rand() * 60, 0.13);
  for (let i = 0; i < 130; i++) cloud(6 + rand() * 16, 0.12);
  pen.lineCap = pen.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    const [y, waves, lift, phase] = [rand() * size, 1 + Math.floor(rand() * 3), 3 + rand() * 8, rand() * 6.28];
    pen.strokeStyle = rand() < 0.5 ? (relief ? 'rgba(24, 24, 24, 0.1)' : 'rgba(66, 70, 84, 0.07)') : relief ? 'rgba(236, 236, 236, 0.1)' : 'rgba(255, 252, 240, 0.09)';
    pen.lineWidth = 3 + rand() * 9;
    for (const dy of [-size, 0, size]) {
      pen.beginPath();
      for (let x = -8; x <= size + 8; x += 6) pen.lineTo(x, y + dy + Math.sin((x / size) * Math.PI * 2 * waves + phase) * lift);
      pen.stroke();
    }
  }
  for (let i = 0; i < 2600; i++) {
    pen.fillStyle = rand() < 0.45 ? (relief ? 'rgba(238, 238, 238, 0.16)' : 'rgba(255, 253, 244, 0.2)') : relief ? 'rgba(18, 18, 18, 0.16)' : 'rgba(54, 56, 66, 0.15)';
    pen.fillRect(rand() * size, rand() * size, 0.8 + rand() * 1.2, 0.8 + rand() * 1.2);
  }
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [rand() * size, rand() * size, 0.9 + rand() * 1.5];
    wrapped(pen, size, (dx, dy) => {
      // A pit is dark, and its far lip catches the light.
      pen.fillStyle = relief ? 'rgba(0, 0, 0, 0.5)' : 'rgba(48, 50, 60, 0.3)';
      pen.beginPath();
      pen.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = relief ? 'rgba(240, 240, 240, 0.3)' : 'rgba(255, 253, 244, 0.3)';
      pen.beginPath();
      pen.arc(x + dx + r * 0.7, y + dy + r * 0.7, r * 0.55, 0, Math.PI * 2);
      pen.fill();
    });
  }
  pen.strokeStyle = relief ? 'rgba(0, 0, 0, 0.5)' : 'rgba(50, 52, 62, 0.28)';
  pen.lineWidth = 0.7;
  const crack = (x: number, y: number, way: number, long: number, forks: boolean): void => {
    const path: [number, number][] = [[x, y]];
    for (let gone = 0; gone < long; gone += 3) {
      way += (rand() - 0.5) * 0.9;
      [x, y] = [x + Math.cos(way) * 3, y + Math.sin(way) * 3];
      path.push([x, y]);
      const fork = rand();
      if (forks && fork < 0.05) crack(x, y, way + (fork < 0.025 ? 0.9 : -0.9), long * 0.35, false);
    }
    wrapped(pen, size, (dx, dy) => {
      pen.beginPath();
      path.forEach(([px, py], k) => (k ? pen.lineTo(px + dx, py + dy) : pen.moveTo(px + dx, py + dy)));
      pen.stroke();
    });
  };
  for (let i = 0; i < 5; i++) crack(rand() * size, rand() * size, rand() * 6.28, 30 + rand() * 60, true);
}

/** Dressed stone: see `dressStone`. Pale, so that whatever it is laid on gives the colour. */
export function stoneTexture(): THREE.CanvasTexture {
  return paint(256, '#e3e1dc', (pen, rand) => dressStone(pen, rand, 256, false));
}

/** How the surface of dressed stone rises and falls, for the light to catch. It lies exactly over `stoneTexture`. */
export function stoneRelief(): THREE.CanvasTexture {
  const relief = paint(256, '#7f7f7f', (pen, rand) => dressStone(pen, rand, 256, true));
  relief.colorSpace = THREE.NoColorSpace;
  return relief;
}

export function grainTexture(dark: boolean): THREE.CanvasTexture {
  const size = 256;
  return paint(size, dark ? '#cfc4b8' : '#efece4', (pen, rand) => {
    pen.lineCap = 'round';
    for (let i = 0; i < (dark ? 420 : 260); i++) {
      const x = rand() * size;
      const y = rand() * size;
      const length = 30 + rand() * 90;
      const sway = (rand() - 0.5) * 10;
      pen.strokeStyle = rand() < 0.6 ? `rgba(50, 34, 26, ${dark ? 0.4 : 0.14})` : `rgba(255, 246, 228, ${dark ? 0.3 : 0.4})`;
      pen.lineWidth = dark ? 1.5 + rand() * 3.5 : 1 + rand() * 2;
      wrapped(pen, size, (dx, dy) => {
        pen.beginPath();
        pen.moveTo(x + dx, y + dy);
        pen.quadraticCurveTo(x + dx + sway, y + dy + length / 2, x + dx, y + dy + length);
        pen.stroke();
      });
    }
  });
}

/** Rows of pointed leaf scales for the roofs. */
export function scaleTexture(): THREE.CanvasTexture {
  const size = 256;
  const texture = paint(size, '#c9d6d4', (pen) => {
    const columns = 4;
    const rows = 4;
    const w = size / columns;
    const h = size / rows;
    for (let row = rows; row >= -1; row--) {
      for (let column = -1; column <= columns; column++) {
        const x = column * w + (row % 2 ? w / 2 : 0);
        const y = row * h;
        const shade = pen.createLinearGradient(0, y, 0, y + h * 1.5);
        shade.addColorStop(0, '#f4faf8');
        shade.addColorStop(1, '#9fb5b3');
        pen.fillStyle = shade;
        pen.strokeStyle = 'rgba(10, 46, 52, 0.55)';
        pen.lineWidth = 3;
        pen.beginPath();
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + w * 0.04, y + h * 1.05, x + w / 2, y + h * 1.55);
        pen.quadraticCurveTo(x + w * 0.96, y + h * 1.05, x + w, y);
        pen.closePath();
        pen.fill();
        pen.stroke();
        pen.strokeStyle = 'rgba(10, 46, 52, 0.25)';
        pen.lineWidth = 1.5;
        pen.beginPath();
        pen.moveTo(x + w / 2, y + h * 0.2);
        pen.lineTo(x + w / 2, y + h * 1.45);
        pen.stroke();
      }
    }
  });
  return texture;
}

/** How a town paves its ways: in even courses of cut stones, or with stones as they were found, each fitted to its neighbours. */
export type Paving = 'coursed' | 'natural';

interface Cobble {
  /** The stone's corners, a joint's width in from its neighbours. */
  outline: [number, number][];
  /** How far each corner is rounded off, how light the stone is from 0 to 1, and how warm or cold its grey from -1 to 1. */
  round: number;
  tone: number;
  warm: number;
  /** How firmly it sits, from 0 to 1: where paving frays out at its edge, the loose stones are missing first. */
  firm: number;
}

const COBBLES = 512;
const laid = new Map<Paving, Cobble[]>();
/**
 * Where the stones of one piece of cobbled ground lie. Worked out once for each kind of paving, so that its picture
 * and its relief agree. Stones run on across the edges, so the piece repeats.
 */
function cobbles(kind: Paving): Cobble[] {
  const known = laid.get(kind);
  if (known) return known;
  let seed = kind === 'coursed' ? 90210 : 41077;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 100000) / 100000;
  const stones: Cobble[] = [];
  if (kind === 'coursed') {
    // Eighteen courses, each of stones of uneven width and set off against the course before.
    const course = COBBLES / 18;
    for (let row = 0; row < 18; row++) {
      let x = rand() * 30;
      for (let left = COBBLES; left > 0; ) {
        // What is left at the end of a course makes one stone, or two of a size: never a sliver.
        const w = left >= 60 ? 20 + rand() * 20 : left >= 40 ? left / 2 : left;
        const y = row * course + (rand() - 0.5) * 2;
        stones.push({ outline: [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + course - 2], [x + 2, y + course - 2]], round: 5 + rand() * 5, tone: rand(), warm: 0, firm: rand() });
        x += w;
        left -= w;
      }
    }
  } else {
    // Stones as they were found: scattered middles, a few of them left out so that their neighbours grow large,
    // and each stone takes the ground that is nearer to its middle than to any other.
    const cell = COBBLES / 12;
    const middles: [number, number][] = [];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (rand() > 0.1) middles.push([(i + 0.5 + (rand() - 0.5) * 0.86) * cell, (j + 0.5 + (rand() - 0.5) * 0.86) * cell]);
    for (const [mx, my] of middles) {
      let shape: [number, number][] = [[mx - cell * 2.4, my - cell * 2.4], [mx + cell * 2.4, my - cell * 2.4], [mx + cell * 2.4, my + cell * 2.4], [mx - cell * 2.4, my + cell * 2.4]];
      for (const [ox, oy] of middles) {
        for (const sx of [-COBBLES, 0, COBBLES]) for (const sy of [-COBBLES, 0, COBBLES]) {
          const [nx, ny] = [ox + sx - mx, oy + sy - my];
          const far = Math.hypot(nx, ny);
          if (far < 0.01 || far > cell * 3.4) continue;
          // Cut away what lies beyond the line half way to this neighbour.
          const side = (point: [number, number]): number => (point[0] - mx) * nx + (point[1] - my) * ny - (far * far) / 2;
          const cut: [number, number][] = [];
          shape.forEach((here, k) => {
            const next = shape[(k + 1) % shape.length];
            const [a, b] = [side(here), side(next)];
            if (a <= 0) cut.push(here);
            if (a <= 0 !== b <= 0) cut.push([here[0] + ((next[0] - here[0]) * a) / (a - b), here[1] + ((next[1] - here[1]) * a) / (a - b)]);
          });
          shape = cut;
        }
      }
      if (shape.length < 3) continue;
      const [cx, cy] = [shape.reduce((sum, point) => sum + point[0], 0) / shape.length, shape.reduce((sum, point) => sum + point[1], 0) / shape.length];
      // A joint's width in from every neighbour.
      const outline = shape.map(([x, y]): [number, number] => {
        const out = Math.hypot(x - cx, y - cy) || 1;
        return [cx + ((x - cx) * Math.max(out - 3.4, 1)) / out, cy + ((y - cy) * Math.max(out - 3.4, 1)) / out];
      });
      stones.push({ outline, round: 16, tone: rand(), warm: rand() * 2 - 1, firm: rand() });
    }
  }
  laid.set(kind, stones);
  return stones;
}

/** Traces every cobble with its corners rounded off, once for each place where it shows: a stone that lies over an edge shows on the far side too. */
function eachCobble(pen: Pen, kind: Paving, draw: (stone: Cobble, x: number, y: number, w: number, h: number) => void): void {
  for (const stone of cobbles(kind)) {
    const xs = stone.outline.map((point) => point[0]);
    const ys = stone.outline.map((point) => point[1]);
    const [x, y, w, h] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    for (const dx of [-COBBLES, 0, COBBLES]) for (const dy of [-COBBLES, 0, COBBLES]) {
      if (x + dx > COBBLES || x + w + dx < 0 || y + dy > COBBLES || y + h + dy < 0) continue;
      pen.beginPath();
      stone.outline.forEach((corner, k) => {
        const [before, after] = [stone.outline[(k + stone.outline.length - 1) % stone.outline.length], stone.outline[(k + 1) % stone.outline.length]];
        // The round begins and ends so far from the corner along its two sides, and at most half way along each.
        const towards = (other: [number, number]): [number, number] => {
          const share = Math.min(stone.round / (Math.hypot(other[0] - corner[0], other[1] - corner[1]) || 1), 0.5);
          return [corner[0] + (other[0] - corner[0]) * share + dx, corner[1] + (other[1] - corner[1]) * share + dy];
        };
        const [from, to] = [towards(before), towards(after)];
        if (k) pen.lineTo(from[0], from[1]);
        else pen.moveTo(from[0], from[1]);
        pen.quadraticCurveTo(corner[0] + dx, corner[1] + dy, to[0], to[1]);
      });
      pen.closePath();
      draw(stone, x + dx, y + dy, w, h);
    }
  }
}

/**
 * Cobbled ground: rounded stones, no two of one grey, worn lighter on one side, with dark joints and a little moss
 * in them. The picture is also see-through in degrees: the joints almost wholly, each stone the less the firmer it
 * sits (never more than half). Ground that is laid solid takes no notice. Ground that cuts away what is fainter
 * than `FRAYED`, and fades towards its edge, shows what lies under it in the joints and loses its stones one by
 * one at the edge.
 */
export function cobbleTexture(kind: Paving = 'coursed'): THREE.CanvasTexture {
  return paint(COBBLES, 'transparent', (pen, rand) => {
    eachCobble(pen, kind, (stone, x, y, w, h) => {
      const grey = 196 + stone.tone * 48;
      const [red, blue] = [grey + 10 + stone.warm * 9, grey - stone.warm * 12];
      const worn = pen.createLinearGradient(x, y, x + w * 0.4, y + h);
      worn.addColorStop(0, `rgb(${red}, ${grey + 8}, ${blue})`);
      worn.addColorStop(1, `rgb(${red - 30}, ${grey - 22}, ${blue - 28})`);
      pen.fillStyle = worn;
      pen.fill();
      // Its dark rim, pits and flecks are kept on the stone, so nothing of it is left behind where it is missing.
      pen.save();
      pen.clip();
      pen.strokeStyle = 'rgba(52, 48, 44, 0.45)';
      pen.lineWidth = 2.8;
      pen.stroke();
      for (let k = 0; k < 4; k++) {
        pen.fillStyle = rand() < 0.5 ? 'rgba(60, 56, 52, 0.22)' : 'rgba(255, 252, 244, 0.25)';
        pen.fillRect(x + 3 + rand() * (w - 6), y + 3 + rand() * (h - 6), 1.5 + rand() * 2, 1.5 + rand() * 2);
      }
      pen.restore();
    });
    pen.globalCompositeOperation = 'destination-in';
    eachCobble(pen, kind, (stone, x, y, w, h) => {
      pen.save();
      pen.clip();
      pen.fillStyle = `rgba(0, 0, 0, ${0.5 + stone.firm * 0.5})`;
      pen.fillRect(x - 1, y - 1, w + 2, h + 2);
      pen.restore();
    });
    // The joints lie behind the stones: trodden earth.
    pen.globalCompositeOperation = 'destination-over';
    pen.fillStyle = kind === 'coursed' ? 'rgba(141, 135, 124, 0.12)' : 'rgba(124, 120, 108, 0.12)';
    pen.fillRect(0, 0, COBBLES, COBBLES);
    pen.globalCompositeOperation = 'source-over';
    // Moss grows where three stones meet. Found stones leave more room for it than cut ones.
    const stones = cobbles(kind);
    for (let k = 0; k < (kind === 'coursed' ? 70 : 130); k++) {
      const corners = stones[Math.floor(rand() * stones.length)].outline;
      const [x, y] = corners[Math.floor(rand() * corners.length)];
      const r = 3 + rand() * 6;
      wrapped(pen, COBBLES, (dx, dy) => {
        const moss = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        moss.addColorStop(0, 'rgba(86, 112, 70, 0.5)');
        moss.addColorStop(1, 'rgba(86, 112, 70, 0)');
        pen.fillStyle = moss;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
  });
}

/** What is fainter than this is cut away from cobbled ground that frays at its edge (see `cobbleTexture`). */
export const FRAYED = 0.3;

/** How high cobbled ground stands, for the light to catch: each stone a low dome, the joints deep between them. */
export function cobbleRelief(kind: Paving = 'coursed'): THREE.CanvasTexture {
  const relief = paint(COBBLES, '#1c1c1c', (pen) => {
    eachCobble(pen, kind, (stone, x, y, w, h) => {
      const top = 150 + stone.tone * 70;
      const dome = pen.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, Math.max(w, h) * 0.62);
      dome.addColorStop(0, `rgb(${top}, ${top}, ${top})`);
      dome.addColorStop(1, `rgb(${top * 0.45}, ${top * 0.45}, ${top * 0.45})`);
      pen.fillStyle = dome;
      pen.fill();
    });
  });
  relief.colorSpace = THREE.NoColorSpace;
  return relief;
}

/**
 * A climbing rose on clear ground: a stem that winds up the middle, leaves in fives on short shoots, blossoms and
 * buds. It is drawn twice as tall as it is wide and repeats upwards, so a strip of it climbs as high as a wall goes.
 */
export function roseTexture(): THREE.CanvasTexture {
  const size = 256;
  const tall = size * 2;
  return paint(size, 'transparent', (pen, rand) => {
    pen.scale(1, size / tall);
    pen.lineCap = pen.lineJoin = 'round';
    const stem = (y: number): number => size / 2 + Math.sin((y / tall) * Math.PI * 2) * 30 + Math.sin((y / tall) * Math.PI * 4 + 1) * 10;
    // Whatever is drawn is drawn three times, a picture's height apart, so that it carries on across the edge.
    const thrice = (draw: () => void): void => {
      for (const shift of [-tall, 0, tall]) {
        pen.save();
        pen.translate(0, shift);
        draw();
        pen.restore();
      }
    };
    const leaf = (x: number, y: number, turn: number, long: number, tone: string): void => thrice(() => {
      pen.translate(x, y);
      pen.rotate(turn);
      pen.fillStyle = tone;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.quadraticCurveTo(long * 0.45, -long * 0.42, long, 0);
      pen.quadraticCurveTo(long * 0.45, long * 0.42, 0, 0);
      pen.fill();
      pen.strokeStyle = 'rgba(24, 44, 22, 0.75)';
      pen.lineWidth = 1.6;
      pen.beginPath();
      pen.moveTo(2, 0);
      pen.lineTo(long * 0.9, 0);
      pen.stroke();
    });
    const blossom = (x: number, y: number, r: number): void => thrice(() => {
      pen.fillStyle = '#6f1a22';
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
      pen.fill();
      for (const [ring, petals, tone] of [[0.62, 5, '#a02a33'], [0.34, 4, '#c9434b']] as const) {
        pen.fillStyle = tone;
        for (let k = 0; k < petals; k++) {
          pen.beginPath();
          pen.arc(x + Math.sin((k / petals) * Math.PI * 2 + ring * 5) * r * ring, y + Math.cos((k / petals) * Math.PI * 2 + ring * 5) * r * ring, r * 0.46, 0, Math.PI * 2);
          pen.fill();
        }
      }
      pen.fillStyle = '#ec7a72';
      pen.beginPath();
      pen.arc(x, y, r * 0.24, 0, Math.PI * 2);
      pen.fill();
      pen.strokeStyle = 'rgba(80, 14, 22, 0.7)';
      pen.lineWidth = 1.8;
      pen.beginPath();
      pen.arc(x, y, r * 0.5, 0.4, 3.6);
      pen.stroke();
    });
    for (const [width, tone, aside] of [[9, '#43361f', 0], [3, '#6b5631', -2]] as const) {
      pen.strokeStyle = tone;
      pen.lineWidth = width;
      pen.beginPath();
      for (let y = -12; y <= tall + 12; y += 6) pen.lineTo(stem(y) + aside, y);
      pen.stroke();
    }
    const greens = ['#38602e', '#4a7836', '#628f3d'];
    // A shoot every hand's breadth, to the left and the right in turn: five leaves on it, or a blossom at its end.
    for (let n = 0; n < 12; n++) {
      const y = (n + 0.5) * (tall / 12) + (rand() - 0.5) * 10;
      const side = n % 2 ? 1 : -1;
      const [fromX, toX, toY] = [stem(y), stem(y) + side * (52 + rand() * 26), y - 22 - rand() * 22];
      thrice(() => {
        pen.strokeStyle = '#4e5a2c';
        pen.lineWidth = 4;
        pen.beginPath();
        pen.moveTo(fromX, y);
        pen.quadraticCurveTo(fromX + side * 14, toY + 4, toX, toY);
        pen.stroke();
      });
      const out = Math.atan2(toY - y, toX - fromX);
      for (const [along, lean] of [[0.45, -1], [0.45, 1], [0.8, -1], [0.8, 1], [1, 0]] as const) {
        leaf(fromX + (toX - fromX) * along, y + (toY - y) * along, out + lean * (0.95 + rand() * 0.3), 30 + rand() * 12 + (lean ? 0 : 8), greens[Math.floor(rand() * greens.length)]);
      }
      if (n % 3 !== 1) blossom(toX + side * (n % 3 ? -30 : 6), toY + (n % 3 ? 30 : -4), 17 + rand() * 7);
      else thrice(() => {
        // A bud: a red tip in a green cup.
        pen.fillStyle = '#a02a33';
        pen.beginPath();
        pen.ellipse(fromX - side * 26, y + 16, 7, 11, side * 0.5, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = '#4a7836';
        pen.beginPath();
        pen.ellipse(fromX - side * 22, y + 23, 7, 6, side * 0.5, 0, Math.PI * 2);
        pen.fill();
      });
    }
  });
}

/** A round, soft-edged dot for stars. */
export function softDot(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  if (pen) {
    const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

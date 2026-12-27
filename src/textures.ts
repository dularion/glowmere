import * as THREE from 'three';

/**
 * Hand-painted looking, tileable textures, drawn once at start. They are kept pale on purpose:
 * the colour comes from the material or the vertex colours, the texture adds brushwork.
 */

type Pen = CanvasRenderingContext2D;

function paint(size: number, base: string, draw: (pen: Pen, rand: () => number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  let seed = size * 7919 + base.length * 104729;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  if (pen) {
    pen.fillStyle = base;
    pen.fillRect(0, 0, size, size);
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

export function stoneTexture(): THREE.CanvasTexture {
  const size = 256;
  return paint(size, '#e3e1dc', (pen, rand) => {
    for (let i = 0; i < 260; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 26;
      const tone = rand() < 0.55 ? '60, 66, 78' : '255, 252, 240';
      wrapped(pen, size, (dx, dy) => {
        const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        blot.addColorStop(0, `rgba(${tone}, 0.2)`);
        blot.addColorStop(1, `rgba(${tone}, 0)`);
        pen.fillStyle = blot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    pen.strokeStyle = 'rgba(40, 46, 58, 0.35)';
    pen.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      let x = rand() * size;
      let y = rand() * size;
      pen.beginPath();
      pen.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rand() - 0.5) * 26;
        y += (rand() - 0.5) * 26;
        pen.lineTo(x, y);
      }
      pen.stroke();
    }
  });
}

/** Long strokes running up the tile: bark, and paler for planed wood. */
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

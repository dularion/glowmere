import * as THREE from 'three';
import type { ranger } from './ranger.ts';

export type Elf = ReturnType<typeof ranger>;

/** A name floating above a figure. Drawn to a canvas, so a name can never become markup. */
export function nameplate(name: string, color: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const font = "600 54px 'Cormorant Garamond', Georgia, serif";
  // The plate is as wide as its words: a long name or trade ("Harbourmaster Ondra Vane") was cut off at both ends
  // on a plate of one fixed width. The letters keep their size, the plate grows.
  const ruler = canvas.getContext('2d');
  if (ruler) ruler.font = font;
  canvas.width = Math.max(512, Math.ceil((ruler?.measureText(name).width ?? 0) + 40));
  canvas.height = 96;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.font = font;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineWidth = 8;
    pen.strokeStyle = 'rgba(10, 18, 22, 0.85)';
    pen.strokeText(name, canvas.width / 2, 50);
    pen.fillStyle = color;
    pen.fillText(name, canvas.width / 2, 50);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set((1.7 * canvas.width) / 512, 0.32, 1);
  sprite.position.y = 2.15;
  return sprite;
}

/** The names that float over houses, and whether they show: the opening tells its story over a land without them. */
const HOUSE_SIGNS: THREE.Sprite[] = [];
let houseSignsShown = true;
/** The name over a house: a name plate in the houses' gold, `size` times as large as a person's. */
export function houseSign(name: string, size = 2.1): THREE.Sprite {
  const sign = nameplate(name, '#ffe3a3');
  sign.scale.multiplyScalar(size);
  sign.visible = houseSignsShown;
  HOUSE_SIGNS.push(sign);
  return sign;
}
/** Shows the names over all houses, or puts them away. */
export function showHouseSigns(on: boolean): void {
  houseSignsShown = on;
  for (const sign of HOUSE_SIGNS) sign.visible = on;
}

let blobMap: THREE.CanvasTexture | null = null;

/** A soft dark patch on the ground under a figure. It stands in for a cast shadow. */
export function blobShadow(radius: number): THREE.Mesh {
  if (!blobMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext('2d');
    if (pen) {
      const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
      fade.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 64, 64);
    }
    blobMap = new THREE.CanvasTexture(canvas);
  }
  const blob = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.04;
  return blob;
}

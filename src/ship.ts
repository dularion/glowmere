import * as THREE from 'three';
import { Parts } from './townparts.ts';
import { DECK, SEA } from './isleplan.ts';

/**
 * The Brine Lark: a broad trader of dark tarred planks with one mast, a cream sail and a small jib, a wheel aft,
 * lanterns fore and aft. It is built round its own middle with the bow towards -z; the deck lies at `DECK.top`
 * and the water at `SEA`, as on the crossing. Moored at a pier or a landing stage it is the same ship, sail furled.
 *
 * A `wreck` is what the sea left of a ship of the same build: the hull alone, its mast broken off.
 */
export function ship(look: { furled?: boolean; wreck?: boolean } = {}): THREE.Group {
  const hullWood = new THREE.MeshStandardMaterial({ color: look.wreck ? '#4a4038' : '#4a3426', roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const planks = new THREE.MeshStandardMaterial({ color: look.wreck ? '#6a5e50' : '#a8885a', roughness: 1, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: '#2f6f6a', roughness: 0.8, flatShading: true });
  const spar = new THREE.MeshStandardMaterial({ color: '#6a4a30', roughness: 1, flatShading: true });
  const cloth = new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 1, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.35, metalness: 0.8 });
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd9a0' });
  const parts = new Parts();

  // The hull: sections from the square stern to the pointed bow, each from one rail down round the bilge to the
  // keel and up the other side.
  const [stern, bow] = [DECK.stern + 1.1, DECK.bow - 2.2];
  const rail = DECK.top + 0.85;
  const half = (t: number): number => (t < 0.14 ? 2.3 + (0.75 * t) / 0.14 : 3.05 * (1 - ((t - 0.14) / 0.86) ** 2.3));
  // The sheer: the rail rises towards bow and stern.
  const sheer = (t: number): number => rail + 0.7 * (2 * t - 1) ** 2;
  const stations = 16;
  const ring = (t: number): [number, number, number][] => {
    const [w, top, z] = [Math.max(half(t), 0.02), sheer(t), stern + (bow - stern) * t];
    const side: [number, number][] = [[w, top], [w * 0.97, SEA + 0.5], [w * 0.74, SEA - 0.9], [0, SEA - 1.5]];
    return [...side.map(([x, y]): [number, number, number] => [x, y, z]), ...side.slice(0, -1).reverse().map(([x, y]): [number, number, number] => [-x, y, z])];
  };
  const position: number[] = [], index: number[] = [];
  for (let i = 0; i <= stations; i++) for (const point of ring(i / stations)) position.push(...point);
  for (let i = 0; i < stations; i++) for (let k = 0; k < 6; k++) {
    const [a, b] = [i * 7 + k, (i + 1) * 7 + k];
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // The transom closes the stern.
  for (let k = 1; k < 6; k++) index.push(0, k, k + 1);
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  hull.setIndex(index);
  hull.computeVertexNormals();
  parts.add(hullWood, hull);
  // A painted strake under the rail, and the deck.
  for (const side of [-1, 1]) parts.add(trim, new THREE.BoxGeometry(0.08, 0.22, stern - bow - 4).translate(side * 3.02, rail - 0.45, (stern + bow) / 2 + 1.2));
  const deck = new THREE.Shape();
  deck.moveTo(-2.25, -stern + 0.1);
  for (let i = 0; i <= 12; i++) { const t = i / 12; deck.lineTo(-half(t) + 0.1, -(stern + (bow - stern) * t)); }
  for (let i = 12; i >= 0; i--) { const t = i / 12; deck.lineTo(half(t) - 0.1, -(stern + (bow - stern) * t)); }
  parts.add(planks, new THREE.ShapeGeometry(deck).rotateX(-Math.PI / 2).translate(0, DECK.top - 0.02, 0));

  if (look.wreck) {
    // A stump of the mast and a few ribs showing where the planks are gone.
    parts.add(spar, new THREE.CylinderGeometry(0.2, 0.24, 2.6, 7).rotateZ(0.5).translate(0.6, DECK.top + 1, -1));
    for (let i = 0; i < 5; i++) parts.add(spar, new THREE.TorusGeometry(2.4 - i * 0.1, 0.09, 4, 8, Math.PI).rotateZ(Math.PI).translate(0, DECK.top + 0.2, -6.5 + i * 0.9));
    return parts.build();
  }

  // Mast, yard and sail: set and bellied at sea, furled along the yard in harbour.
  const mast = 12.5;
  parts.add(spar, new THREE.CylinderGeometry(0.13, 0.2, mast, 8).translate(0, DECK.top + mast / 2, -1));
  parts.add(spar, new THREE.CylinderGeometry(0.07, 0.09, 6.4, 6).rotateZ(Math.PI / 2).translate(0, DECK.top + 10.2, -1.15));
  parts.add(spar, new THREE.CylinderGeometry(0.4, 0.32, 0.5, 8).translate(0, DECK.top + 9, -1));
  if (look.furled) parts.add(cloth, new THREE.CylinderGeometry(0.24, 0.24, 6, 7).rotateZ(Math.PI / 2).translate(0, DECK.top + 9.95, -1.2));
  else {
    const sail = new THREE.PlaneGeometry(6, 7.4, 6, 6);
    const at = sail.attributes.position as THREE.BufferAttribute;
    // The wind fills it from behind: fullest in the middle.
    for (let i = 0; i < at.count; i++) at.setZ(i, -1.1 * (1 - (at.getX(i) / 3) ** 2) * (1 - (at.getY(i) / 3.7) ** 2));
    sail.computeVertexNormals();
    parts.add(cloth, sail.translate(0, DECK.top + 6.4, -1.3));
    const jib = new THREE.BufferGeometry();
    jib.setAttribute('position', new THREE.Float32BufferAttribute([0, DECK.top + 10.6, -1.2, 0, DECK.top + 1.6, bow + 0.6, 0.5, DECK.top + 2.4, -2.6], 3));
    jib.computeVertexNormals();
    parts.add(cloth, jib);
  }
  parts.add(spar, new THREE.CylinderGeometry(0.06, 0.09, 4.2, 6).rotateX(-1.2).translate(0, DECK.top + 1.4, bow + 0.4));
  // A pennant at the masthead, the wheel aft, a deckhouse hatch, two casks and a coil of rope.
  parts.add(trim, new THREE.PlaneGeometry(1.5, 0.45).translate(0.8, DECK.top + mast + 0.1, -1));
  parts.add(spar, new THREE.TorusGeometry(0.46, 0.05, 5, 12).translate(0, DECK.top + 1.0, DECK.stern - 1.3));
  for (let i = 0; i < 4; i++) parts.add(spar, new THREE.BoxGeometry(1.1, 0.05, 0.05).rotateZ((i * Math.PI) / 4).translate(0, DECK.top + 1.0, DECK.stern - 1.3));
  parts.add(spar, new THREE.BoxGeometry(0.16, 1.0, 0.16).translate(0, DECK.top + 0.5, DECK.stern - 1.18));
  parts.add(spar, new THREE.BoxGeometry(1.5, 0.3, 1.2).translate(0, DECK.top + 0.15, 2.6));
  for (const [x, z] of [[-1.6, 4.4], [-1.9, 3.4]]) parts.add(spar, new THREE.CylinderGeometry(0.34, 0.3, 0.8, 9).translate(x, DECK.top + 0.4, z));
  parts.add(cloth, new THREE.TorusGeometry(0.34, 0.09, 5, 12).rotateX(Math.PI / 2).translate(1.7, DECK.top + 0.1, -4.2));
  // Rail posts and the lanterns at bow and stern.
  for (const side of [-1, 1]) for (let z = DECK.stern; z > DECK.bow + 2; z -= 2.2) parts.add(spar, new THREE.BoxGeometry(0.09, 0.9, 0.09).translate(side * (half((stern - z) / (stern - bow)) - 0.05), DECK.top + 0.45, z));
  const lamps: [number, number, number][] = [[0, DECK.top + 2.3, DECK.stern + 0.7], [0, DECK.top + 2.0, bow + 1.5]];
  for (const [x, y, z] of lamps) {
    parts.add(brass, new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5).translate(x, y - 0.8, z));
    parts.add(brass, new THREE.ConeGeometry(0.2, 0.18, 6).translate(x, y + 0.26, z));
    parts.add(lit, new THREE.CylinderGeometry(0.13, 0.15, 0.32, 6).translate(x, y, z));
  }
  const group = parts.build();
  for (const [x, y, z] of lamps) {
    const light = new THREE.PointLight('#ffc37a', 9, 14, 2);
    light.position.set(x, y, z);
    group.add(light);
  }
  return group;
}

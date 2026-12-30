import * as THREE from 'three';

/**
 * The spirit walk (Antonia, 2026-12-30: "if you die, you actually don't immediately respawn but you respawn at
 * the nearest graveyard ... Then you walk there as a ghost ... Only when you're in the vicinity can you press
 * Respond and then the ghost that you were walking as turns into a human"; "everything is sort of gray ... The
 * character is semi-transparent"). Whoever is beaten leaves the body lying where it fell and rises as a spirit at
 * the nearest graveyard (`nearestGraves` in src/lands.ts). The world is grey for a spirit and whispers; nothing
 * sees it and it can touch nothing but doors. Near the body it can rise again, and stands there alive.
 *
 * The state itself is the fight code's (`spirit`, `haunt`, `rise` in src/combat.ts) and the game's (`remains` in
 * src/main.ts); here are the numbers and the looks.
 */

/** How near its body a spirit has to stand to rise again, in metres, and how much of its health it rises with. */
export const RISE_REACH = 18;
export const RISE_HEALTH = 0.5;

/** How much of a spirit's figure is there to see, and the pale tone its colours are drawn towards. */
const THIN = 0.42;
const PALE = new THREE.Color('#cfe6ff');

interface Worn {
  solid: THREE.Material;
  pale: THREE.Material;
}

function paleOf(solid: THREE.Material): THREE.Material {
  const pale = solid.clone();
  pale.transparent = true;
  pale.opacity = solid.opacity * THIN;
  // A copy does not bring the shader changes along (the body's two-sided picture, hair that sways).
  pale.onBeforeCompile = solid.onBeforeCompile;
  pale.customProgramCacheKey = solid.customProgramCacheKey;
  const tinted = pale as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color };
  tinted.color?.lerp(PALE, 0.45);
  tinted.emissive?.lerp(PALE, 0.18);
  return pale;
}

/** New gear paints the body's picture onto whatever material the shape wears: put on the pale copy, it belongs to the solid one too. */
function settle({ solid, pale }: Worn): void {
  const [from, to] = [pale as THREE.MeshStandardMaterial, solid as THREE.MeshStandardMaterial];
  if (from.map === to.map) return;
  Object.assign(to, { map: from.map, metalnessMap: from.metalnessMap, roughnessMap: from.roughnessMap, metalness: from.metalness });
  to.needsUpdate = true;
}

/**
 * Draws a figure as a spirit, half see-through and pale, or as it was. The figure's own materials are left alone:
 * some are shared with every other figure (a sword's steel), so each of its shapes wears a pale copy for the time.
 * Called every frame; it goes through the figure only when the state changes, and now and then while it lasts, so
 * that gear put on meanwhile turns pale too.
 */
export function ghostly(figure: THREE.Object3D, on: boolean, dt: number): void {
  const state = (figure.userData.spirit ??= { on: false, since: 0 }) as { on: boolean; since: number };
  if (!on && !state.on) return;
  state.since += dt;
  if (on === state.on && state.since < 0.7) return;
  state.on = on;
  state.since = 0;
  figure.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const worn = mesh.userData.spiritWear as Worn | undefined;
    // Something else has given the shape another material meanwhile (new gear): that is its solid one now.
    const kept = !!worn && mesh.material === worn.pale;
    const solid = kept ? worn.solid : mesh.material;
    if (kept) settle(worn);
    if (worn && (!on || !kept)) {
      worn.pale.dispose();
      mesh.userData.spiritWear = undefined;
      mesh.material = solid;
    }
    if (on && !mesh.userData.spiritWear) {
      const pale = paleOf(solid);
      mesh.userData.spiritWear = { solid, pale } satisfies Worn;
      mesh.material = pale;
    }
  });
}

/** A pale column of light over the body, so a spirit finds it from afar. It is not dimmed by the haze. */
export function bodyLight(): THREE.Mesh {
  const column = new THREE.CylinderGeometry(0.3, 0.75, 12, 16, 1, true).translate(0, 6, 0);
  // Brightest at the foot, gone at the top: each corner carries how much of the light is left there.
  const at = column.getAttribute('position');
  const fade = new Float32Array(at.count * 4);
  for (let i = 0; i < at.count; i++) fade.set([1, 1, 1, (1 - at.getY(i) / 12) ** 1.6], i * 4);
  column.setAttribute('color', new THREE.BufferAttribute(fade, 4));
  const shaft = new THREE.Mesh(column, new THREE.MeshBasicMaterial({ color: '#d6ecff', vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  shaft.renderOrder = 4;
  return shaft;
}

import * as THREE from 'three';

export interface HallPlan {
  x: number;
  z: number;
  /** Radius of the body at the ground. */
  r: number;
  /** Wall height up to the eave. */
  h: number;
}

export interface HallLooks {
  wall: THREE.Material;
  trim: THREE.Material;
  roof: THREE.Material;
  stone: THREE.Material;
  door: THREE.Material;
  /** Lit windows and lamps. */
  glow: THREE.Material;
  /** The crystal on the spire. */
  crystal: THREE.Material;
}

/** A tall window or door with a pointed top, standing on y = 0 and facing +z. */
function lancet(width: number, height: number): THREE.ShapeGeometry {
  const w = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(-w, height * 0.55);
  shape.quadraticCurveTo(-w, height * 0.86, 0, height);
  shape.quadraticCurveTo(w, height * 0.86, w, height * 0.55);
  shape.lineTo(w, 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 6);
}

/**
 * A Glowmere bud hall: a slender round body that narrows at the waist, tall pointed windows,
 * a ring of thin columns and a roof shaped like a closed flower bud that runs up into a spire.
 * The door faces +z before the hall is turned towards the stone ring.
 */
export function budHall(plan: HallPlan, ground: number, looks: HallLooks): THREE.Group {
  const { r, h } = plan;
  const group = new THREE.Group();
  const add = (mesh: THREE.Object3D): void => void group.add(mesh);

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.75, r * 1.85, 0.45, 14), looks.stone);
  terrace.position.y = 0.05;
  const step = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.05, r * 2.15, 0.22, 14), looks.stone);
  step.position.y = -0.1;
  add(terrace);
  add(step);
  const floor = 0.28;

  const waist = [
    [r, 0],
    [r * 0.9, h * 0.25],
    [r * 0.82, h * 0.55],
    [r * 0.88, h * 0.82],
    [r * 1.08, h],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(waist, 12), looks.wall);
  body.position.y = floor;
  add(body);

  const eave = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.12, 5, 14), looks.trim);
  eave.rotation.x = Math.PI / 2;
  eave.position.y = floor + h;
  add(eave);

  const bud = [
    [r * 1.32, 0],
    [r * 1.22, r * 0.35],
    [r * 0.92, r * 0.95],
    [r * 0.5, r * 1.7],
    [r * 0.2, r * 2.5],
    [r * 0.06, r * 3.4],
    [0.02, r * 4],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const roof = new THREE.Mesh(new THREE.LatheGeometry(bud, 12), looks.roof);
  roof.position.y = floor + h;
  add(roof);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), looks.crystal);
  crystal.scale.y = 2;
  crystal.position.y = floor + h + r * 4 + 0.3;
  add(crystal);

  // Leaf blades that curl up from the eave, like the sepals of the bud.
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, r * 1.5, 4), looks.trim);
    blade.scale.z = 0.3;
    const arm = new THREE.Group();
    arm.rotation.y = turn;
    blade.position.set(0, floor + h + r * 0.55, r * 1.38);
    blade.rotation.x = 0.5;
    arm.add(blade);
    add(arm);
  }

  const columns = 6;
  for (let i = 0; i < columns; i++) {
    const turn = (i / columns) * Math.PI * 2 + Math.PI / columns;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, h, 6), looks.trim);
    column.position.set(Math.sin(turn) * r * 1.2, floor + h / 2, Math.cos(turn) * r * 1.2);
    add(column);
  }

  const windowHeight = Math.min(h * 0.5, 2.6);
  const windows = h > 5 ? [0.7, 1.4, 2.1, 2.8, -0.7, -1.4, -2.1, -2.8] : [0.8, 1.6, 2.5, -0.8, -1.6, -2.5];
  for (const turn of windows) {
    const holder = new THREE.Group();
    holder.rotation.y = turn;
    const pane = new THREE.Mesh(lancet(0.5, windowHeight), looks.glow);
    pane.position.set(0, floor + h * 0.3, r * 0.9);
    const frame = new THREE.Mesh(lancet(0.72, windowHeight + 0.22), looks.trim);
    frame.position.set(0, floor + h * 0.3 - 0.1, r * 0.885);
    holder.add(frame, pane);
    add(holder);
  }
  if (h > 5) {
    const balcony = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.1, 5, 14), looks.trim);
    balcony.rotation.x = Math.PI / 2;
    balcony.position.y = floor + h * 0.62;
    add(balcony);
  }

  const doorFrame = new THREE.Mesh(lancet(1.5, 2.9), looks.trim);
  doorFrame.position.set(0, floor, r * 1.0);
  const door = new THREE.Mesh(lancet(1.15, 2.6), looks.door);
  door.position.set(0, floor, r * 1.015);
  const fanlight = new THREE.Mesh(lancet(0.5, 0.8), looks.glow);
  fanlight.position.set(0, floor + 1.55, r * 1.03);
  add(doorFrame);
  add(door);
  add(fanlight);

  const light = new THREE.PointLight('#ffc978', 16, 18, 2);
  light.position.set(0, floor + 2.2, r + 1.6);
  add(light);

  group.traverse((part) => {
    if (part instanceof THREE.Mesh) part.castShadow = part.receiveShadow = true;
  });
  group.position.set(plan.x, ground, plan.z);
  group.rotation.y = Math.atan2(-plan.x, -plan.z);
  return group;
}

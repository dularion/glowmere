import * as THREE from 'three';
import type { Beast } from './beasts.ts';

/**
 * A training dummy (a playtester, 2026-12-30: "we could also add training dummys in the town so you can level up
 * your characters skills while still being safe"): a post in the ground with a crossbar for arms, a sack of
 * straw for a body and a smaller one for a head, and an old round board hung on one arm. It never walks and
 * never strikes; a blow makes it rock on its post and settle again. One mesh of wood and one of sacking.
 */
export function dummy(look: { wood: string; sack: string; band: string }): Beast {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: look.wood, roughness: 1, flatShading: true });
  const sack = new THREE.MeshStandardMaterial({ color: look.sack, roughness: 1, flatShading: true });
  const band = new THREE.MeshStandardMaterial({ color: look.band, roughness: 1, flatShading: true });
  // What rocks: everything above the foot of the post.
  const top = new THREE.Group();
  const part = (shape: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn = 0, to: THREE.Object3D = top): THREE.Mesh => {
    const made = new THREE.Mesh(shape, material);
    made.position.set(x, y, z);
    made.rotation.z = turn;
    to.add(made);
    return made;
  };
  // The foot: a short stump and two crossed sleepers that hold it upright.
  part(new THREE.CylinderGeometry(0.13, 0.16, 0.36, 7), wood, 0, 0.18, 0, 0, group);
  part(new THREE.BoxGeometry(1.1, 0.12, 0.2), wood, 0, 0.06, 0, 0, group);
  part(new THREE.BoxGeometry(0.2, 0.12, 1.1), wood, 0, 0.06, 0, 0, group);
  part(new THREE.CylinderGeometry(0.075, 0.1, 1.7, 7), wood, 0, 0.85, 0);
  part(new THREE.CylinderGeometry(0.055, 0.065, 1.5, 6), wood, 0, 1.36, 0, Math.PI / 2);
  // The body: a sack tied in the middle, a little crooked as a thing stuffed by hand is.
  const body = part(new THREE.SphereGeometry(0.36, 9, 7), sack, 0, 1.08, 0.02, 0.05);
  body.scale.set(1, 1.35, 0.9);
  part(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 9), band, 0, 1.0, 0.02, 0.05);
  const head = part(new THREE.SphereGeometry(0.2, 8, 6), sack, 0.02, 1.74, 0.02);
  head.scale.set(1, 1.1, 1);
  part(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 8), band, 0.02, 1.56, 0.02);
  // An old board on the left arm, to strike at.
  const board = part(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), wood, -0.62, 1.22, 0.1);
  board.rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 8), band, -0.62, 1.22, 0.13).rotation.x = Math.PI / 2;
  group.add(top);
  let rock = 0;
  return {
    group,
    strides: true,
    lunges: true,
    pose(time, state) {
      // A fresh blow knocks it back; then it swings out on its post, less each time.
      rock += (state.hurt - rock) * 0.25;
      top.rotation.x = -rock * 0.22 * Math.cos(time * 13);
      top.rotation.z = rock * 0.08 * Math.sin(time * 9);
    },
  };
}

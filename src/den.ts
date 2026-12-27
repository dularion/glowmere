import * as THREE from 'three';
import { buildWarren, makeWarren } from './warren.ts';

/**
 * The inside of the Gloom Cave: an area of its own, far from the glade on the map of coordinates, so the two never
 * meet. It is a warren of chambers joined by tunnels.
 */
export const DEN = makeWarren(1000, 0, 125, [
  [0, 100, 9, 'mouth'], [0, 70, 7, 'fork'], [-30, 60, 10, 'west-hall'], [35, 55, 9, 'east-hall'], [0, 35, 12, 'nest'],
  [-45, 25, 8, 'west-nook'], [45, 20, 8, 'east-nook'], [0, 0, 9, 'heart'], [-40, -20, 10, 'deep-nest'], [40, -25, 9, 'silk-hall'],
  [-75, -5, 7, 'hoard'], [0, -40, 8, 'crossing'], [70, -55, 8, 'far-nook'], [-25, -70, 9, 'antechamber'], [10, -98, 14, 'throne'],
], [
  ['mouth', 'fork'], ['fork', 'west-hall'], ['fork', 'east-hall'], ['west-hall', 'nest'], ['east-hall', 'nest'],
  ['west-hall', 'west-nook'], ['east-hall', 'east-nook'], ['nest', 'heart'], ['east-nook', 'silk-hall'],
  ['heart', 'deep-nest'], ['heart', 'silk-hall'], ['deep-nest', 'hoard'], ['deep-nest', 'crossing'],
  ['silk-hall', 'crossing'], ['silk-hall', 'far-nook'], ['crossing', 'antechamber'], ['antechamber', 'throne'],
]);

export const inRoom = DEN.inRoom;
/** Where a walker arrives from outside, and the spot inside that leads back out. */
export const DEN_ENTRY = DEN.entry;
export const DEN_EXIT = DEN.exit;

export const buildDen = (stone: THREE.MeshStandardMaterial): THREE.Group => buildWarren(DEN, stone, { floor: '#6f7d7f', rock: '#7a8a8e', glow: '#7fe8d8', out: '#7fb8c0', seed: 733 });

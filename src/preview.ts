import type { Carried } from './bag.ts';
import * as T from 'three';
import type { Look } from '../shared/protocol.ts';
import { ranger } from './ranger.ts';
import type { Garb } from './body.ts';
import type { Trappings } from './attire.ts';

/** The player's own figure on the character sheet: a small view of its own that can be turned. */
export interface Preview {
  /** Draws one frame. Only call while the sheet is open. */
  frame(dt: number): void;
  /** Turns the figure by an angle in radians. */
  turn(by: number): void;
  /** Shows the charm the figure wears round the neck, by the colour of its stone, or none. */
  charm(colour: string | undefined): void;
  /** Shows the worn pieces that are shapes of their own: cloak, ring, circlet, lantern. */
  adorn(trappings: Trappings): void;
  /** Shows worn gear on the figure's clothes. */
  dress(garb: Garb): void;
  /** Shows the weapon the figure carries. */
  wield(kind: Carried | null, shield: boolean): void;
}

export function createPreview(canvas: HTMLCanvasElement, look: Look): Preview {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  scene.add(new T.HemisphereLight('#e8f4ff', '#6a7a70', 1.9));
  const key = new T.DirectionalLight('#fff0d8', 1.4);
  key.position.set(-1.5, 2.5, 3);
  scene.add(key);

  const figure = ranger(look);
  scene.add(figure.group);
  let angle = 0.35;

  const camera = new T.PerspectiveCamera(27, canvas.width / canvas.height, 0.1, 20);
  const middle = look.folk === 2 ? .86 : 1;
  camera.position.set(0, middle + .05, 5.3 * middle);
  camera.lookAt(0, middle, 0);

  return {
    frame(dt) {
      figure.update(dt, false);
      figure.group.rotation.y = angle;
      renderer.render(scene, camera);
    },
    turn(by) {
      angle += by;
    },
    charm: (colour) => figure.charm(colour),
    adorn: (trappings) => figure.adorn(trappings),
    dress: (garb) => figure.dress(garb),
    wield: (kind, shield) => figure.wield(kind, shield),
  };
}

/** A portrait of a character with this look: head and shoulders, as a picture that can be stored. */
export function portraitOf(look: Look): string {
  const canvas = document.createElement('canvas');
  canvas.width = 220;
  canvas.height = 260;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight('#e8f4ff', '#6a7a70', 1.9));
  const key = new T.DirectionalLight('#fff0d8', 1.4);
  key.position.set(-1.5, 2.5, 3);
  scene.add(key);
  const figure = ranger(look);
  for (let i = 0; i < 20; i++) figure.update(0.016, false);
  figure.group.rotation.y = 0.3;
  scene.add(figure.group);
  const camera = new T.PerspectiveCamera(24, canvas.width / canvas.height, 0.1, 20);
  const middle = look.folk === 2 ? 1.31 : 1.66;
  camera.position.set(0, middle + .06, 2.25);
  camera.lookAt(0, middle, 0);
  renderer.render(scene, camera);
  const picture = canvas.toDataURL('image/png');
  renderer.dispose();
  renderer.forceContextLoss();
  return picture;
}

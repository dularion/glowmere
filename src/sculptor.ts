// The sculpting tool (sculpt.html, development copy only): a brush that pushes a body's skin out or in, a view of
// the bare net of the mesh, and the figure's movements to check the shape in. Its strokes are saved to
// `src/dabs.json` and applied to every figure of that body when it is built (`applyDabs` in dabs.ts).
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cleanLook } from '../shared/protocol.ts';
import { applyDabs, DABS, type Dab } from './dabs.ts';
import { ranger } from './ranger.ts';
import './sculptor.css';

type Motion = 'idle' | 'run' | 'leap' | 'stoop' | 'spell' | 'hold' | 'self' | 'bow' | 'swing' | 'throw';
const UNSAVED = 'glimmerholt.sculptor.unsaved';

const pick = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const canvas = pick<HTMLCanvasElement>('view');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene();
scene.background = new T.Color('#1b1f27');
scene.add(new T.HemisphereLight('#e8f4ff', '#6a7a70', 1.9));
const key = new T.DirectionalLight('#fff0d8', 1.4);
key.position.set(-1.5, 2.5, 3);
scene.add(key);
const camera = new T.PerspectiveCamera(30, 1, 0.05, 30);
camera.position.set(0, 1.25, 3.4);
const orbit = new OrbitControls(camera, canvas);
orbit.target.set(0, 1.1, 0);
orbit.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.ROTATE };
orbit.update();

// A ring that lies on the skin where the brush would touch.
const ring = new T.Mesh(new T.RingGeometry(0.96, 1, 48), new T.MeshBasicMaterial({ color: '#6fd3c1', side: T.DoubleSide, depthTest: false }));
ring.renderOrder = 5;
ring.visible = false;
scene.add(ring);

const state = {
  body: 0,
  outfit: 1,
  mode: 1,
  motion: 'idle' as Motion,
  paused: false,
  /** Strokes made since the last save, newest last. Each stroke is one drag of the brush: a run of touches. */
  strokes: [] as Dab[][],
};
try {
  const kept: unknown = JSON.parse(sessionStorage.getItem(UNSAVED) ?? '[]');
  if (Array.isArray(kept)) state.strokes = kept as Dab[][];
} catch {
  state.strokes = [];
}

let figure = ranger(cleanLook({ body: state.body, outfit: state.outfit, skin: 2, style: 1 }));
/** The skin as it was built from the code and the saved strokes, before the unsaved ones. */
let built = new Float32Array(0);

function rebuild() {
  scene.remove(figure.group);
  figure = ranger(cleanLook({ body: state.body, outfit: state.outfit, skin: 2, style: 1 }));
  scene.add(figure.group);
  built = Float32Array.from(figure.bodyMesh.geometry.attributes.position.array);
  reshape();
  wire();
  showHair();
}

/** Lays the unsaved strokes over the built skin again, after one was added or taken back. */
function reshape() {
  const g = figure.bodyMesh.geometry;
  (g.attributes.position.array as Float32Array).set(built);
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  applyDabs(g, state.body, state.strokes.flat());
  g.computeBoundingSphere();
  sessionStorage.setItem(UNSAVED, JSON.stringify(state.strokes));
  const mine = state.strokes.filter((stroke) => stroke[0]?.[0] === state.body).length;
  const saved = DABS.filter((d) => d[0] === state.body).length;
  pick('count').textContent = `${mine} ungespeichert, ${saved} Tupfer gespeichert für ${state.body ? 'den Mann' : 'die Frau'}.`;
  pick<HTMLButtonElement>('undo').disabled = !state.strokes.length;
  pick<HTMLButtonElement>('save').disabled = !state.strokes.length;
}

function wire() {
  figure.bodyMesh.material.wireframe = pick<HTMLInputElement>('wire').checked;
}

function showHair() {
  const shown = pick<HTMLInputElement>('hair').checked;
  figure.group.traverse((o) => {
    if ((o as T.Mesh).geometry?.attributes.sway) o.visible = shown;
  });
}

// Where the brush touches: the ray from the pointer meets the posed figure, and the place is carried back onto the
// unposed skin through the corners of the face it hit.
const ray = new T.Raycaster();
const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
const share = new T.Vector3();
function touch(event: PointerEvent) {
  const box = canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
  const mesh = figure.bodyMesh;
  const hit = ray.intersectObject(mesh, false)[0];
  if (!hit?.face) return null;
  const { a, b, c } = hit.face, p = mesh.geometry.attributes.position;
  [a, b, c].forEach((index, k) => mesh.getVertexPosition(index, corner[k]).applyMatrix4(mesh.matrixWorld));
  T.Triangle.getBarycoord(hit.point, corner[0], corner[1], corner[2], share);
  const at = new T.Vector3();
  [a, b, c].forEach((index, k) => at.addScaledVector(new T.Vector3().fromBufferAttribute(p, index), share.getComponent(k)));
  return { at, seen: hit.point, facing: hit.face.normal.clone().transformDirection(mesh.matrixWorld) };
}

const size = () => Number(pick<HTMLInputElement>('size').value) / 100;
const strength = () => Number(pick<HTMLInputElement>('strength').value) / 1000;
let stroke: Dab[] | null = null;
let last: T.Vector3 | null = null;
let turning = false;

function dab(at: T.Vector3) {
  if (!stroke) return;
  const round = (v: number) => Math.round(v * 1e4) / 1e4;
  const one: Dab = [state.body, round(at.x), round(at.y), round(at.z), size(), state.mode * strength()];
  stroke.push(one);
  // The middle of the body needs no second touch: the two would fall on the same place and count double.
  if (pick<HTMLInputElement>('mirror').checked && Math.abs(at.x) > size() * 0.5) stroke.push([one[0], -one[1], one[2], one[3], one[4], one[5]]);
  last = at;
  reshape();
}

// A drag that begins on the figure shapes it. One that begins beside it, or with the space bar held, turns the
// view; with Shift it moves the view sideways. This listener comes before the one that turns the view and keeps
// a stroke to itself.
canvas.addEventListener('pointerdown', (event) => {
  if (turning || event.button !== 0 || event.shiftKey) return;
  const found = touch(event);
  if (!found) return;
  event.stopImmediatePropagation();
  canvas.setPointerCapture(event.pointerId);
  stroke = [];
  state.strokes.push(stroke);
  dab(found.at);
}, { capture: true });
canvas.addEventListener('pointermove', (event) => {
  const found = turning || (event.buttons && !stroke) ? null : touch(event);
  ring.visible = !!found;
  if (!found) return;
  ring.position.copy(found.seen);
  ring.lookAt(found.seen.clone().add(found.facing));
  ring.scale.setScalar(size());
  if (stroke && last && found.at.distanceTo(last) > size() * 0.35) dab(found.at);
});
const lift = () => {
  stroke = null;
  last = null;
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

// A group of buttons of which one is chosen.
function choice(id: string, chosen: string, onChoose: (value: string) => void) {
  const buttons = [...pick(id).querySelectorAll<HTMLButtonElement>('button')];
  const mark = (value: string) => buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.value === value)));
  buttons.forEach((button) => {
    button.onclick = () => {
      mark(button.dataset.value!);
      onChoose(button.dataset.value!);
    };
  });
  mark(chosen);
  return mark;
}
choice('body', String(state.body), (value) => {
  state.body = Number(value);
  rebuild();
});
choice('outfit', String(state.outfit), (value) => {
  state.outfit = Number(value);
  rebuild();
});
const markMode = choice('mode', String(state.mode), (value) => {
  state.mode = Number(value);
});
choice('motion', state.motion, (value) => {
  state.motion = value as Motion;
  figure.channel(value === 'spell' || value === 'bow' || value === 'hold' || value === 'self' || value === 'stoop' ? value : null, '#8ff5e4');
  figure.hands(value === 'spell' || value === 'hold' || value === 'self' || value === 'throw' ? 'cast' : 'rest');
  beat = 0;
});
pick('wire').onchange = wire;
pick('hair').onchange = showHair;
pick<HTMLInputElement>('pause').onchange = (event) => {
  state.paused = (event.target as HTMLInputElement).checked;
};
const readout = (id: string, unit: string, scale: number) => {
  const show = () => {
    pick(`${id}Out`).textContent = `${(Number(pick<HTMLInputElement>(id).value) * scale).toLocaleString('de-DE')} ${unit}`;
  };
  pick(id).oninput = show;
  show();
};
readout('size', 'cm', 1);
readout('strength', 'mm', 1);

const note = (text: string) => {
  pick('note').textContent = text;
};
pick('undo').onclick = () => {
  state.strokes.pop();
  reshape();
};
async function store(all: Dab[], done: string) {
  const answer = await fetch('/__dabs', { method: 'POST', body: JSON.stringify(all) }).catch(() => null);
  if (!answer?.ok) {
    note('Speichern ging nicht. Läuft die Entwicklungskopie auf diesem Rechner?');
    return;
  }
  // The page loads itself again once the file has changed, and then builds the figure from what was saved.
  state.strokes = [];
  sessionStorage.setItem(UNSAVED, '[]');
  note(done);
}
pick('save').onclick = () => store([...DABS, ...state.strokes.flat()], 'Gespeichert.');
pick('clear').onclick = () => store(DABS.filter((d) => d[0] !== state.body), 'Gelöscht.');

window.addEventListener('keydown', (event) => {
  if ((event.target as HTMLElement).tagName === 'INPUT' && (event.target as HTMLInputElement).type !== 'checkbox' && event.key !== ' ') return;
  const press = (id: string) => pick<HTMLInputElement>(id).click();
  if (event.key === ' ') {
    turning = true;
    event.preventDefault();
  } else if (event.key === 'w') press('wire');
  else if (event.key === 'p') press('pause');
  else if (event.key === 'z') press('undo');
  else if (event.key === 'x') {
    state.mode = -state.mode;
    markMode(String(state.mode));
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') turning = false;
});

function fit() {
  const { clientWidth: width, clientHeight: height } = canvas;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', fit);

let before = performance.now(), beat = 0, air = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - before) / 1000, 0.1);
  before = now;
  if (!state.paused) {
    // A blow or a throw is over in a moment, so it is started again and again.
    if (state.motion === 'swing' || state.motion === 'throw') {
      beat -= dt;
      if (beat <= 0) {
        figure.strike(state.motion);
        beat = 1.4;
      }
    }
    // A leap is a throw of the body: up for a moment, down again, then a short rest on the ground.
    air = state.motion === 'leap' ? (air + dt) % 1.5 : 0;
    const flight = Math.min(air / 0.75, 1);
    figure.leap(state.motion === 'leap' ? 2.4 * flight * (1 - flight) : 0, 3.2 * (1 - 2 * flight));
    figure.group.position.y = state.motion === 'leap' ? 2.4 * flight * (1 - flight) : 0;
    figure.update(dt, state.motion === 'run' || state.motion === 'leap');
  }
  orbit.update();
  renderer.render(scene, camera);
});

fit();
rebuild();

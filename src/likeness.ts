import * as THREE from 'three';

/**
 * A small picture of a thing in the world, taken from the thing's own shape (Antonia, 2026-12-29: "wenn es ist:
 * entzünde X, dann wäre es auch gut, wenn ein Bild dessen auftaucht, was angezündet werden soll"). The game's own
 * renderer draws the thing once, alone under a studio's light, into a picture off the screen; what comes back is
 * that picture as an address an `<img>` can show. Whoever asks keeps it: nothing is remembered here.
 */

/** The picture is drawn at `DRAWN` dots a side and kept at `KEPT`, which smooths its edges. */
const DRAWN = 256;
const KEPT = 112;
/** From where the thing is looked at: a little from the right and from above. */
const FROM = new THREE.Vector3(0.52, 0.4, 0.76).normalize();

let studio: { scene: THREE.Scene; lens: THREE.PerspectiveCamera; key: THREE.DirectionalLight; frame: THREE.WebGLRenderTarget; curve: Uint8ClampedArray } | null = null;

function setUp(): NonNullable<typeof studio> {
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff1dc', 4.4);
  const fill = new THREE.DirectionalLight('#9fd8e8', 1.4);
  fill.position.set(-3, 1.2, -2);
  // A light from behind draws an edge round dark shapes (a crow, a bat), which the tile would otherwise swallow.
  const rim = new THREE.DirectionalLight('#cfeeff', 3.2);
  rim.position.set(-1.5, 2.6, -3.4);
  scene.add(new THREE.HemisphereLight('#eef6ff', '#6a5a4a', 2.6), key, key.target, fill, rim);
  // What is drawn into a picture of its own comes out in light as it is reckoned with, not as a screen shows it.
  const curve = Uint8ClampedArray.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255;
  });
  return { scene, lens: new THREE.PerspectiveCamera(26, 1, 0.05, 80), key, frame: new THREE.WebGLRenderTarget(DRAWN, DRAWN), curve };
}

/** How bright a drawn thing should be on the whole (of 255, in light as it is reckoned with), and how far a dark one is lifted at most. */
const BRIGHT = 70;
const GAIN_MOST = 3;
/** Of someone who stands upright the picture shows this share from the top: head and shoulders. */
const BUST = 0.3;

/**
 * Draws `thing` and gives the picture back as a data address. The thing must hang nowhere: it is put into the
 * studio for the picture and taken out again. With `living` it is a creature: its skin is measured as it stands,
 * and of one that stands upright like a person only head and shoulders are shown, or nothing of it could be made
 * out in a picture this small.
 */
export function likeness(renderer: THREE.WebGLRenderer, thing: THREE.Object3D, living = false): string {
  const { scene, lens, key, frame, curve } = (studio ??= setUp());
  scene.add(thing);
  thing.updateMatrixWorld(true);
  // How large it is, by what of it is drawn: parts that are put away (a light not yet gathered, a banner not yet
  // hung) do not count, and a skin over bones is only as large as its bones say once they have been asked.
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  /** The tallest skin over bones: the creature's own body, without what it carries. */
  const skin = new THREE.Box3();
  thing.traverseVisible((piece) => {
    if (!(piece instanceof THREE.Mesh)) return;
    if (piece instanceof THREE.SkinnedMesh) {
      piece.skeleton.update();
      piece.computeBoundingBox();
      if (!piece.boundingBox) return;
      part.copy(piece.boundingBox).applyMatrix4(piece.matrixWorld);
      if (skin.isEmpty() || part.max.y - part.min.y > skin.max.y - skin.min.y) skin.copy(part);
    } else {
      if (!piece.geometry.boundingBox) piece.geometry.computeBoundingBox();
      if (!piece.geometry.boundingBox) return;
      part.copy(piece.geometry.boundingBox).applyMatrix4(piece.matrixWorld);
    }
    box.union(part);
  });
  if (box.isEmpty()) box.setFromObject(thing);
  // Someone who stands upright on two legs: the picture is of head and shoulders. The measure is the body's own
  // where it is one skin (what it carries does not count): tall, and not long from nose to tail as whatever goes on
  // four legs is, however wide the arms are held. Else it is the whole of a shape that is clearly taller than wide.
  const body = skin.isEmpty() ? box.clone() : skin;
  const tall = body.max.y - body.min.y;
  const [across, along] = [body.max.x - body.min.x, body.max.z - body.min.z];
  if (living && tall > 1.3 && (skin.isEmpty() ? tall > Math.max(across, along) * 1.6 : tall > along * 2)) {
    const [x, z] = [(body.min.x + body.max.x) / 2, (body.min.z + body.max.z) / 2];
    box.min.set(x - tall * 0.17, body.max.y - tall * BUST, z - tall * 0.1);
    box.max.set(x + tall * 0.17, body.max.y, z + tall * 0.1);
  }
  const middle = box.getCenter(new THREE.Vector3());
  // The thing fills the picture: it is as far off as its widest reach across or up the view asks for, seen from
  // `FROM`, and no nearer than its own depth.
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), FROM).normalize();
  const up = new THREE.Vector3().crossVectors(FROM, right);
  let [wide, deep] = [0.05, 0.05];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const corner = new THREE.Vector3(x, y, z).sub(middle);
    wide = Math.max(wide, Math.abs(corner.dot(right)), Math.abs(corner.dot(up)));
    deep = Math.max(deep, Math.abs(corner.dot(FROM)));
  }
  const far = (wide * 1.12) / Math.tan(THREE.MathUtils.degToRad(lens.fov / 2)) + deep;
  lens.position.copy(middle).addScaledVector(FROM, far);
  lens.lookAt(middle);
  lens.near = Math.max(far - deep * 1.5, 0.02);
  lens.far = far + deep * 1.5;
  lens.updateProjectionMatrix();
  key.position.copy(middle).add(new THREE.Vector3(2.2, 3.4, 2.6));
  key.target.position.copy(middle);

  const before = { target: renderer.getRenderTarget(), colour: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
  renderer.setRenderTarget(frame);
  renderer.setClearColor('#000000', 0);
  renderer.clear();
  renderer.render(scene, lens);
  const dots = new Uint8Array(DRAWN * DRAWN * 4);
  renderer.readRenderTargetPixels(frame, 0, 0, DRAWN, DRAWN, dots);
  renderer.setRenderTarget(before.target);
  renderer.setClearColor(before.colour, before.alpha);
  scene.remove(thing);

  // A dark thing (a crow, an iron bowl) is lifted until it can be made out on the dark tile: by how bright what was
  // drawn is on the whole, never past `GAIN_MOST`, and a thing that is bright enough is left as it is.
  let [light, drawn] = [0, 0];
  for (let i = 0; i < dots.length; i += 4) {
    if (dots[i + 3] < 128) continue;
    light += Math.max(dots[i], dots[i + 1], dots[i + 2]);
    drawn++;
  }
  const gain = drawn ? Math.min(Math.max(BRIGHT / (light / drawn), 1), GAIN_MOST) : 1;
  // The drawn rows come bottom first.
  const sheet = new ImageData(DRAWN, DRAWN);
  for (let y = 0; y < DRAWN; y++) {
    const from = (DRAWN - 1 - y) * DRAWN * 4;
    const to = y * DRAWN * 4;
    for (let x = 0; x < DRAWN * 4; x += 4) {
      sheet.data[to + x] = curve[Math.min(Math.round(dots[from + x] * gain), 255)];
      sheet.data[to + x + 1] = curve[Math.min(Math.round(dots[from + x + 1] * gain), 255)];
      sheet.data[to + x + 2] = curve[Math.min(Math.round(dots[from + x + 2] * gain), 255)];
      sheet.data[to + x + 3] = dots[from + x + 3];
    }
  }
  const full = document.createElement('canvas');
  full.width = full.height = DRAWN;
  full.getContext('2d')?.putImageData(sheet, 0, 0);
  const kept = document.createElement('canvas');
  kept.width = kept.height = KEPT;
  const pen = kept.getContext('2d');
  if (pen) {
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(full, 0, 0, KEPT, KEPT);
  }
  return kept.toDataURL('image/png');
}

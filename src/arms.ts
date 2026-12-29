import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The sword and the shield a figure carries. Each is a handful of meshes, joined by what they are made of, and all
 * figures share the same materials. The sword is made along the hand's own axis: the grip in the fist, the blade
 * pointing down -y, its flats facing z. The shield is made round its own middle, its face looking down -x.
 */

// The blade is thin and seen from every side, so both sides of each of its faces are drawn.
const blade = new T.MeshStandardMaterial({ color: '#dfe8ee', roughness: 0.3, metalness: 0.6, emissive: '#28404a', emissiveIntensity: 0.35, flatShading: true, side: T.DoubleSide });
const gilt = new T.MeshStandardMaterial({ color: '#d9b45a', roughness: 0.4, metalness: 0.65, emissive: '#3a2a08', emissiveIntensity: 0.3, flatShading: true });
const leather = new T.MeshStandardMaterial({ color: '#3a2a22', roughness: 1, flatShading: true });
/** Moonlight caught in metal: the line down the blade, the stone in the guard, the sickle on the shield. */
const moon = new T.MeshStandardMaterial({ color: '#102a3a', emissive: '#8fd8ff', emissiveIntensity: 1.5, flatShading: true });
// A turned shape may be wound either way round, so these two are drawn from both sides.
const paint = new T.MeshStandardMaterial({ color: '#34607c', roughness: 0.85, flatShading: true, side: T.DoubleSide });
const boards = new T.MeshStandardMaterial({ color: '#7a583c', roughness: 1, flatShading: true });
const iron = new T.MeshStandardMaterial({ color: '#c2c9d0', roughness: 0.35, metalness: 0.6, emissive: '#28404a', emissiveIntensity: 0.3, flatShading: true, side: T.DoubleSide });

/** Several shapes of one material as one. */
const joined = (...shapes: T.BufferGeometry[]): T.BufferGeometry => mergeGeometries(shapes.map((shape) => (shape.index ? shape.toNonIndexed() : shape)));

/** A blade in the shape of a leaf: narrow at the guard, widest in its last third, with a ridge down the middle of each flat. */
function leaf(from: number, long: number): T.BufferGeometry {
  // How far along, half as wide, half as thick.
  const rings = [[0, 0.021, 0.008], [0.1, 0.019, 0.008], [0.45, 0.024, 0.0075], [0.72, 0.03, 0.007], [0.9, 0.02, 0.005], [1, 0, 0]];
  const corners = rings.map(([far, wide, thick]) => {
    const y = from - far * long;
    return [[wide, y, 0], [0, y, thick], [-wide, y, 0], [0, y, -thick]];
  });
  const spots: number[] = [];
  for (let ring = 0; ring < corners.length - 1; ring++) {
    for (let k = 0; k < 4; k++) {
      const [a, b, c, d] = [corners[ring][k], corners[ring][(k + 1) % 4], corners[ring + 1][k], corners[ring + 1][(k + 1) % 4]];
      spots.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  shape.computeVertexNormals();
  return shape;
}

/** A sword: a leaf blade with a line of light down it, a guard swept towards the blade with a stone in its middle, a bound grip and a pommel. */
export function sword(): T.Mesh[] {
  const long = 0.78, root = -0.112;
  const sweep = new T.CatmullRomCurve3([[-0.105, -0.142], [-0.07, -0.109], [0, -0.096], [0.07, -0.109], [0.105, -0.142]].map(([x, y]) => new T.Vector3(x, y, 0)));
  const fittings = joined(
    new T.TubeGeometry(sweep, 10, 0.0105, 5),
    new T.OctahedronGeometry(0.016, 0).translate(-0.108, -0.146, 0),
    new T.OctahedronGeometry(0.016, 0).translate(0.108, -0.146, 0),
    new T.OctahedronGeometry(0.021, 0).scale(1, 1.15, 1).translate(0, 0.08, 0),
    new T.CylinderGeometry(0.021, 0.021, 0.01, 6).translate(0, 0.052, 0),
    new T.CylinderGeometry(0.021, 0.021, 0.01, 6).translate(0, -0.086, 0),
  );
  const light = joined(
    new T.BoxGeometry(0.005, long * 0.55, 0.0166).translate(0, root - long * 0.33, 0),
    new T.OctahedronGeometry(0.02, 0).scale(1, 1.1, 0.8).translate(0, -0.098, 0),
  );
  const made = [
    new T.Mesh(leaf(root, long), blade),
    new T.Mesh(fittings, gilt),
    new T.Mesh(new T.CylinderGeometry(0.0145, 0.0175, 0.16, 6).translate(0, -0.02, 0), leather),
    new T.Mesh(light, moon),
  ];
  return made;
}

/**
 * A saber: longer and broader than the sword, with one edge, its blade swept back in a curve and widest near the
 * point, a shell over the fist and a bow of brass from the shell round the knuckles to the pommel (Antonia,
 * 2026-12-29: "a bigger saber sword"). Made like the sword, along the hand's own axis: the edge looks to +x, the
 * blade's back to -x, and the point sweeps back that way.
 */
export function saber(): T.Mesh[] {
  const long = 0.96, root = -0.108, sweep = 0.17;
  // How far along, half as wide, half as thick at the back.
  const rings = [[0, 0.025, 0.009], [0.3, 0.028, 0.009], [0.62, 0.036, 0.008], [0.84, 0.04, 0.007], [0.94, 0.026, 0.004], [1, 0, 0]];
  const corners = rings.map(([far, wide, thick]) => {
    const y = root - far * long, middle = -sweep * far * far;
    // The back is blunt and thick, the edge sharp: the thickest line lies near the back.
    return [[middle + wide, y, 0], [middle - wide * 0.45, y, thick], [middle - wide, y, 0], [middle - wide * 0.45, y, -thick]];
  });
  const spots: number[] = [];
  for (let ring = 0; ring < corners.length - 1; ring++) {
    for (let k = 0; k < 4; k++) {
      const [a, b, c, d] = [corners[ring][k], corners[ring][(k + 1) % 4], corners[ring + 1][k], corners[ring + 1][(k + 1) % 4]];
      spots.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  }
  const steel = new T.BufferGeometry();
  steel.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  steel.computeVertexNormals();
  const bow = new T.CatmullRomCurve3([[0.03, -0.1], [0.082, -0.082], [0.094, -0.015], [0.07, 0.05], [0.016, 0.076]].map(([x, y]) => new T.Vector3(x, y, 0)));
  const fittings = joined(
    new T.TubeGeometry(bow, 12, 0.0085, 5),
    // The shell over the fist, the short arm of the guard behind it and the pommel.
    new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.062, 0.03, 0.05).rotateX(Math.PI).translate(0.012, -0.094, 0),
    new T.CylinderGeometry(0.009, 0.006, 0.07, 5).rotateZ(Math.PI / 2).translate(-0.05, -0.1, 0),
    new T.SphereGeometry(0.022, 6, 5).scale(1, 1.1, 1).translate(0, 0.08, 0),
  );
  // The sword's own bright steel: the duller iron of the shield's boss went dark as soon as the blade was raised.
  return [
    new T.Mesh(steel, blade),
    new T.Mesh(fittings, gilt),
    new T.Mesh(new T.CylinderGeometry(0.0145, 0.0175, 0.16, 6).translate(0, -0.02, 0), leather),
  ];
}

/** A round shield: a domed face in night blue with a sickle moon on it, a gilt rim with rivets, an iron boss and boards behind. */
export function shield(): T.Mesh[] {
  const turned = (profile: [number, number][], sides: number): T.BufferGeometry => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
  const rivets = Array.from({ length: 8 }, (_, k) => new T.OctahedronGeometry(0.012, 0).translate(Math.cos((k + 0.5) * Math.PI / 4) * 0.232, 0.024, Math.sin((k + 0.5) * Math.PI / 4) * 0.232));
  // How high the domed face stands at a distance from its middle.
  const DOME: [number, number][] = [[0, 0.055], [0.1, 0.048], [0.2, 0.028], [0.27, 0.006], [0.288, -0.006]];
  const dome = (r: number): number => {
    const at = Math.max(DOME.findIndex(([far]) => far >= r), 1);
    const [[r0, y0], [r1, y1]] = [DOME[at - 1], DOME[at]];
    return y0 + (y1 - y0) * Math.min(Math.max((r - r0) / (r1 - r0), 0), 1);
  };
  // The sickle moon: what is left of a disc when a second one, set to one side, is cut out of it. It is laid on the dome and bent to it.
  const [outer, inner, aside] = [0.15, 0.13, 0.06];
  const meet = Math.acos((outer * outer + aside * aside - inner * inner) / (2 * outer * aside));
  const back = Math.atan2(outer * Math.sin(meet), outer * Math.cos(meet) - aside);
  const sickle = new T.Shape();
  sickle.absarc(0, 0, outer, meet, Math.PI * 2 - meet, false);
  sickle.absarc(aside, 0, inner, -back, back, true);
  const crescent = new T.ExtrudeGeometry(sickle, { depth: 0.009, bevelEnabled: false, curveSegments: 9 }).rotateX(-Math.PI / 2).rotateY(-0.6);
  const spots = crescent.attributes.position;
  for (let i = 0; i < spots.count; i++) spots.setY(i, spots.getY(i) + dome(Math.hypot(spots.getX(i), spots.getZ(i))) + 0.007);
  crescent.computeVertexNormals();
  // Each part is made with the face looking up, then the whole is turned to look out from the arm.
  const out = (shape: T.BufferGeometry): T.BufferGeometry => shape.rotateZ(Math.PI / 2);
  return [
    new T.Mesh(out(turned(DOME, 16)), paint),
    new T.Mesh(out(joined(new T.TorusGeometry(0.287, 0.016, 5, 20).rotateX(Math.PI / 2).translate(0, -0.004, 0), ...rivets)), gilt),
    new T.Mesh(out(crescent), moon),
    new T.Mesh(out(turned([[0, 0.108], [0.022, 0.092], [0.05, 0.07], [0.066, 0.05]], 10)), iron),
    new T.Mesh(out(new T.CylinderGeometry(0.286, 0.286, 0.014, 16).translate(0, -0.012, 0)), boards),
  ];
}

const yew = new T.MeshStandardMaterial({ color: '#93a35c', roughness: 0.8, flatShading: true });
const cord = new T.MeshStandardMaterial({ color: '#efe9d6', roughness: 0.9 });
const shaft = new T.MeshStandardMaterial({ color: '#d8c9a3', roughness: 0.9, flatShading: true });
const feather = new T.MeshStandardMaterial({ color: '#f1ead8', roughness: 1, flatShading: true, side: T.DoubleSide });
const dyed = new T.MeshStandardMaterial({ color: '#6f9a52', roughness: 1, flatShading: true, side: T.DoubleSide });
const UP = new T.Vector3(0, 1, 0);
/** Where the string leaves each tip of the bow, and how far it can be drawn back from there. */
const NOCK = { y: 0.2, z: 0.45 };
const PULL = 0.36;

/** An arrow from its nock, which lies at nought, to its head down -y: a pale shaft, a steel head, and three feathers, one of them dyed. */
function arrow(long = 0.74): T.Mesh[] {
  const vane = (turn: number): T.BufferGeometry => new T.BoxGeometry(0.002, 0.11, 0.034).translate(0, -0.085, 0.02).rotateY(turn);
  return [
    new T.Mesh(new T.CylinderGeometry(0.006, 0.006, long, 5).translate(0, -long / 2, 0), shaft),
    new T.Mesh(new T.ConeGeometry(0.017, 0.07, 4).rotateX(Math.PI).translate(0, -long - 0.03, 0), iron),
    new T.Mesh(joined(vane(2.09), vane(4.19)), feather),
    new T.Mesh(vane(0), dyed),
  ];
}

/**
 * A recurved bow as the forward hand holds it: the grip at nought, the limbs along z, the string towards +y, where
 * the archer stands. Its limbs are broad and flat, bend back to the string and flick forward again at their tips;
 * the grip is bound in leather between two gilt rings. `draw` pulls the string back by a share of its full draw and
 * lays an arrow on it, or takes the arrow off.
 */
export function longbow(): { parts: T.Mesh[]; arrow: T.Group; draw(amount: number, nocked: boolean): void } {
  const limb = (side: number): T.BufferGeometry =>
    new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.05], [0.008, 0.14], [0.05, 0.27], [0.13, 0.38], [0.19, 0.435], [NOCK.y, NOCK.z], [0.168, 0.49]].map(([y, z]) => new T.Vector3(0, y, side * z))), 14, 0.0105, 5).scale(1.8, 1, 1);
  const ring = (z: number): T.BufferGeometry => new T.CylinderGeometry(0.021, 0.021, 0.012, 6).rotateX(Math.PI / 2).translate(0, 0, z);
  const tip = (side: number): T.BufferGeometry => new T.OctahedronGeometry(0.016, 0).translate(0, NOCK.y, side * NOCK.z);
  // Each half of the string is a thread of its own, laid anew from its tip to the nock whenever the bow is drawn.
  const halves = [1, -1].map((side) => ({ side, thread: new T.Mesh(new T.CylinderGeometry(0.0032, 0.0032, 1, 4).translate(0, 0.5, 0), cord) }));
  const nocked = new T.Group();
  nocked.add(...arrow());
  const [from, to] = [new T.Vector3(), new T.Vector3()];
  const draw = (amount: number, on: boolean): void => {
    to.set(0, NOCK.y + PULL * Math.min(Math.max(amount, 0), 1), 0);
    for (const { side, thread } of halves) {
      from.set(0, NOCK.y, side * NOCK.z);
      const long = from.distanceTo(to);
      thread.position.copy(from);
      thread.quaternion.setFromUnitVectors(UP, to.clone().sub(from).divideScalar(long));
      thread.scale.y = long;
    }
    nocked.visible = on;
    nocked.position.copy(to);
  };
  draw(0, false);
  return {
    parts: [
      new T.Mesh(joined(limb(1), limb(-1)), yew),
      new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.13, 6).rotateX(Math.PI / 2), leather),
      new T.Mesh(joined(ring(0.07), ring(-0.07), tip(1), tip(-1)), gilt),
      ...halves.map((half) => half.thread),
    ],
    arrow: nocked,
    draw,
  };
}

/** A quiver, standing on its foot at nought and open towards +y: a leather tube with a gilt rim, and the feathered ends of five arrows in it. */
export function quiver(): T.Mesh[] {
  const ends = [[0.012, 0.004, 0.2], [-0.022, 0.014, 0.9], [0.02, -0.02, 1.7], [-0.008, -0.026, 2.6], [-0.03, -0.008, 3.4]].map(([x, z, turn], at) => {
    const tall = 0.6 + (at % 3) * 0.03;
    const vane = (round: number): T.BufferGeometry => new T.BoxGeometry(0.002, 0.1, 0.03).translate(0, tall - 0.06, 0.018).rotateY(turn + round);
    return { stick: new T.CylinderGeometry(0.005, 0.005, 0.2, 4).translate(0, tall - 0.1, 0), vanes: joined(vane(0), vane(2.09), vane(4.19)), x, z };
  });
  return [
    new T.Mesh(new T.CylinderGeometry(0.056, 0.046, 0.5, 7).translate(0, 0.25, 0), leather),
    new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.022, 7).translate(0, 0.5, 0), gilt),
    new T.Mesh(joined(...ends.map((end) => end.stick.translate(end.x, 0, end.z))), shaft),
    new T.Mesh(joined(...ends.map((end) => end.vanes.translate(end.x, 0, end.z))), feather),
  ];
}

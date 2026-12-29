import * as THREE from 'three';
import type { Beast } from './beasts.ts';

/** How many wisps there are so far: no two flicker in time with each other. */
let wisps = 0;

/**
 * A grave wisp: a cold flame that hangs in the air at head height. A white heart burns inside a pale shell, tongues
 * of light rise from it and trail behind when it moves, a face of two hollow eyes and a mouth looks out of it, and
 * motes circle it like moths. It drifts and bobs, flares up and stretches towards its prey to strike, and gutters
 * when it is struck. It gives no light of its own to the ground: its glow is all there is of it.
 */
export function wisp(colour: string): Beast {
  const nth = wisps++;
  const tint = new THREE.Color(colour);
  const lit = (opacity: number, bright = 1): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: tint.clone().multiplyScalar(bright), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const body = new THREE.Group();
  body.position.y = 1.25;
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').lerp(tint, 0.25) }));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 1), lit(0.5));
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), lit(0.16));
  // The face: hollows where the light does not burn.
  const dark = new THREE.MeshBasicMaterial({ color: '#0a1220', transparent: true, opacity: 0.85 });
  const face = new THREE.Group();
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6).scale(1, 1.35, 0.5), dark);
    eye.position.set(side * 0.085, 0.045, 0.235);
    eye.rotation.z = side * 0.35;
    face.add(eye);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6).scale(1.1, 1, 0.5), dark);
  mouth.position.set(0, -0.09, 0.24);
  face.add(mouth);
  // Tongues of flame: tall ones over the heart, shorter ones round it. Each stands on its foot, so it can bend from there.
  const tongues = [[0, 0, 0.5, 0.2], [0.13, 0.02, 0.34, 0.13], [-0.12, -0.04, 0.36, 0.13], [0.03, -0.14, 0.3, 0.12], [-0.05, 0.13, 0.28, 0.11]].map(([x, z, tall, wide], at) => {
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(wide, tall, 6, 3, true).translate(0, tall / 2, 0), lit(at ? 0.3 : 0.42, at ? 0.9 : 1.1));
    tongue.position.set(x, 0.1, z);
    return tongue;
  });
  // A wisp of light that hangs down under it, like the end of a flame turned over.
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 6, 2, true).translate(0, 0.275, 0).rotateX(Math.PI), lit(0.26));
  tail.position.y = -0.12;
  // Motes that circle it, each on a ring of its own.
  const motes = Array.from({ length: 6 }, (_, at) => {
    const ring = new THREE.Group();
    ring.rotation.set(0.5 * Math.sin(at * 2.4), 0, 0.6 * Math.cos(at * 1.7));
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 + (at % 3) * 0.012, 0), lit(0.9, 1.3));
    mote.position.set(0.42 + (at % 2) * 0.14, 0, 0);
    ring.add(mote);
    return ring;
  });
  body.add(halo, shell, heart, face, tail, ...tongues, ...motes);
  const group = new THREE.Group();
  group.add(body);
  // How fast it takes itself to be going, eased so the flame does not snap about, and when it was last asked.
  let pace = 0;
  let last = 0;
  return {
    group,
    // It floats by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      pace += ((moving ? speed ?? 1.1 : 0) - pace) * Math.min(step * 5, 1);
      const t = time + nth * 1.7;
      const strike = Math.sin(attack * Math.PI);
      // The faster it goes, the further the flame lies back; it stretches forward to strike.
      const lean = Math.min(pace / 5, 1);
      const flicker = 1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 13.7) * 0.04;
      // Struck, it gutters: the light shrinks and stutters.
      const life = (1 - hurt * 0.45) * (hurt > 0.2 && Math.sin(t * 60) > 0.3 ? 0.55 : 1);
      const flare = (1 + strike * 0.9) * life;
      body.position.set(Math.sin(t * 0.9) * 0.06, 1.25 + Math.sin(t * 1.8) * 0.12 + strike * 0.1, strike * 0.45 - hurt * 0.15);
      body.rotation.y = Math.sin(t * 0.6) * 0.35 * (1 - strike);
      heart.scale.setScalar(flare * flicker);
      shell.scale.set(flare * (1 + Math.sin(t * 5) * 0.06), flare * (1 + Math.sin(t * 6.3) * 0.08), flare * (1 + strike * 0.5));
      shell.rotation.y = t * 0.7;
      halo.scale.setScalar(flare * (1 + Math.sin(t * 3.1) * 0.1));
      halo.rotation.set(t * 0.3, -t * 0.4, 0);
      face.scale.set(1, 1 + strike * 0.5 - hurt * 0.3, 1);
      mouth.scale.y = 1 + strike * 1.6 + Math.max(Math.sin(t * 1.3), 0) * 0.4;
      tongues.forEach((tongue, at) => {
        // Each tongue wavers at its own rate, grows as the wisp flares, and is blown back as it travels.
        tongue.rotation.set(-lean * 0.9 + Math.sin(t * (3.1 + at * 0.7) + at) * 0.16, 0, Math.sin(t * (2.3 + at * 0.9) + at * 2) * 0.2);
        tongue.scale.set(flare, flare * (1 + Math.sin(t * (6 + at * 1.3) + at) * 0.25 + lean * 0.4), flare);
      });
      tail.rotation.set(lean * 0.7 + Math.sin(t * 2.2) * 0.12, 0, Math.sin(t * 1.7) * 0.15);
      tail.scale.set(life, life * (1 + Math.sin(t * 4.1) * 0.15), life);
      motes.forEach((ring, at) => {
        ring.rotation.y = t * (1.6 + at * 0.35) * (at % 2 ? 1 : -1) + at;
        ring.scale.setScalar(1 + strike * 0.6 - hurt * 0.3);
      });
    },
  };
}

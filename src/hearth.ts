import * as T from 'three';

/** A curling flame mesh, bright at the coals and translucent towards the tip.
 * Both fires share the clock. Each tongue bends at its own rate on the GPU. */
export function hearthFire() {
  const group = new T.Group();
  const clock = { value: 0 };
  const geometry = new T.CylinderGeometry(0.012, 0.26, 1, 7, 7, true).translate(0, 0.5, 0);
  const material = new T.ShaderMaterial({
    uniforms: { clock }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock;
      varying float height;
      void main() {
        vec3 p = position;
        float h = p.y;
        height = h;
        float phase = instanceMatrix[3].x * 17. + instanceMatrix[3].z * 7.;
        float t = clock * 5. + phase;
        p.xz *= 0.65 + 0.52 * sin(h * 3.14) + 0.12 * sin(2.4*t - h*7.);
        p.x += h * (0.18 * sin(t - h * 5.) + 0.12 * sin(clock * 2.));
        p.z += h * 0.12 * cos(1.7*t - h*3.);
        p.y *= 0.91 + 0.21*sin(t) + 0.12*cos(t*2.37);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      varying float height;
      void main() {
        vec3 fire = mix(vec3(2.2,0.91,0.086), vec3(1.8,0.12,0.008), smoothstep(0.13,0.86,height));
        gl_FragColor = vec4(fire, 0.59 * (1.-smoothstep(0.26,1.,height)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const flames = new T.InstancedMesh(geometry, material, 19);
  const transform = new T.Matrix4();
  for (let i = 0; i < flames.count; i++) {
    const x = (i % 10 - 4.5) * 0.34 + (i >= 10 ? 0.16 : 0);
    const h = (1.3 + 0.36 * Math.sin(i * 3.8) - 0.21 * Math.abs(x)) * (i < 10 ? 1 : 0.69);
    flames.setMatrixAt(i, transform.makeScale(1.21, h, 1).setPosition(x, 0.58, 1.53 + (i >= 10 ? 0.37 : 0)));
  }
  group.add(flames);
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: new T.Color(3, 0.8, 0.066) }), 13);
  sparks.frustumCulled = false;
  group.add(sparks);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  const halo = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, '#ffb232ee');
  halo.addColorStop(0.47, '#ff630063');
  halo.addColorStop(1, '#ff340000');
  pen.fillStyle = halo;
  pen.fillRect(0, 0, 128, 128);
  const glow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), blending: T.AdditiveBlending, transparent: true, depthWrite: false });
  const pool = new T.Mesh(new T.PlaneGeometry(5.5, 3.9), glow);
  pool.position.set(0, 1.34, 1.11);
  group.add(pool);
  const spill = new T.Mesh(new T.PlaneGeometry(7.7, 8.5).rotateX(-Math.PI / 2), glow);
  spill.position.set(0, 0.016, 2.1);
  group.add(spill);
  function tick(time: number) {
    clock.value = time;
    glow.opacity = 0.61 + 0.09 * Math.sin(time * 6) + 0.07 * Math.cos(time * 10.3);
    for (let i = 0; i < sparks.count; i++) {
      const t = (time * (0.42 + i * 0.027) + i * 0.613) % 1;
      const r = Math.sin(t * Math.PI) * 0.017;
      sparks.setMatrixAt(i, transform.makeScale(r, r * 2.4, r).setPosition(
        1.32 * Math.sin(i * 4.1) + t * 0.26 * Math.cos(i + time * 4), 0.77 + t * 2.32, 1.84 + 0.27 * Math.sin(i + t * 4)));
    }
    sparks.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return { group, tick };
}

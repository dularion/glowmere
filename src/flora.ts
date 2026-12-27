import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Trees and plants from Kenney's Nature Kit (CC0, see public/models/nature/License.txt),
 * recoloured to the glade's own palette and drawn as instances.
 */

const PALETTE: Record<string, string> = {
  leafsGreen: '#3f9a84',
  leafsDark: '#2a6f6d',
  leafsFall: '#d6a243',
  woodBark: '#7a5a44',
  woodBarkDark: '#5d4536',
  woodBirch: '#e6e1d6',
  grass: '#488a68',
};

interface Part {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  local: THREE.Matrix4;
}

const loader = new GLTFLoader();
const cache = new Map<string, Promise<{ parts: Part[]; height: number }>>();

/** From how far, in metres, a small thing on the ground starts to show, and from where it is all there. */
const FADE_FROM = 52;
const FADE_FULL = 34;

/**
 * The small things on the ground are not there in the distance: they come in grain by grain as the walker nears,
 * instead of standing in the haze as dark specks. Trees and lamps are no business of this file and always show.
 */
function fadesIn(material: THREE.MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      float fadeShare = 1.0 - smoothstep(${FADE_FULL.toFixed(1)}, ${FADE_FROM.toFixed(1)}, length(vViewPosition));
      if (fadeShare < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;`,
    );
  };
  material.customProgramCacheKey = () => 'fades-in';
}

function model(name: string): Promise<{ parts: Part[]; height: number }> {
  let entry = cache.get(name);
  if (!entry) {
    entry = loader.loadAsync(`${import.meta.env.BASE_URL}models/nature/${name}.glb`).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const parts: Part[] = [];
      gltf.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const source = node.material as THREE.MeshStandardMaterial;
        const material = source.clone();
        const colour = PALETTE[source.name];
        if (colour) material.color.set(colour);
        // Flowers are only a hint of colour in the grass: their petals are toned down towards the ground's green.
        else if (name.startsWith('flower')) material.color.lerp(new THREE.Color('#4a8068'), 0.6);
        material.roughness = 0.9;
        material.metalness = 0;
        fadesIn(material);
        parts.push({ geometry: node.geometry, material, local: node.matrixWorld.clone() });
      });
      const box = new THREE.Box3().setFromObject(gltf.scene);
      return { parts, height: box.max.y - box.min.y };
    });
    cache.set(name, entry);
  }
  return entry;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Height in metres the plant should have. */
  height: number;
}

/** Adds every spot of one model as instances; resolves once they are in the scene. */
export async function plant(scene: THREE.Scene, name: string, spots: Spot[], shadows: boolean): Promise<void> {
  if (spots.length === 0) return;
  const { parts, height } = await model(name);
  const dummy = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  for (const part of parts) {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
    spots.forEach((spot, i) => {
      const scale = spot.height / height;
      dummy.position.set(spot.x, spot.y, spot.z);
      dummy.rotation.set(0, spot.turn, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, matrix.multiplyMatrices(dummy.matrix, part.local));
    });
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

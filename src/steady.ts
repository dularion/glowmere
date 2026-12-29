import * as THREE from 'three';

const back = new THREE.Matrix4();
const one = new THREE.Matrix4();

/**
 * Keeps a skin still far from the world's middle (Antonia, 2026-12-30: "the human model jitters"). A skin's
 * corners are moved on the graphics card by its bones' places in the world, in numbers of seven digits: a land
 * that lies ten thousand metres out (land N lies at N * 1000) leaves a millimetre of slack in them, and a face
 * seen from near trembles. Here the bones' places are worked out against the skin's own place first, with the
 * page's full precision, so only small numbers are handed over. The skin's answer to its own place
 * (`bindMatrixInverse`) is then nothing for as long as it is drawn, and is put back afterwards, so that whatever
 * asks the skin where its corners are between two pictures (a ray at a creature, the sculpting brush) is told
 * as before. Every skinned mesh the game builds goes through here once, after it is bound.
 */
export function steady(mesh: THREE.SkinnedMesh): void {
  const skeleton = mesh.skeleton;
  skeleton.update = (): void => {
    back.copy(mesh.matrixWorld).invert();
    const { bones, boneInverses, boneMatrices, boneTexture } = skeleton;
    if (!boneMatrices) return;
    for (let i = 0; i < bones.length; i++) {
      one.multiplyMatrices(back, bones[i].matrixWorld).multiply(boneInverses[i]);
      one.toArray(boneMatrices, i * 16);
    }
    if (boneTexture) boneTexture.needsUpdate = true;
  };
  const { onBeforeRender, onAfterRender } = mesh;
  mesh.onBeforeRender = function (...drawn): void {
    mesh.bindMatrixInverse.identity();
    onBeforeRender.apply(this, drawn);
  };
  mesh.onAfterRender = function (...drawn): void {
    mesh.bindMatrixInverse.copy(mesh.matrixWorld).invert();
    onAfterRender.apply(this, drawn);
  };
}

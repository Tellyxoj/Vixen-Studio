import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CharacterConfig } from '../types/studio';

/**
 * GLTF / GLB Asset Pipeline Adapter
 * -----------------------------------------------------------------------------
 * This project ships with a 100% procedural, zero-404 sculpted CharacterRig so it
 * runs immediately in the browser without external .glb downloads.
 *
 * When you are ready to plug in real 3D character models (e.g., from Blender,
 * VRoid, or Ready Player Me) and skeletal AnimationClips (e.g., from Mixamo):
 *
 * 1. Place your `.glb` file in `public/models/character.glb` and animations in
 *    `public/animations/*.glb`.
 * 2. Ensure your mesh has named blend shapes (morph targets) matching:
 *    - `waistSculpt`, `hipCurve`, `bustVolume`, `athleticTone`
 *    - `jawline`, `cheekbone`, `smile`
 * 3. Call `loadExternalGltfCharacter('/models/character.glb', scene)` below to
 *    initialize the SkinnedMesh + THREE.AnimationMixer, and bind your UI
 *    sliders via `applyConfigToGltfModel()`.
 */

export interface ExternalGltfHandle {
  model: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  morphMeshes: THREE.Mesh[];
  dispose: () => void;
}

export async function loadExternalGltfCharacter(
  url: string,
  scene: THREE.Scene
): Promise<ExternalGltfHandle> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);

  const model = gltf.scene;
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const actions: Record<string, THREE.AnimationAction> = {};
  gltf.animations.forEach((clip) => {
    actions[clip.name] = mixer.clipAction(clip);
  });

  const morphMeshes: THREE.Mesh[] = [];
  model.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
      morphMeshes.push(obj);
    }
  });

  return {
    model,
    mixer,
    actions,
    morphMeshes,
    dispose: () => {
      mixer.stopAllAction();
      scene.remove(model);
    },
  };
}

export function applyConfigToGltfModel(
  handle: ExternalGltfHandle,
  config: CharacterConfig
): void {
  const morphValues: Record<string, number> = {
    waistSculpt: config.body.waistSculpt,
    hipCurve: config.body.hipCurve,
    bustVolume: config.body.bustVolume,
    athleticTone: config.body.athleticTone,
    jawline: config.face.jawline,
    cheekbone: config.face.cheekbone,
    smile: config.face.smile,
  };

  handle.morphMeshes.forEach((mesh) => {
    const dict = mesh.morphTargetDictionary;
    const infl = mesh.morphTargetInfluences;
    if (!dict || !infl) return;

    Object.entries(morphValues).forEach(([key, val]) => {
      const idx = dict[key];
      if (idx !== undefined) {
        infl[idx] = val;
      }
    });
  });

  handle.model.scale.setScalar(config.body.height);
}

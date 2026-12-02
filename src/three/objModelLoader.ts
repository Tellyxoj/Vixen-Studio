import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { CharacterConfig, MotionId } from '../types/studio';

export interface ObjCharacterInstance {
  root: THREE.Group;
  model: THREE.Group;
  materials: {
    skin: THREE.MeshPhysicalMaterial;
    outfit: THREE.MeshPhysicalMaterial;
    hair: THREE.MeshPhysicalMaterial;
    accent: THREE.MeshStandardMaterial;
  };
  meshes: THREE.Mesh[];
  height: number;
  applyConfig: (config: CharacterConfig) => void;
  updateAnimation: (
    motion: MotionId,
    phaseTime: number,
    delta: number,
    speed: number,
    intensity: number
  ) => void;
  dispose: () => void;
}

const DEFAULT_OBJ_PATH = '/models/realistic_game_female.obj';
const DEFAULT_MTL_PATH = '/models/realistic_game_female.mtl';

let cachedObjInstance: THREE.Group | null = null;
let cachedMtlMaterials: MTLLoader.MaterialCreator | null = null;
let activeObjUrl = DEFAULT_OBJ_PATH;
let activeMtlUrl = DEFAULT_MTL_PATH;

const sourceChangeListeners = new Set<() => void>();

export function subscribeObjSourceChange(cb: () => void): () => void {
  sourceChangeListeners.add(cb);
  return () => {
    sourceChangeListeners.delete(cb);
  };
}

export function setCustomObjMtlFiles(objFile: File, mtlFile?: File): void {
  activeObjUrl = URL.createObjectURL(objFile);
  if (mtlFile) {
    activeMtlUrl = URL.createObjectURL(mtlFile);
  } else {
    activeMtlUrl = '';
  }
  cachedObjInstance = null;
  cachedMtlMaterials = null;
  sourceChangeListeners.forEach((cb) => cb());
}

export function setCustomObjUrl(objUrl: string, mtlUrl?: string): void {
  activeObjUrl = objUrl;
  activeMtlUrl = mtlUrl || '';
  cachedObjInstance = null;
  cachedMtlMaterials = null;
  sourceChangeListeners.forEach((cb) => cb());
}

export function resetToDefaultObjModel(): void {
  activeObjUrl = DEFAULT_OBJ_PATH;
  activeMtlUrl = DEFAULT_MTL_PATH;
  cachedObjInstance = null;
  cachedMtlMaterials = null;
  sourceChangeListeners.forEach((cb) => cb());
}

/**
 * Loads the realistic female OBJ model and its MTL material.
 * Applies plain untextured PBR materials with realistic lighting and shadows.
 * Grounds the character flush on the floor at y = 0 in a neutral standing pose.
 */
export async function loadRealisticObjCharacter(
  maxAnisotropy: number = 4
): Promise<ObjCharacterInstance> {
  const root = new THREE.Group();
  root.name = 'Realistic_Game_Female_Root';

  // 1. Plain untextured PBR materials with realistic lighting, specular falloff, and shadows
  const skinMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EAD3C6'), // natural neutral skin tone
    roughness: 0.58,
    metalness: 0.02,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    sheen: 0.25,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#FFE8DD'),
  });

  const outfitMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3A3A46'), // neutral dark athletic fabric
    roughness: 0.68,
    metalness: 0.06,
    sheen: 0.2,
  });

  const hairMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2C221E'), // natural brunette
    roughness: 0.46,
    metalness: 0.08,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });

  const accentMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#EC4899'),
    roughness: 0.4,
    metalness: 0.2,
  });

  // 2. Load MTL if available
  let materialsCreator: MTLLoader.MaterialCreator | null = null;
  if (activeMtlUrl) {
    try {
      const mtlLoader = new MTLLoader();
      materialsCreator = await new Promise<MTLLoader.MaterialCreator>((resolve, reject) => {
        mtlLoader.load(activeMtlUrl, resolve, undefined, reject);
      });
      materialsCreator.preload();
      cachedMtlMaterials = materialsCreator;
    } catch (e) {
      console.warn('Could not load MTL file, falling back to PBR materials:', e);
    }
  }

  // 3. Load OBJ model
  const objLoader = new OBJLoader();
  if (materialsCreator) {
    objLoader.setMaterials(materialsCreator);
  }

  const rawModel = await new Promise<THREE.Group>((resolve, reject) => {
    objLoader.load(activeObjUrl, resolve, undefined, reject);
  });

  // Clone or adapt model
  const model = rawModel.clone();
  root.add(model);

  const meshes: THREE.Mesh[] = [];

  // Traverse and apply plain untextured PBR materials with realistic lighting and shadows
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;

      // Ensure vertex normals are computed for smooth realistic shading
      if (child.geometry && !child.geometry.attributes.normal) {
        child.geometry.computeVertexNormals();
      }

      const name = (child.name || '').toLowerCase();
      const parentName = (child.parent?.name || '').toLowerCase();
      const fullName = `${name}_${parentName}`;

      // Assign plain untextured materials based on mesh naming / MTL material
      if (fullName.includes('hair')) {
        child.material = hairMaterial;
      } else if (
        fullName.includes('outfit') ||
        fullName.includes('top') ||
        fullName.includes('short') ||
        fullName.includes('shoe') ||
        fullName.includes('cloth')
      ) {
        child.material = outfitMaterial;
      } else {
        child.material = skinMaterial;
      }

      meshes.push(child);
    }
  });

  // 4. Ground character precisely flush to the ground at y = 0
  model.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(model);
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());

  // Center X and Z, align lowest Y point with ground plane (y = 0)
  model.position.x = -center.x;
  model.position.z = -center.z;
  model.position.y = -bbox.min.y;
  model.updateMatrixWorld(true);

  const height = size.y > 0.1 ? size.y : 1.70;

  // 5. Apply Character Configuration & Customization
  const applyConfig = (config: CharacterConfig) => {
    // Height proportion scaling
    root.scale.setScalar(config.body.height);

    // Realistic Plain Skin tone (untextured PBR)
    skinMaterial.color.set(config.skin.tone);
    skinMaterial.clearcoat = 0.08 + config.skin.skinGlow * 0.35;
    skinMaterial.roughness = 0.65 - config.skin.skinGlow * 0.22;

    // Hair tone & gloss
    hairMaterial.color.set(config.hair.color);
    hairMaterial.clearcoat = 0.15 + config.hair.gloss * 0.55;
    hairMaterial.roughness = 0.55 - config.hair.gloss * 0.25;

    // Outfit primary & accent styling
    outfitMaterial.color.set(config.outfit.primaryColor);
    outfitMaterial.roughness = 0.75 - config.outfit.sheen * 0.35;
    outfitMaterial.clearcoat = config.outfit.sheen * 0.3;

    accentMaterial.color.set(config.outfit.accentColor);
  };

  // 6. Natural standing pose animations (subtle breathing sway, posture shift, or rotation)
  const updateAnimation = (
    motion: MotionId,
    phaseTime: number,
    delta: number,
    speed: number,
    intensity: number
  ) => {
    const amp = 0.4 + intensity * 0.7;
    const t = phaseTime;

    if (motion === 'idle') {
      // Natural gentle standing breathing & subtle weight shift
      const breath = Math.sin(t * 1.8);
      const sway = Math.sin(t * 0.9);
      model.position.y = -bbox.min.y + breath * 0.005 * amp;
      model.rotation.y = sway * 0.03 * amp;
      model.rotation.z = Math.sin(t * 0.7) * 0.015 * amp;
    } else if (motion === 'studio-sway') {
      const g = Math.sin(t * 2.2);
      const bounce = Math.abs(Math.sin(t * 2.2));
      model.position.y = -bbox.min.y - bounce * 0.012 * amp;
      model.rotation.y = g * 0.08 * amp;
      model.rotation.z = g * 0.03 * amp;
    } else if (motion === 'dynamic-spin') {
      // Complete 360 inspection spin
      model.position.y = -bbox.min.y;
      model.rotation.y = (t * 1.25) % (Math.PI * 2);
      model.rotation.z = 0;
    } else if (motion === 'runway-pose') {
      const p = Math.sin(t * 0.8);
      model.position.y = -bbox.min.y;
      model.rotation.y = 0.15 + p * 0.04 * amp;
      model.rotation.z = 0.02 * amp;
    } else {
      const beat = Math.sin(t * 3.0);
      model.position.y = -bbox.min.y + Math.abs(beat) * 0.015 * amp;
      model.rotation.y = beat * 0.06 * amp;
    }
  };

  return {
    root,
    model,
    materials: {
      skin: skinMaterial,
      outfit: outfitMaterial,
      hair: hairMaterial,
      accent: accentMaterial,
    },
    meshes,
    height,
    applyConfig,
    updateAnimation,
    dispose: () => {
      skinMaterial.dispose();
      outfitMaterial.dispose();
      hairMaterial.dispose();
      accentMaterial.dispose();
    },
  };
}

import * as THREE from 'three';
import { GLTF, GLTFLoader, GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { CharacterConfig, MotionId } from '../types/studio';

const DEFAULT_MODEL_URL = '/models/realistic_female.glb';

interface SpecGlossExtensionDef {
  diffuseFactor?: number[];
  diffuseTexture?: { index: number; texCoord?: number };
  specularFactor?: number[];
  glossinessFactor?: number;
  specularGlossinessTexture?: { index: number; texCoord?: number };
}

/**
 * GLTFLoader plugin implementing KHR_materials_pbrSpecularGlossiness
 * (removed from core Three.js r150+, required for Sketchfab Character Creator GLBs).
 */
class KHRMaterialsPbrSpecularGlossinessPlugin {
  name = 'KHR_materials_pbrSpecularGlossiness';
  parser: GLTFParser;

  constructor(parser: GLTFParser) {
    this.parser = parser;
  }

  getMaterialType(materialIndex: number) {
    const matDef = this.parser.json.materials?.[materialIndex];
    if (matDef?.extensions?.[this.name]) {
      return THREE.MeshPhysicalMaterial;
    }
    return null;
  }

  extendMaterialParams(materialIndex: number, materialParams: Record<string, unknown>) {
    const matDef = this.parser.json.materials?.[materialIndex];
    const ext = matDef?.extensions?.[this.name] as SpecGlossExtensionDef | undefined;
    if (!ext) return Promise.resolve();

    const pending: Promise<unknown>[] = [];

    const color = new THREE.Color(1, 1, 1);
    let opacity = 1;
    if (Array.isArray(ext.diffuseFactor)) {
      const df = ext.diffuseFactor;
      color.setRGB(df[0] ?? 1, df[1] ?? 1, df[2] ?? 1, THREE.SRGBColorSpace);
      opacity = df[3] ?? 1;
    }
    materialParams.color = color;
    materialParams.opacity = opacity;
    materialParams.metalness = 0.04;

    const glossiness = ext.glossinessFactor !== undefined ? ext.glossinessFactor : 0.25;
    materialParams.roughness = THREE.MathUtils.clamp(1.0 - glossiness, 0.14, 0.92);

    if (Array.isArray(ext.specularFactor)) {
      const sf = ext.specularFactor;
      materialParams.specularColor = new THREE.Color(
        sf[0] ?? 0.2,
        sf[1] ?? 0.2,
        sf[2] ?? 0.2
      );
    }

    if (ext.diffuseTexture !== undefined) {
      pending.push(
        this.parser.assignTexture(
          materialParams,
          'map',
          ext.diffuseTexture,
          THREE.SRGBColorSpace
        )
      );
    }

    if (ext.specularGlossinessTexture !== undefined) {
      pending.push(
        this.parser.assignTexture(
          materialParams,
          'specularColorMap',
          ext.specularGlossinessTexture,
          THREE.SRGBColorSpace
        )
      );
    }

    return Promise.all(pending);
  }
}

interface CachedModelData {
  gltf: GLTF;
  filteredClip: THREE.AnimationClip | null;
  baseScale: number;
  baseOffset: THREE.Vector3;
}

let activeModelUrl = DEFAULT_MODEL_URL;
let cachedPromise: Promise<CachedModelData | null> | null = null;
const progressListeners = new Set<(pct: number) => void>();
const sourceListeners = new Set<() => void>();
let lastProgress = 0;

function notifyProgress(pct: number) {
  lastProgress = pct;
  progressListeners.forEach((cb) => cb(pct));
}

export function subscribeModelProgress(cb: (pct: number) => void): () => void {
  progressListeners.add(cb);
  cb(lastProgress);
  return () => {
    progressListeners.delete(cb);
  };
}

export function subscribeModelSourceChange(cb: () => void): () => void {
  sourceListeners.add(cb);
  return () => {
    sourceListeners.delete(cb);
  };
}

export function loadCustomGlbFile(file: File): void {
  const objectUrl = URL.createObjectURL(file);
  activeModelUrl = objectUrl;
  cachedPromise = null;
  lastProgress = 0;
  sourceListeners.forEach((cb) => cb());
}

export function resetToDefaultModelSource(): void {
  activeModelUrl = DEFAULT_MODEL_URL;
  cachedPromise = null;
  lastProgress = 0;
  sourceListeners.forEach((cb) => cb());
}

function isValidGlbOrGltfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer, 0, 4);
  // Binary glTF magic bytes: "glTF" (0x67, 0x6C, 0x54, 0x46)
  if (view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46) {
    return true;
  }
  // Or JSON .gltf starting with '{' (ignoring leading whitespace)
  const firstChar = String.fromCharCode(view[0]).trim();
  return firstChar === '{';
}

export function loadRealisticModelTemplate(): Promise<CachedModelData | null> {
  if (cachedPromise) return cachedPromise;

  const targetUrl = activeModelUrl;

  cachedPromise = (async () => {
    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        return null;
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        // Vite SPA fallback returned index.html because /models/realistic_female.glb is absent
        return null;
      }

      const contentLength = Number(response.headers.get('content-length') || 0);
      let arrayBuffer: ArrayBuffer;

      if (response.body && contentLength > 0) {
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            notifyProgress(Math.min(96, Math.round((received / contentLength) * 100)));
          }
        }

        const merged = new Uint8Array(received);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        arrayBuffer = merged.buffer;
      } else {
        arrayBuffer = await response.arrayBuffer();
      }

      if (!isValidGlbOrGltfBuffer(arrayBuffer)) {
        return null;
      }

      const loader = new GLTFLoader();
      loader.register((parser) => new KHRMaterialsPbrSpecularGlossinessPlugin(parser));

      const gltf = await new Promise<GLTF>((resolve, reject) => {
        loader.parse(arrayBuffer, '', resolve, reject);
      });

      notifyProgress(100);
      const sceneRoot = gltf.scene;

      // Hide Sketchfab floor plane / shadow catcher meshes so our stages show cleanly
      sceneRoot.traverse((obj) => {
        const name = obj.name || '';
        if (
          name.includes('Plane_001') ||
          name.includes('Shadow_Catcher') ||
          name.includes('Preview_Camera')
        ) {
          obj.visible = false;
        }
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      // Compute normalized scale (target height ~1.68m) & ground offset
      sceneRoot.updateMatrixWorld(true);
      const box = new THREE.Box3();
      sceneRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.visible) {
          box.expandByObject(obj);
        }
      });

      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const targetHeight = 1.68;
      const baseScale = size.y > 0.01 ? targetHeight / size.y : 1;
      const baseOffset = new THREE.Vector3(
        -center.x * baseScale,
        -box.min.y * baseScale,
        -center.z * baseScale
      );

      // Filter out camera tracks from FBXExportClip_0
      let filteredClip: THREE.AnimationClip | null = null;
      if (gltf.animations && gltf.animations.length > 0) {
        const rawClip = gltf.animations[0];
        const charTracks = rawClip.tracks.filter(
          (track) => !track.name.includes('Preview_Camera')
        );
        if (charTracks.length > 0) {
          filteredClip = new THREE.AnimationClip(
            rawClip.name,
            rawClip.duration,
            charTracks
          );
        }
      }

      return { gltf, filteredClip, baseScale, baseOffset };
    } catch {
      return null;
    }
  })();

  return cachedPromise;
}

export interface RealisticCharacterInstance {
  root: THREE.Group;
  modelRoot: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  clipAction: THREE.AnimationAction | null;
  bones: Record<string, THREE.Object3D>;
  materialsByName: Map<string, THREE.Material[]>;
  meshesByName: Map<string, THREE.Mesh[]>;
  baseScale: number;
  baseOffset: THREE.Vector3;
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

const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _restColor = new THREE.Color(1, 1, 1);
const _tintColor = new THREE.Color();

function setBoneOffset(
  bone: THREE.Object3D | undefined,
  rx: number,
  ry: number,
  rz: number,
  lambda: number,
  delta: number
) {
  if (!bone) return;
  const restQuat = bone.userData.restQuat as THREE.Quaternion | undefined;
  if (!restQuat) return;
  _tmpEuler.set(rx, ry, rz, 'XYZ');
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpQuat.premultiply(restQuat);
  const t = 1 - Math.exp(-lambda * delta);
  bone.quaternion.slerp(_tmpQuat, t);
}

export async function createRealisticCharacterInstance(
  maxAnisotropy: number
): Promise<RealisticCharacterInstance | null> {
  const data = await loadRealisticModelTemplate();
  if (!data) return null;

  const { gltf, filteredClip, baseScale, baseOffset } = data;

  const root = new THREE.Group();
  root.name = 'RealisticCharacterRoot';

  const clonedModel = SkeletonUtils.clone(gltf.scene);
  clonedModel.scale.setScalar(baseScale);
  clonedModel.position.copy(baseOffset);
  root.add(clonedModel);

  const bones: Record<string, THREE.Object3D> = {};
  const materialsByName = new Map<string, THREE.Material[]>();
  const meshesByName = new Map<string, THREE.Mesh[]>();
  const clonedMaterials: THREE.Material[] = [];

  clonedModel.traverse((obj) => {
    if (obj instanceof THREE.Bone || obj.name.startsWith('CC_Base_')) {
      bones[obj.name] = obj;
      obj.userData.restQuat = obj.quaternion.clone();
      obj.userData.restPos = obj.position.clone();
      obj.userData.restScale = obj.scale.clone();
    }

    if (obj instanceof THREE.Mesh) {
      const mName = obj.name || '';
      if (
        mName.includes('Plane_001') ||
        mName.includes('Shadow_Catcher') ||
        mName.includes('Preview_Camera')
      ) {
        obj.visible = false;
        return;
      }

      obj.castShadow = true;
      obj.receiveShadow = true;

      if (!meshesByName.has(mName)) meshesByName.set(mName, []);
      meshesByName.get(mName)!.push(obj);

      const cloneMat = (mat: THREE.Material): THREE.Material => {
        const c = mat.clone();
        clonedMaterials.push(c);
        const matName = c.name || '';

        if (c instanceof THREE.MeshStandardMaterial || c instanceof THREE.MeshPhysicalMaterial) {
          if (c.map) {
            c.map.colorSpace = THREE.SRGBColorSpace;
            c.map.anisotropy = maxAnisotropy;
          }

          if (
            matName.includes('Hair_Transparency') ||
            matName.includes('Scalp_Transparency') ||
            matName.includes('Eyelash') ||
            matName.includes('Brow')
          ) {
            c.alphaTest = 0.28;
            c.transparent = true;
            c.depthWrite = true;
            c.side = THREE.DoubleSide;
          } else if (matName.includes('Tearline') || matName.includes('Eye_Occlusion')) {
            c.transparent = true;
            c.depthWrite = false;
            c.opacity = 0.35;
          } else if (matName.includes('High_Heels')) {
            c.transparent = false;
            c.alphaTest = 0.3;
          } else if (matName.includes('Std_Skin_')) {
            c.roughness = 0.56;
            c.metalness = 0.02;
            if (c instanceof THREE.MeshPhysicalMaterial) {
              c.sheen = 0.2;
              c.sheenRoughness = 0.7;
              c.sheenColor = new THREE.Color('#FFD9C9');
            }
          }
          c.needsUpdate = true;
        }

        if (!materialsByName.has(matName)) materialsByName.set(matName, []);
        materialsByName.get(matName)!.push(c);
        return c;
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(cloneMat);
      } else if (obj.material) {
        obj.material = cloneMat(obj.material);
      }
    }
  });

  const mixer = new THREE.AnimationMixer(clonedModel);
  let clipAction: THREE.AnimationAction | null = null;
  if (filteredClip) {
    clipAction = mixer.clipAction(filteredClip);
    clipAction.play();
    clipAction.paused = true;
  }

  let clipWeight = 0;

  const applyConfig = (config: CharacterConfig) => {
    root.scale.setScalar(config.body.height);

    const scaleBone = (name: string, sx: number, sy: number, sz: number) => {
      const b = bones[name];
      if (!b) return;
      const rs = (b.userData.restScale as THREE.Vector3) || new THREE.Vector3(1, 1, 1);
      b.scale.set(rs.x * sx, rs.y * sy, rs.z * sz);
    };

    const waistScale = 1.08 - config.body.waistSculpt * 0.22;
    scaleBone('CC_Base_Waist_036', waistScale, 1, waistScale);

    const hipScale = 0.9 + config.body.hipCurve * 0.24;
    scaleBone('CC_Base_Pelvis_05', hipScale, 1, hipScale);

    const bustScale = 0.85 + config.body.bustVolume * 0.34;
    scaleBone('CC_Base_L_Breast_077', bustScale, bustScale, bustScale);
    scaleBone('CC_Base_R_Breast_079', bustScale, bustScale, bustScale);

    const toneScale = 0.92 + config.body.athleticTone * 0.16;
    scaleBone('CC_Base_Spine02_038', toneScale, 1, toneScale * 0.98);
    scaleBone('CC_Base_L_Upperarm_053', toneScale, 1, toneScale);
    scaleBone('CC_Base_R_Upperarm_081', toneScale, 1, toneScale);

    const legLen = config.body.limbLength;
    scaleBone(
      'CC_Base_L_Thigh_06',
      0.95 + config.body.hipCurve * 0.1,
      legLen,
      0.95 + config.body.hipCurve * 0.1
    );
    scaleBone(
      'CC_Base_R_Thigh_021',
      0.95 + config.body.hipCurve * 0.1,
      legLen,
      0.95 + config.body.hipCurve * 0.1
    );

    _tintColor.set(config.skin.tone);
    _tintColor.lerp(_restColor, 0.38);
    ['Std_Skin_Head', 'Std_Skin_Body', 'Std_Skin_Arm', 'Std_Skin_Leg'].forEach((mName) => {
      materialsByName.get(mName)?.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
          m.color.copy(_tintColor);
          m.roughness = 0.64 - config.skin.skinGlow * 0.24;
          if (m instanceof THREE.MeshPhysicalMaterial) {
            m.clearcoat = config.skin.skinGlow * 0.28;
          }
        }
      });
    });

    materialsByName.get('Std_Nails')?.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        m.color.set(config.skin.lipColor);
      }
    });

    _tintColor.set(config.skin.eyeColor).lerp(_restColor, 0.35);
    ['Std_Cornea_R', 'Std_Cornea_L', 'Std_Eye_R', 'Std_Eye_L'].forEach((mName) => {
      materialsByName.get(mName)?.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.color.copy(_tintColor);
        }
      });
    });

    _tintColor.set(config.hair.color).lerp(_restColor, 0.22);
    [
      'Hair_Transparency',
      'Hair_Transparency_0',
      'Hair_Transparency_1',
      'Hair_Transparency_2',
      'Scalp_Transparency',
    ].forEach((mName) => {
      materialsByName.get(mName)?.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
          m.color.copy(_tintColor);
          m.roughness = 0.52 - config.hair.gloss * 0.28;
        }
      });
    });

    const setMeshGroupVisible = (substr: string, visible: boolean) => {
      meshesByName.forEach((arr, key) => {
        if (key.includes(substr)) {
          arr.forEach((mesh) => {
            mesh.visible = visible;
          });
        }
      });
    };

    const hStyle = config.hair.style;
    setMeshGroupVisible('Hair_Base', true);
    setMeshGroupVisible('Bang_Hair', hStyle !== 'pixie-cut');
    setMeshGroupVisible('Bun_Hair', hStyle === 'high-ponytail' || hStyle === 'twin-buns');
    setMeshGroupVisible('Real_Hair', hStyle === 'long-waves' || hStyle === 'sleek-bob');

    _tintColor.set(config.outfit.primaryColor).lerp(_restColor, 0.25);
    materialsByName.get('Female_T_Shirt')?.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        m.color.copy(_tintColor);
        m.roughness = 0.72 - config.outfit.sheen * 0.38;
      }
    });

    _tintColor.set(config.outfit.accentColor).lerp(_restColor, 0.25);
    materialsByName.get('Denim_shorts')?.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        m.color.copy(_tintColor);
        m.roughness = 0.78 - config.outfit.sheen * 0.32;
      }
    });

    materialsByName.get('High_Heels')?.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        m.color.copy(_tintColor);
        m.roughness = 0.45 - config.outfit.sheen * 0.25;
      }
    });
  };

  const updateAnimation = (
    motion: MotionId,
    phaseTime: number,
    delta: number,
    speed: number,
    intensity: number
  ) => {
    const useEmbeddedClip = motion === 'idle' && clipAction !== null;
    const targetClipWeight = useEmbeddedClip ? 1 : 0;
    clipWeight = THREE.MathUtils.damp(clipWeight, targetClipWeight, 6.0, delta);

    if (clipAction) {
      clipAction.paused = clipWeight < 0.02 || speed === 0;
      clipAction.setEffectiveWeight(clipWeight);
      mixer.update(delta * speed);
    }

    if (clipWeight > 0.85) {
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, 8, delta);
      return;
    }

    const amp = 0.4 + intensity * 0.8;
    const t = phaseTime;
    const lambda = 7.5;

    const hip = bones['CC_Base_Hip_04'];
    const waist = bones['CC_Base_Waist_036'];
    const spine = bones['CC_Base_Spine01_037'];
    const chest = bones['CC_Base_Spine02_038'];
    const neck = bones['CC_Base_NeckTwist01_039'];
    const head = bones['CC_Base_Head_041'];
    const lArm = bones['CC_Base_L_Upperarm_053'];
    const lForearm = bones['CC_Base_L_Forearm_054'];
    const rArm = bones['CC_Base_R_Upperarm_081'];
    const rForearm = bones['CC_Base_R_Forearm_082'];
    const lThigh = bones['CC_Base_L_Thigh_06'];
    const lCalf = bones['CC_Base_L_Calf_07'];
    const rThigh = bones['CC_Base_R_Thigh_021'];
    const rCalf = bones['CC_Base_R_Calf_022'];

    if (motion === 'runway-pose') {
      const sway = Math.sin(t * 0.85);
      setBoneOffset(hip, 0, 0.16 + sway * 0.05 * amp, 0.04 * amp, lambda, delta);
      setBoneOffset(waist, 0, -0.08, -0.04 * amp, lambda, delta);
      setBoneOffset(spine, -0.02, -0.06, 0, lambda, delta);
      setBoneOffset(chest, 0, -0.06, 0, lambda, delta);
      setBoneOffset(neck, 0, -0.08, 0, lambda, delta);
      setBoneOffset(head, -0.04, -0.1 + Math.sin(t * 0.7) * 0.06 * amp, 0.03, lambda, delta);
      setBoneOffset(lArm, 0.12, 0.15, 0.25 * amp, lambda, delta);
      setBoneOffset(lForearm, -0.35 * amp, 0, 0.45 * amp, lambda, delta);
      setBoneOffset(rArm, 0.04, -0.05, -0.08, lambda, delta);
      setBoneOffset(rForearm, -0.15, 0, 0, lambda, delta);
      setBoneOffset(lThigh, -0.08, 0, 0, lambda, delta);
      setBoneOffset(lCalf, 0.12, 0, 0, lambda, delta);
      setBoneOffset(rThigh, 0.06, 0, 0, lambda, delta);
      setBoneOffset(rCalf, 0.05, 0, 0, lambda, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, lambda, delta);
    } else if (motion === 'studio-sway') {
      const g = Math.sin(t * 2.2);
      const b = Math.abs(Math.sin(t * 2.2));
      setBoneOffset(hip, 0.04 * b * amp, g * 0.14 * amp, g * 0.05 * amp, lambda, delta);
      setBoneOffset(waist, 0, -g * 0.08 * amp, -g * 0.04 * amp, lambda, delta);
      setBoneOffset(spine, 0.03 * b, -g * 0.06 * amp, 0, lambda, delta);
      setBoneOffset(chest, 0, -g * 0.06 * amp, 0, lambda, delta);
      setBoneOffset(neck, 0, g * 0.06 * amp, 0, lambda, delta);
      setBoneOffset(head, Math.sin(t * 1.1) * 0.05 * amp, g * 0.1 * amp, g * 0.04 * amp, lambda, delta);
      setBoneOffset(
        lArm,
        -0.18 + Math.cos(t * 2.2) * 0.15 * amp,
        0,
        0.22 + g * 0.14 * amp,
        lambda,
        delta
      );
      setBoneOffset(lForearm, -0.55 + g * 0.2 * amp, 0, 0.2, lambda, delta);
      setBoneOffset(
        rArm,
        -0.18 - Math.cos(t * 2.2) * 0.15 * amp,
        0,
        -0.22 + g * 0.14 * amp,
        lambda,
        delta
      );
      setBoneOffset(rForearm, -0.55 - g * 0.2 * amp, 0, -0.2, lambda, delta);
      setBoneOffset(lThigh, -b * 0.1 * amp, 0, 0, lambda, delta);
      setBoneOffset(lCalf, b * 0.2 * amp, 0, 0, lambda, delta);
      setBoneOffset(rThigh, -b * 0.1 * amp, 0, 0, lambda, delta);
      setBoneOffset(rCalf, b * 0.2 * amp, 0, 0, lambda, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, lambda, delta);
    } else if (motion === 'dynamic-spin') {
      const lift = Math.max(0, Math.sin(t * 2.2));
      setBoneOffset(hip, 0, 0, 0, lambda, delta);
      setBoneOffset(waist, 0.03, 0, 0, lambda, delta);
      setBoneOffset(spine, 0.02, 0, 0, lambda, delta);
      setBoneOffset(chest, 0, 0, 0, lambda, delta);
      setBoneOffset(neck, 0, 0, 0, lambda, delta);
      setBoneOffset(head, -0.04, 0.08, 0, lambda, delta);
      setBoneOffset(lArm, -0.35 * amp, 0, 0.65 * amp, lambda, delta);
      setBoneOffset(lForearm, -0.4, 0, 0.3, lambda, delta);
      setBoneOffset(rArm, -0.35 * amp, 0, -0.65 * amp, lambda, delta);
      setBoneOffset(rForearm, -0.4, 0, -0.3, lambda, delta);
      setBoneOffset(lThigh, -0.15 * lift * amp, 0, 0, lambda, delta);
      setBoneOffset(lCalf, 0.3 * lift * amp, 0, 0, lambda, delta);
      setBoneOffset(rThigh, 0, 0, 0, lambda, delta);
      setBoneOffset(rCalf, 0.05, 0, 0, lambda, delta);
      root.rotation.y = (t * 1.25) % (Math.PI * 2);
    } else if (motion === 'fitness-stretch') {
      const reach = (Math.sin(t * 1.5) + 1) * 0.5;
      setBoneOffset(hip, (1 - reach) * 0.06 * amp, 0, 0, lambda, delta);
      setBoneOffset(waist, (1 - reach) * 0.08 * amp, 0, 0, lambda, delta);
      setBoneOffset(spine, -reach * 0.06 * amp, 0, 0, lambda, delta);
      setBoneOffset(chest, -reach * 0.06 * amp, 0, 0, lambda, delta);
      setBoneOffset(neck, -reach * 0.08 * amp, 0, 0, lambda, delta);
      setBoneOffset(head, -reach * 0.08 * amp, 0, 0, lambda, delta);
      setBoneOffset(lArm, -0.2 * reach, 0, 0.25 + reach * 1.35 * amp, lambda, delta);
      setBoneOffset(lForearm, -0.2, 0, 0, lambda, delta);
      setBoneOffset(rArm, -0.2 * reach, 0, -0.25 - reach * 1.35 * amp, lambda, delta);
      setBoneOffset(rForearm, -0.2, 0, 0, lambda, delta);
      setBoneOffset(lThigh, -(1 - reach) * 0.16 * amp, 0, 0, lambda, delta);
      setBoneOffset(lCalf, (1 - reach) * 0.32 * amp, 0, 0, lambda, delta);
      setBoneOffset(rThigh, -(1 - reach) * 0.16 * amp, 0, 0, lambda, delta);
      setBoneOffset(rCalf, (1 - reach) * 0.32 * amp, 0, 0, lambda, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, lambda, delta);
    } else {
      const beat = Math.sin(t * 3.2);
      const half = Math.sin(t * 1.6);
      const step = Math.abs(Math.cos(t * 1.6));
      setBoneOffset(hip, 0.05 * step * amp, half * 0.22 * amp, beat * 0.07 * amp, lambda, delta);
      setBoneOffset(waist, 0, -half * 0.12 * amp, -beat * 0.05 * amp, lambda, delta);
      setBoneOffset(spine, 0, -half * 0.08 * amp, 0, lambda, delta);
      setBoneOffset(chest, 0, -half * 0.08 * amp, 0, lambda, delta);
      setBoneOffset(neck, 0, half * 0.08 * amp, 0, lambda, delta);
      setBoneOffset(
        head,
        Math.sin(t * 3.2) * 0.05 * amp,
        half * 0.14 * amp,
        -beat * 0.05 * amp,
        lambda,
        delta
      );
      setBoneOffset(lArm, -0.35 + half * 0.25 * amp, 0, 0.4 + beat * 0.45 * amp, lambda, delta);
      setBoneOffset(lForearm, -0.7 + beat * 0.3 * amp, 0, 0.25, lambda, delta);
      setBoneOffset(rArm, -0.35 - half * 0.25 * amp, 0, -0.4 + beat * 0.45 * amp, lambda, delta);
      setBoneOffset(rForearm, -0.7 - beat * 0.3 * amp, 0, -0.25, lambda, delta);
      setBoneOffset(lThigh, Math.max(0, half) * -0.22 * amp, 0, 0, lambda, delta);
      setBoneOffset(lCalf, Math.max(0, half) * 0.4 * amp, 0, 0, lambda, delta);
      setBoneOffset(rThigh, Math.max(0, -half) * -0.22 * amp, 0, 0, lambda, delta);
      setBoneOffset(rCalf, Math.max(0, -half) * 0.4 * amp, 0, 0, lambda, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, lambda, delta);
    }
  };

  return {
    root,
    modelRoot: clonedModel,
    mixer,
    clipAction,
    bones,
    materialsByName,
    meshesByName,
    baseScale,
    baseOffset,
    applyConfig,
    updateAnimation,
    dispose: () => {
      mixer.stopAllAction();
      clonedMaterials.forEach((m) => m.dispose());
    },
  };
}

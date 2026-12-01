import * as THREE from 'three';
import { CharacterConfig, HairStyleId, OutfitId } from '../types/studio';
import { createIrisTexture } from './proceduralTextures';

export interface CharacterBones {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  leftHand: THREE.Group;
  rightShoulder: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHand: THREE.Group;
  leftHip: THREE.Group;
  leftThigh: THREE.Group;
  leftShin: THREE.Group;
  leftFoot: THREE.Group;
  rightHip: THREE.Group;
  rightThigh: THREE.Group;
  rightShin: THREE.Group;
  rightFoot: THREE.Group;
}

export interface CharacterRigInstance {
  root: THREE.Group;
  bones: CharacterBones;
  torsoMesh: THREE.Mesh;
  pelvisMesh: THREE.Mesh;
  headMesh: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  upperLip: THREE.Mesh;
  lowerLip: THREE.Mesh;
  leftBlush: THREE.Mesh;
  rightBlush: THREE.Mesh;
  leftEyeshadow: THREE.Mesh;
  rightEyeshadow: THREE.Mesh;
  hairGroups: Record<HairStyleId, THREE.Group>;
  outfitGroups: Record<OutfitId, THREE.Group>;
  materials: {
    skin: THREE.MeshPhysicalMaterial;
    hair: THREE.MeshPhysicalMaterial;
    hairHighlight: THREE.MeshPhysicalMaterial;
    eye: THREE.MeshStandardMaterial;
    lip: THREE.MeshPhysicalMaterial;
    blush: THREE.MeshStandardMaterial;
    eyeshadow: THREE.MeshStandardMaterial;
    brow: THREE.MeshStandardMaterial;
    outfitPrimary: THREE.MeshPhysicalMaterial;
    outfitAccent: THREE.MeshStandardMaterial;
    outfitTrim: THREE.MeshStandardMaterial;
    shoe: THREE.MeshStandardMaterial;
  };
  currentEyeColor: string;
  maxAnisotropy: number;
  dispose: () => void;
}

/**
 * Helper to build a LatheGeometry with real morph targets computed per-vertex.
 */
function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  // Profile from pelvis-waist seam (y=0) up to clavicle/neck base (y=0.50)
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.02),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.125, 0.06),
    new THREE.Vector2(0.108, 0.13), // waist
    new THREE.Vector2(0.118, 0.21), // ribs
    new THREE.Vector2(0.138, 0.31), // chest/bust line
    new THREE.Vector2(0.145, 0.40), // upper chest
    new THREE.Vector2(0.115, 0.46), // shoulder slope
    new THREE.Vector2(0.052, 0.49), // neck base
    new THREE.Vector2(0.001, 0.50),
  ];

  const geom = new THREE.LatheGeometry(points, 36);
  // Subtle natural anatomical flattening (wider X than Z)
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Flatten depth slightly relative to width
    const zScale = y > 0.25 && y < 0.42 && z > 0 ? 0.88 : 0.78;
    pos.setXYZ(i, x * 1.12, y, z * zScale);
  }
  geom.computeVertexNormals();

  // Build real morphTargets: waistSculpt, hipCurve, bustVolume, athleticTone
  const count = pos.count;
  const waistArr = new Float32Array(count * 3);
  const hipArr = new Float32Array(count * 3);
  const bustArr = new Float32Array(count * 3);
  const toneArr = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // 1. Waist Sculpt (tapers y around 0.13)
    const waistMask = Math.exp(-Math.pow((y - 0.13) / 0.075, 2));
    waistArr[i * 3] = x * (1 - 0.24 * waistMask);
    waistArr[i * 3 + 1] = y;
    waistArr[i * 3 + 2] = z * (1 - 0.18 * waistMask);

    // 2. Hip Curve (widens lower torso/hip transition y <= 0.1)
    const hipMask = Math.max(0, 1 - y / 0.14);
    hipArr[i * 3] = x * (1 + 0.22 * hipMask);
    hipArr[i * 3 + 1] = y;
    hipArr[i * 3 + 2] = z * (1 + 0.18 * hipMask);

    // 3. Bust Volume (anterior upper chest y around 0.31, z > 0)
    const bustYMask = Math.exp(-Math.pow((y - 0.31) / 0.065, 2));
    const frontFactor = z > 0 ? Math.min(1, z / 0.08) : 0;
    const bilateral = 0.65 + 0.35 * Math.min(1, Math.abs(x) / 0.07);
    const bustOffset = 0.048 * bustYMask * frontFactor * bilateral;
    bustArr[i * 3] = x * (1 + 0.07 * bustYMask);
    bustArr[i * 3 + 1] = y - 0.008 * bustYMask * frontFactor;
    bustArr[i * 3 + 2] = z + bustOffset;

    // 4. Athletic Tone (broadens upper chest/shoulders y around 0.40)
    const toneMask = Math.exp(-Math.pow((y - 0.40) / 0.08, 2));
    toneArr[i * 3] = x * (1 + 0.14 * toneMask);
    toneArr[i * 3 + 1] = y;
    toneArr[i * 3 + 2] = z * (1 + 0.06 * toneMask);
  }

  geom.morphAttributes.position = [
    new THREE.BufferAttribute(waistArr, 3),
    new THREE.BufferAttribute(hipArr, 3),
    new THREE.BufferAttribute(bustArr, 3),
    new THREE.BufferAttribute(toneArr, 3),
  ];
  geom.morphTargetsRelative = false;

  return geom;
}

function createSculptedPelvisGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.09),
    new THREE.Vector2(0.095, -0.07),
    new THREE.Vector2(0.148, -0.02),
    new THREE.Vector2(0.146, 0.04),
    new THREE.Vector2(0.132, 0.08),
    new THREE.Vector2(0.001, 0.09),
  ];
  const geom = new THREE.LatheGeometry(points, 32);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle posterior curve
    const backOffset = z < 0 ? z * 0.94 : z * 0.78;
    pos.setXYZ(i, x * 1.12, y, backOffset);
  }
  geom.computeVertexNormals();

  // Morph target for hipCurve
  const hipArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    hipArr[i * 3] = x * 1.24;
    hipArr[i * 3 + 1] = y;
    hipArr[i * 3 + 2] = z < 0 ? z * 1.22 : z * 1.08;
  }
  geom.morphAttributes.position = [new THREE.BufferAttribute(hipArr, 3)];
  geom.morphTargetsRelative = false;
  return geom;
}

function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.105, 36, 32);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Elongate head vertically into refined cranium + oval jaw
    y *= 1.18;
    z *= 1.06;
    if (y < 0) {
      // Taper lower jaw & chin softly forward
      const t = Math.min(1, Math.abs(y) / 0.125);
      x *= 1 - 0.28 * t;
      z = z > 0 ? z * (1 - 0.1 * t) + 0.012 * t * (1 - t) : z * (1 - 0.22 * t);
    }
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();

  // Morph targets: jawline, cheekbone, smile
  const count = pos.count;
  const jawArr = new Float32Array(count * 3);
  const cheekArr = new Float32Array(count * 3);
  const smileArr = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // 1. Jawline (sharper V-taper on lower face)
    const jawMask = y < -0.015 ? Math.min(1, Math.abs(y + 0.015) / 0.10) : 0;
    jawArr[i * 3] = x * (1 - 0.18 * jawMask);
    jawArr[i * 3 + 1] = y - 0.008 * jawMask;
    jawArr[i * 3 + 2] = z > 0 ? z + 0.008 * jawMask : z;

    // 2. Cheekbone (upper lateral cheek prominence)
    const cheekMask =
      Math.exp(-Math.pow((y + 0.01) / 0.03, 2)) *
      (z > 0.02 ? 1 : 0) *
      Math.min(1, Math.abs(x) / 0.04);
    cheekArr[i * 3] = x * (1 + 0.12 * cheekMask);
    cheekArr[i * 3 + 1] = y + 0.005 * cheekMask;
    cheekArr[i * 3 + 2] = z + 0.014 * cheekMask;

    // 3. Smile (subtle lift around lower cheek / mouth corners)
    const smileMask =
      Math.exp(-Math.pow((y + 0.05) / 0.025, 2)) *
      (z > 0.04 ? 1 : 0) *
      Math.exp(-Math.pow((Math.abs(x) - 0.032) / 0.025, 2));
    smileArr[i * 3] = x * (1 + 0.08 * smileMask);
    smileArr[i * 3 + 1] = y + 0.008 * smileMask;
    smileArr[i * 3 + 2] = z + 0.008 * smileMask;
  }

  geom.morphAttributes.position = [
    new THREE.BufferAttribute(jawArr, 3),
    new THREE.BufferAttribute(cheekArr, 3),
    new THREE.BufferAttribute(smileArr, 3),
  ];
  geom.morphTargetsRelative = false;

  return geom;
}

function createLimbGeometry(
  topR: number,
  midR: number,
  botR: number,
  length: number
): THREE.BufferGeometry {
  // Pivot at top (y = 0) extending downward to y = -length
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -length),
    new THREE.Vector2(botR, -length * 0.96),
    new THREE.Vector2(botR * 1.05, -length * 0.8),
    new THREE.Vector2(midR, -length * 0.45),
    new THREE.Vector2(topR, -length * 0.08),
    new THREE.Vector2(topR * 0.88, 0),
    new THREE.Vector2(0.001, 0),
  ];
  const geom = new THREE.LatheGeometry(points, 22);
  geom.computeVertexNormals();
  return geom;
}

function buildHairStyles(
  hairMat: THREE.MeshPhysicalMaterial,
  highlightMat: THREE.MeshPhysicalMaterial
): Record<HairStyleId, THREE.Group> {
  // 1. Sleek Bob
  const bobGroup = new THREE.Group();
  const capGeom = new THREE.SphereGeometry(0.116, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const cap = new THREE.Mesh(capGeom, hairMat);
  cap.scale.set(1.02, 1.12, 1.08);
  cap.position.set(0, 0.015, -0.006);
  bobGroup.add(cap);

  const bobCurtainCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.06, 0.06),
    new THREE.Vector3(-0.112, -0.02, 0.03),
    new THREE.Vector3(-0.095, -0.13, 0.025),
  ]);
  const bobCurtainCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.075, 0.06, 0.06),
    new THREE.Vector3(0.112, -0.02, 0.03),
    new THREE.Vector3(0.095, -0.13, 0.025),
  ]);
  const bobBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.12, 0.17, 24, 1, false, Math.PI * 0.6, Math.PI * 0.8),
    hairMat
  );
  bobBack.position.set(0, -0.055, -0.015);
  bobGroup.add(bobBack);
  bobGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bobCurtainCurveL, 16, 0.032, 10, false), hairMat));
  bobGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bobCurtainCurveR, 16, 0.032, 10, false), highlightMat));

  // 2. Long Waves
  const wavesGroup = new THREE.Group();
  const wCap = new THREE.Mesh(capGeom.clone(), hairMat);
  wCap.scale.set(1.03, 1.14, 1.09);
  wCap.position.set(0, 0.015, -0.006);
  wavesGroup.add(wCap);

  const waveOffsets = [-0.085, -0.045, 0, 0.045, 0.085];
  waveOffsets.forEach((ox, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, 0.05, -0.055),
      new THREE.Vector3(ox * 1.18, -0.08, -0.105),
      new THREE.Vector3(ox * 1.1 + Math.sin(idx) * 0.015, -0.22, -0.085),
      new THREE.Vector3(ox * 1.25, -0.36, -0.105),
    ]);
    const mat = idx === 1 || idx === 3 ? highlightMat : hairMat;
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.036, 10, false), mat);
    strand.castShadow = true;
    wavesGroup.add(strand);
  });
  // Side framing locks
  [-1, 1].forEach((side) => {
    const sideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.075, 0.06, 0.055),
      new THREE.Vector3(side * 0.11, -0.04, 0.05),
      new THREE.Vector3(side * 0.095, -0.2, 0.06),
    ]);
    wavesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 18, 0.025, 10, false), hairMat));
  });

  // 3. High Ponytail
  const ponyGroup = new THREE.Group();
  const pCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.114, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  pCap.scale.set(1.01, 1.15, 1.07);
  pCap.position.set(0, 0.012, -0.005);
  ponyGroup.add(pCap);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 10, 20), highlightMat);
  tie.position.set(0, 0.105, -0.085);
  tie.rotation.x = Math.PI / 3;
  ponyGroup.add(tie);
  [-0.018, 0, 0.018].forEach((ox, idx) => {
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox * 0.4, 0.105, -0.09),
      new THREE.Vector3(ox * 1.5, 0.12, -0.16),
      new THREE.Vector3(ox * 2.1, -0.02, -0.19),
      new THREE.Vector3(ox * 1.6, -0.24, -0.16),
    ]);
    ponyGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(pCurve, 20, 0.028, 10, false),
        idx === 1 ? highlightMat : hairMat
      )
    );
  });

  // 4. Twin Buns
  const bunsGroup = new THREE.Group();
  bunsGroup.add(pCap.clone());
  [-1, 1].forEach((side) => {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 16), hairMat);
    bun.position.set(side * 0.095, 0.115, -0.03);
    bun.castShadow = true;
    bunsGroup.add(bun);
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 10, 20), highlightMat);
    wrap.position.set(side * 0.088, 0.098, -0.026);
    wrap.rotation.set(Math.PI / 2.2, side * 0.4, 0);
    bunsGroup.add(wrap);
  });

  // 5. Editorial Pixie
  const pixieGroup = new THREE.Group();
  const pxCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  pxCap.scale.set(1.02, 1.15, 1.07);
  pxCap.position.set(0, 0.014, -0.005);
  pixieGroup.add(pxCap);
  const sweepCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.115, 0.04),
    new THREE.Vector3(0.03, 0.095, 0.095),
    new THREE.Vector3(0.085, 0.045, 0.07),
  ]);
  pixieGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sweepCurve, 14, 0.024, 10, false), highlightMat));

  return {
    'sleek-bob': bobGroup,
    'long-waves': wavesGroup,
    'high-ponytail': ponyGroup,
    'twin-buns': bunsGroup,
    'pixie-cut': pixieGroup,
  };
}

function buildOutfitLayers(
  bones: CharacterBones,
  mats: CharacterRigInstance['materials']
): Record<OutfitId, THREE.Group> {
  // Attach outfit pieces cleanly as a separate toggleable group anchored to root/bones?
  // Better: attach each outfit piece directly to its corresponding bone so it animates 1:1 with skeleton,
  // and track groups per OutfitId for visibility toggling!
  const makeOutfitBucket = (): Record<OutfitId, THREE.Group[]> => ({
    athleisure: [],
    cocktail: [],
    streetwear: [],
    ballet: [],
    runway: [],
  });
  const buckets = makeOutfitBucket();

  const register = (id: OutfitId, parent: THREE.Object3D, mesh: THREE.Object3D) => {
    const g = new THREE.Group();
    g.add(mesh);
    parent.add(g);
    buckets[id].push(g);
  };

  // --- 1. Studio Athleisure ---
  const cropTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.138, 0.122, 0.17, 28, 1, false),
    mats.outfitPrimary
  );
  cropTop.scale.set(1.14, 1, 0.88);
  cropTop.position.set(0, 0.12, 0.008);
  register('athleisure', bones.chest, cropTop);

  const braBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.124, 0.012, 10, 28),
    mats.outfitAccent
  );
  braBand.rotation.x = Math.PI / 2;
  braBand.scale.set(1.12, 0.86, 1);
  braBand.position.set(0, 0.038, 0.008);
  register('athleisure', bones.chest, braBand);

  const leggingBrief = new THREE.Mesh(
    new THREE.CylinderGeometry(0.144, 0.154, 0.17, 28),
    mats.outfitPrimary
  );
  leggingBrief.scale.set(1.13, 1, 0.89);
  leggingBrief.position.set(0, 0.01, -0.004);
  register('athleisure', bones.hips, leggingBrief);

  const waistband = new THREE.Mesh(
    new THREE.TorusGeometry(0.138, 0.011, 10, 28),
    mats.outfitAccent
  );
  waistband.rotation.x = Math.PI / 2;
  waistband.scale.set(1.12, 0.84, 1);
  waistband.position.set(0, 0.09, 0);
  register('athleisure', bones.hips, waistband);

  // Legging sleeves on thighs & shins
  [bones.leftThigh, bones.rightThigh].forEach((thigh) => {
    const legT = new THREE.Mesh(createLimbGeometry(0.074, 0.062, 0.048, 0.41), mats.outfitPrimary);
    register('athleisure', thigh, legT);
  });
  [bones.leftShin, bones.rightShin].forEach((shin) => {
    const legS = new THREE.Mesh(createLimbGeometry(0.047, 0.044, 0.032, 0.35), mats.outfitPrimary);
    register('athleisure', shin, legS);
  });

  // --- 2. Evening Cocktail ---
  const cocktailUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.142, 0.118, 0.24, 28),
    mats.outfitPrimary
  );
  cocktailUpper.scale.set(1.14, 1, 0.89);
  cocktailUpper.position.set(0, 0.08, 0.008);
  register('cocktail', bones.chest, cocktailUpper);

  const cocktailSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.185, 0.36, 30, 1, true),
    mats.outfitPrimary
  );
  cocktailSkirt.material = mats.outfitPrimary.clone();
  cocktailSkirt.material.side = THREE.DoubleSide;
  cocktailSkirt.scale.set(1.12, 1, 0.9);
  cocktailSkirt.position.set(0, -0.09, 0);
  register('cocktail', bones.hips, cocktailSkirt);

  const cocktailBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.122, 0.012, 12, 28),
    mats.outfitTrim
  );
  cocktailBelt.rotation.x = Math.PI / 2;
  cocktailBelt.scale.set(1.12, 0.86, 1);
  cocktailBelt.position.set(0, 0.10, 0);
  register('cocktail', bones.hips, cocktailBelt);

  // --- 3. Cyber Streetwear ---
  const jacketTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.135, 0.24, 24),
    mats.outfitPrimary
  );
  jacketTorso.scale.set(1.18, 1, 0.94);
  jacketTorso.position.set(0, 0.10, 0.005);
  register('streetwear', bones.chest, jacketTorso);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.022, 10, 24, Math.PI * 1.4),
    mats.outfitAccent
  );
  collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.8);
  collar.position.set(0, 0.23, 0);
  register('streetwear', bones.chest, collar);

  [bones.leftArm, bones.rightArm].forEach((arm) => {
    const sleeve = new THREE.Mesh(createLimbGeometry(0.052, 0.048, 0.044, 0.24), mats.outfitPrimary);
    register('streetwear', arm, sleeve);
  });

  const cargoShorts = new THREE.Mesh(
    new THREE.CylinderGeometry(0.148, 0.168, 0.22, 24),
    mats.outfitAccent
  );
  cargoShorts.scale.set(1.14, 1, 0.9);
  cargoShorts.position.set(0, -0.01, 0);
  register('streetwear', bones.hips, cargoShorts);

  // --- 4. Ballet Practice ---
  const leotard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.138, 0.115, 0.23, 28),
    mats.outfitPrimary
  );
  leotard.scale.set(1.13, 1, 0.88);
  leotard.position.set(0, 0.09, 0.008);
  register('ballet', bones.chest, leotard);

  const tutuWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.26, 0.22, 32, 1, true),
    mats.outfitAccent
  );
  tutuWrap.material = mats.outfitAccent.clone();
  tutuWrap.material.side = THREE.DoubleSide;
  tutuWrap.material.transparent = true;
  tutuWrap.material.opacity = 0.78;
  tutuWrap.position.set(0, -0.03, 0);
  register('ballet', bones.hips, tutuWrap);

  // --- 5. Runway Couture ---
  const drapedTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.146, 0.12, 0.26, 28),
    mats.outfitAccent
  );
  drapedTop.scale.set(1.16, 1, 0.9);
  drapedTop.position.set(0, 0.09, 0.008);
  register('runway', bones.chest, drapedTop);

  const tailoredWaist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.144, 0.162, 0.18, 28),
    mats.outfitPrimary
  );
  tailoredWaist.scale.set(1.14, 1, 0.9);
  tailoredWaist.position.set(0, 0.01, 0);
  register('runway', bones.hips, tailoredWaist);

  [bones.leftThigh, bones.rightThigh].forEach((thigh) => {
    const pantT = new THREE.Mesh(createLimbGeometry(0.082, 0.075, 0.068, 0.42), mats.outfitPrimary);
    register('runway', thigh, pantT);
  });
  [bones.leftShin, bones.rightShin].forEach((shin) => {
    const pantS = new THREE.Mesh(createLimbGeometry(0.067, 0.064, 0.058, 0.37), mats.outfitPrimary);
    register('runway', shin, pantS);
  });

  // Expose unified wrapper proxy per OutfitId
  const outfitProxy = {} as Record<OutfitId, THREE.Group>;
  (Object.keys(buckets) as OutfitId[]).forEach((id) => {
    // Store reference group whose visible setter propagates to attached bone meshes
    const proxy = new THREE.Group();
    proxy.userData.parts = buckets[id];
    outfitProxy[id] = proxy;
  });

  return outfitProxy;
}

export function createCharacterRig(maxAnisotropy: number): CharacterRigInstance {
  const root = new THREE.Group();
  root.name = 'CharacterRoot';

  const materials: CharacterRigInstance['materials'] = {
    skin: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DFB092'),
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      sheen: 0.25,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#FFD7C8'),
    }),
    hair: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#18181E'),
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
      sheen: 0.45,
      sheenColor: new THREE.Color('#FFFFFF'),
    }),
    hairHighlight: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#D9468F'),
      roughness: 0.32,
      metalness: 0.1,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    }),
    eye: new THREE.MeshStandardMaterial({
      map: createIrisTexture('#2D7A5E', maxAnisotropy),
      roughness: 0.14,
      metalness: 0.04,
    }),
    lip: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#BE3E6A'),
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
    blush: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E86F8A'),
      roughness: 0.85,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    eyeshadow: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8B3A62'),
      roughness: 0.55,
      metalness: 0.12,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    brow: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#221A18'),
      roughness: 0.72,
    }),
    outfitPrimary: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1D1D26'),
      roughness: 0.52,
      metalness: 0.08,
      sheen: 0.35,
      sheenColor: new THREE.Color('#F472B6'),
    }),
    outfitAccent: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#EC4899'),
      roughness: 0.32,
      metalness: 0.25,
      clearcoat: 0.22,
    }),
    outfitTrim: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E5E7EB'),
      roughness: 0.2,
      metalness: 0.88,
    }),
    shoe: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#14141A'),
      roughness: 0.28,
      metalness: 0.18,
    }),
  };

  // --- Skeleton Hierarchy ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.88, 0);
  hips.name = 'Hips';
  root.add(hips);

  const spine = new THREE.Group();
  spine.position.set(0, 0.06, 0);
  spine.name = 'Spine';
  hips.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.18, 0);
  chest.name = 'Chest';
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, 0.25, 0);
  neck.name = 'Neck';
  chest.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.085, 0);
  head.name = 'Head';
  neck.add(head);

  // Pelvis & Torso Meshes (with real Morph Targets!)
  const pelvisMesh = new THREE.Mesh(createSculptedPelvisGeometry(), materials.skin);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  const torsoMesh = new THREE.Mesh(createSculptedTorsoGeometry(), materials.skin);
  torsoMesh.position.set(0, -0.05, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  spine.add(torsoMesh);

  // Neck cylinder
  const neckMesh = new THREE.Mesh(
    createLimbGeometry(0.044, 0.042, 0.048, 0.11),
    materials.skin
  );
  neckMesh.position.set(0, 0.095, 0);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  // Head Mesh (with real Morph Targets!)
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(), materials.skin);
  headMesh.position.set(0, 0.095, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Facial Details
  const eyeGeom = new THREE.SphereGeometry(0.017, 20, 16);
  const leftEye = new THREE.Mesh(eyeGeom, materials.eye);
  leftEye.position.set(-0.036, 0.098, 0.092);
  leftEye.rotation.y = -Math.PI / 2;
  head.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeom, materials.eye);
  rightEye.position.set(0.036, 0.098, 0.092);
  rightEye.rotation.y = -Math.PI / 2;
  head.add(rightEye);

  // Eyelids (for blinking animation)
  const lidGeom = new THREE.SphereGeometry(0.0185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const leftEyelid = new THREE.Mesh(lidGeom, materials.skin);
  leftEyelid.position.copy(leftEye.position);
  leftEyelid.rotation.x = -0.35;
  head.add(leftEyelid);

  const rightEyelid = new THREE.Mesh(lidGeom, materials.skin);
  rightEyelid.position.copy(rightEye.position);
  rightEyelid.rotation.x = -0.35;
  head.add(rightEyelid);

  // Eyeshadow accents
  const shadowGeom = new THREE.SphereGeometry(0.0195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.36);
  const leftEyeshadow = new THREE.Mesh(shadowGeom, materials.eyeshadow);
  leftEyeshadow.position.set(-0.036, 0.103, 0.092);
  leftEyeshadow.rotation.x = -0.45;
  head.add(leftEyeshadow);

  const rightEyeshadow = new THREE.Mesh(shadowGeom, materials.eyeshadow);
  rightEyeshadow.position.set(0.036, 0.103, 0.092);
  rightEyeshadow.rotation.x = -0.45;
  head.add(rightEyeshadow);

  // Eyebrows
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.018, 0, 0),
    new THREE.Vector3(0, 0.005, 0.004),
    new THREE.Vector3(0.02, 0.001, -0.004),
  ]);
  const browGeom = new THREE.TubeGeometry(browCurve, 10, 0.0028, 6, false);
  const leftBrow = new THREE.Mesh(browGeom, materials.brow);
  leftBrow.position.set(-0.036, 0.125, 0.098);
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeom, materials.brow);
  rightBrow.scale.x = -1;
  rightBrow.position.set(0.036, 0.125, 0.098);
  head.add(rightBrow);

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.034, 12), materials.skin);
  nose.position.set(0, 0.075, 0.108);
  nose.rotation.x = Math.PI * 0.12;
  head.add(nose);

  // Contoured Lips
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.022, 6, 12), materials.lip);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.042, 0.104);
  head.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.018, 6, 12), materials.lip);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, 0.034, 0.102);
  head.add(lowerLip);

  // Cheek Blush
  const blushGeom = new THREE.CircleGeometry(0.022, 16);
  const leftBlush = new THREE.Mesh(blushGeom, materials.blush);
  leftBlush.position.set(-0.056, 0.068, 0.088);
  leftBlush.rotation.y = -0.55;
  head.add(leftBlush);

  const rightBlush = new THREE.Mesh(blushGeom, materials.blush);
  rightBlush.position.set(0.056, 0.068, 0.088);
  rightBlush.rotation.y = 0.55;
  head.add(rightBlush);

  // Hair styles attached to head
  const hairContainer = new THREE.Group();
  hairContainer.position.set(0, 0.095, 0);
  head.add(hairContainer);
  const hairGroups = buildHairStyles(materials.hair, materials.hairHighlight);
  (Object.keys(hairGroups) as HairStyleId[]).forEach((style) => {
    hairContainer.add(hairGroups[style]);
  });

  // --- Arms ---
  const buildArm = (side: -1 | 1, prefix: 'Left' | 'Right') => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.16, 0.215, 0);
    shoulder.name = `${prefix}Shoulder`;
    chest.add(shoulder);

    const arm = new THREE.Group();
    arm.name = `${prefix}Arm`;
    shoulder.add(arm);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), materials.skin);
    shoulderBall.castShadow = true;
    arm.add(shoulderBall);

    const upperArmMesh = new THREE.Mesh(
      createLimbGeometry(0.043, 0.038, 0.033, 0.26),
      materials.skin
    );
    upperArmMesh.castShadow = true;
    arm.add(upperArmMesh);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.26, 0);
    forearm.name = `${prefix}Forearm`;
    arm.add(forearm);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), materials.skin);
    forearm.add(elbowBall);

    const forearmMesh = new THREE.Mesh(
      createLimbGeometry(0.033, 0.029, 0.022, 0.24),
      materials.skin
    );
    forearmMesh.castShadow = true;
    forearm.add(forearmMesh);

    const hand = new THREE.Group();
    hand.position.set(0, -0.24, 0);
    hand.name = `${prefix}Hand`;
    forearm.add(hand);

    const handMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.055, 6, 12), materials.skin);
    handMesh.scale.set(0.65, 1, 1.15);
    handMesh.position.set(0, -0.04, 0);
    handMesh.castShadow = true;
    hand.add(handMesh);

    return { shoulder, arm, forearm, hand };
  };

  const leftArmChain = buildArm(-1, 'Left');
  const rightArmChain = buildArm(1, 'Right');

  // --- Legs ---
  const buildLeg = (side: -1 | 1, prefix: 'Left' | 'Right') => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.02, 0);
    hip.name = `${prefix}Hip`;
    hips.add(hip);

    const thigh = new THREE.Group();
    thigh.name = `${prefix}Thigh`;
    hip.add(thigh);

    const thighMesh = new THREE.Mesh(
      createLimbGeometry(0.072, 0.059, 0.046, 0.42),
      materials.skin
    );
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.42, 0);
    shin.name = `${prefix}Shin`;
    thigh.add(shin);

    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 14), materials.skin);
    shin.add(kneeBall);

    const shinMesh = new THREE.Mesh(
      createLimbGeometry(0.045, 0.043, 0.029, 0.38),
      materials.skin
    );
    shinMesh.castShadow = true;
    shinMesh.receiveShadow = true;
    shin.add(shinMesh);

    const foot = new THREE.Group();
    foot.position.set(0, -0.38, 0);
    foot.name = `${prefix}Foot`;
    shin.add(foot);

    // Sculpted Studio Shoe (grounded cleanly at y = -0.06 relative to ankle, total 0.88 - 0.02 - 0.42 - 0.38 - 0.06 = 0.00!)
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.11, 8, 14), materials.shoe);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.05, 1, 0.55);
    sole.position.set(0, -0.042, 0.038);
    sole.castShadow = true;
    foot.add(sole);

    const ankleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.038, 0.05, 16),
      materials.shoe
    );
    ankleCollar.position.set(0, -0.015, 0);
    foot.add(ankleCollar);

    return { hip, thigh, shin, foot };
  };

  const leftLegChain = buildLeg(-1, 'Left');
  const rightLegChain = buildLeg(1, 'Right');

  const bones: CharacterBones = {
    root,
    hips,
    spine,
    chest,
    neck,
    head,
    leftShoulder: leftArmChain.shoulder,
    leftArm: leftArmChain.arm,
    leftForearm: leftArmChain.forearm,
    leftHand: leftArmChain.hand,
    rightShoulder: rightArmChain.shoulder,
    rightArm: rightArmChain.arm,
    rightForearm: rightArmChain.forearm,
    rightHand: rightArmChain.hand,
    leftHip: leftLegChain.hip,
    leftThigh: leftLegChain.thigh,
    leftShin: leftLegChain.shin,
    leftFoot: leftLegChain.foot,
    rightHip: rightLegChain.hip,
    rightThigh: rightLegChain.thigh,
    rightShin: rightLegChain.shin,
    rightFoot: rightLegChain.foot,
  };

  const outfitGroups = buildOutfitLayers(bones, materials);

  const instance: CharacterRigInstance = {
    root,
    bones,
    torsoMesh,
    pelvisMesh,
    headMesh,
    leftEye,
    rightEye,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    upperLip,
    lowerLip,
    leftBlush,
    rightBlush,
    leftEyeshadow,
    rightEyeshadow,
    hairGroups,
    outfitGroups,
    materials,
    currentEyeColor: '#2D7A5E',
    maxAnisotropy,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      Object.values(materials).forEach((m) => {
        if ('map' in m && m.map) {
          m.map.dispose();
        }
        m.dispose();
      });
    },
  };

  return instance;
}

export function applyCharacterConfig(
  rig: CharacterRigInstance,
  config: CharacterConfig
): void {
  // 1. Apply Body Morph Targets (real BufferGeometry morphTargetInfluences)
  if (rig.torsoMesh.morphTargetInfluences) {
    rig.torsoMesh.morphTargetInfluences[0] = config.body.waistSculpt;
    rig.torsoMesh.morphTargetInfluences[1] = config.body.hipCurve;
    rig.torsoMesh.morphTargetInfluences[2] = config.body.bustVolume;
    rig.torsoMesh.morphTargetInfluences[3] = config.body.athleticTone;
  }
  if (rig.pelvisMesh.morphTargetInfluences) {
    rig.pelvisMesh.morphTargetInfluences[0] = config.body.hipCurve;
  }

  // Height & limb proportion
  rig.root.scale.setScalar(config.body.height);
  const legScale = config.body.limbLength;
  rig.bones.leftThigh.scale.set(
    0.92 + config.body.athleticTone * 0.16,
    legScale,
    0.92 + config.body.athleticTone * 0.16
  );
  rig.bones.rightThigh.scale.copy(rig.bones.leftThigh.scale);
  rig.bones.hips.position.y = 0.88 * (0.5 + 0.5 * legScale);

  // 2. Apply Face Morph Targets
  if (rig.headMesh.morphTargetInfluences) {
    rig.headMesh.morphTargetInfluences[0] = config.face.jawline;
    rig.headMesh.morphTargetInfluences[1] = config.face.cheekbone;
    rig.headMesh.morphTargetInfluences[2] = config.face.smile;
  }

  const eyeScale = 0.85 + config.face.eyeSize * 0.35;
  rig.leftEye.scale.setScalar(eyeScale);
  rig.rightEye.scale.setScalar(eyeScale);
  rig.leftEyelid.scale.setScalar(eyeScale);
  rig.rightEyelid.scale.setScalar(eyeScale);
  rig.leftEyeshadow.scale.setScalar(eyeScale);
  rig.rightEyeshadow.scale.setScalar(eyeScale);

  const browLift = (config.face.browArch - 0.5) * 0.012;
  rig.leftBrow.position.y = 0.125 + browLift;
  rig.rightBrow.position.y = 0.125 + browLift;
  rig.leftBrow.rotation.z = (config.face.browArch - 0.5) * 0.18;
  rig.rightBrow.rotation.z = -(config.face.browArch - 0.5) * 0.18;

  const lipScale = 0.78 + config.face.lipFullness * 0.5;
  rig.upperLip.scale.set(1 + config.face.smile * 0.14, lipScale, lipScale);
  rig.lowerLip.scale.set(1 + config.face.smile * 0.12, lipScale * 1.05, lipScale);

  // 3. Apply Skin, Eyes & Makeup Materials
  rig.materials.skin.color.set(config.skin.tone);
  rig.materials.skin.clearcoat = 0.05 + config.skin.skinGlow * 0.35;
  rig.materials.skin.roughness = 0.58 - config.skin.skinGlow * 0.2;

  if (rig.currentEyeColor !== config.skin.eyeColor) {
    rig.currentEyeColor = config.skin.eyeColor;
    rig.materials.eye.map?.dispose();
    rig.materials.eye.map = createIrisTexture(config.skin.eyeColor, rig.maxAnisotropy);
    rig.materials.eye.needsUpdate = true;
  }

  rig.materials.lip.color.set(config.skin.lipColor);
  rig.materials.eyeshadow.color.set(config.skin.eyeshadowColor);
  rig.materials.eyeshadow.opacity = config.skin.eyeshadowIntensity * 0.85;
  rig.materials.blush.opacity = config.skin.blushIntensity * 0.65;

  // 4. Apply Hair Style & Color
  rig.materials.hair.color.set(config.hair.color);
  rig.materials.hair.clearcoat = 0.15 + config.hair.gloss * 0.55;
  rig.materials.hair.roughness = 0.48 - config.hair.gloss * 0.24;
  rig.materials.hairHighlight.color.set(config.hair.highlightColor);
  rig.materials.brow.color.set(config.hair.color);

  (Object.keys(rig.hairGroups) as HairStyleId[]).forEach((style) => {
    rig.hairGroups[style].visible = style === config.hair.style;
  });

  // 5. Apply Outfit Style & Colors
  rig.materials.outfitPrimary.color.set(config.outfit.primaryColor);
  rig.materials.outfitPrimary.roughness = 0.68 - config.outfit.sheen * 0.38;
  rig.materials.outfitPrimary.clearcoat = config.outfit.sheen * 0.35;
  rig.materials.outfitAccent.color.set(config.outfit.accentColor);

  (Object.keys(rig.outfitGroups) as OutfitId[]).forEach((style) => {
    const isVisible = style === config.outfit.style;
    const parts = rig.outfitGroups[style].userData.parts as THREE.Group[] | undefined;
    parts?.forEach((g) => {
      g.visible = isVisible;
    });
  });
}

import * as THREE from 'three';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import * as fs from 'fs';
import * as path from 'path';

// Ensure public/models directory exists
const outDir = path.resolve(process.cwd(), 'public/models');
fs.mkdirSync(outDir, { recursive: true });

const charGroup = new THREE.Group();
charGroup.name = 'Realistic_Game_Female';

// Helper function to create Lathe geometries with smooth normals
function createLathe(points, segments = 32) {
  const geom = new THREE.LatheGeometry(points, segments);
  geom.computeVertexNormals();
  return geom;
}

// 1. Head & Face (y: 1.54 to 1.74)
const headGeom = new THREE.SphereGeometry(0.105, 36, 32);
const pos = headGeom.attributes.position;
for (let i = 0; i < pos.count; i++) {
  let x = pos.getX(i);
  let y = pos.getY(i);
  let z = pos.getZ(i);
  // Oval cranium
  y *= 1.16;
  z *= 1.05;
  if (y < 0) {
    // Chin and jaw taper
    const t = Math.min(1, Math.abs(y) / 0.12);
    x *= (1 - 0.26 * t);
    z = z > 0 ? z * (1 - 0.08 * t) + 0.012 * t * (1 - t) : z * (1 - 0.22 * t);
  }
  pos.setXYZ(i, x, y, z);
}
headGeom.computeVertexNormals();
const headMesh = new THREE.Mesh(headGeom);
headMesh.name = 'Head_Female_Skin';
headMesh.position.set(0, 1.62, 0);
charGroup.add(headMesh);

// Nose
const noseGeom = new THREE.ConeGeometry(0.012, 0.038, 16);
const nose = new THREE.Mesh(noseGeom);
nose.name = 'Nose_Female_Skin';
nose.rotation.x = Math.PI * 0.12;
nose.position.set(0, 1.605, 0.108);
charGroup.add(nose);

// Lips
const lipGeom = new THREE.CapsuleGeometry(0.0075, 0.024, 8, 16);
const upperLip = new THREE.Mesh(lipGeom);
upperLip.name = 'UpperLip_Female_Skin';
upperLip.rotation.z = Math.PI / 2;
upperLip.position.set(0, 1.572, 0.103);
charGroup.add(upperLip);

const lowerLip = new THREE.Mesh(lipGeom);
lowerLip.name = 'LowerLip_Female_Skin';
lowerLip.rotation.z = Math.PI / 2;
lowerLip.position.set(0, 1.562, 0.101);
charGroup.add(lowerLip);

// Eyes
[-0.036, 0.036].forEach((sideX, idx) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 16));
  eye.name = `Eye_${idx}_Female_Skin`;
  eye.position.set(sideX, 1.626, 0.092);
  charGroup.add(eye);
});

// 2. Hair Silhouette
const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 28, 0, Math.PI * 2, 0, Math.PI * 0.65));
hairCap.name = 'Hair_Base_Female_Hair';
hairCap.scale.set(1.02, 1.15, 1.08);
hairCap.position.set(0, 1.635, -0.005);
charGroup.add(hairCap);

// Flowing back hair
const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.138, 0.38, 32, 1, false, Math.PI * 0.6, Math.PI * 0.8));
hairBack.name = 'Hair_Back_Female_Hair';
hairBack.position.set(0, 1.48, -0.03);
charGroup.add(hairBack);

// Side hair strands
[-1, 1].forEach((side) => {
  const strandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.08, 1.67, 0.06),
    new THREE.Vector3(side * 0.12, 1.56, 0.05),
    new THREE.Vector3(side * 0.11, 1.40, 0.04),
    new THREE.Vector3(side * 0.13, 1.28, -0.01),
  ]);
  const strand = new THREE.Mesh(new THREE.TubeGeometry(strandCurve, 20, 0.032, 12, false));
  strand.name = `Hair_Strand_${side > 0 ? 'R' : 'L'}_Female_Hair`;
  charGroup.add(strand);
});

// 3. Neck (y: 1.47 to 1.55)
const neckPoints = [
  new THREE.Vector2(0.001, 1.47),
  new THREE.Vector2(0.052, 1.48),
  new THREE.Vector2(0.044, 1.52),
  new THREE.Vector2(0.046, 1.55),
  new THREE.Vector2(0.001, 1.55),
];
const neck = new THREE.Mesh(createLathe(neckPoints, 24));
neck.name = 'Neck_Female_Skin';
charGroup.add(neck);

// 4. Torso & Chest (y: 1.05 to 1.47)
const torsoPoints = [
  new THREE.Vector2(0.001, 1.05),
  new THREE.Vector2(0.145, 1.08),  // hips top
  new THREE.Vector2(0.122, 1.16),  // waist
  new THREE.Vector2(0.128, 1.25),  // lower ribcage
  new THREE.Vector2(0.148, 1.34),  // bust line
  new THREE.Vector2(0.155, 1.42),  // upper chest
  new THREE.Vector2(0.120, 1.46),  // shoulder slope
  new THREE.Vector2(0.052, 1.47),  // neck junction
  new THREE.Vector2(0.001, 1.47),
];
const torsoGeom = new THREE.LatheGeometry(torsoPoints, 36);
const tPos = torsoGeom.attributes.position;
for (let i = 0; i < tPos.count; i++) {
  const x = tPos.getX(i);
  const y = tPos.getY(i);
  const z = tPos.getZ(i);
  // Anatomical flattening & anterior bust projection
  const isBust = y > 1.28 && y < 1.40 && z > 0;
  const zScale = isBust ? 0.95 : 0.82;
  const bustFwd = isBust ? 0.038 * Math.sin((y - 1.28) / 0.12 * Math.PI) * Math.min(1, Math.abs(x) / 0.06) : 0;
  tPos.setXYZ(i, x * 1.10, y, z * zScale + bustFwd);
}
torsoGeom.computeVertexNormals();
const torsoMesh = new THREE.Mesh(torsoGeom);
torsoMesh.name = 'Torso_Female_Skin';
charGroup.add(torsoMesh);

// 5. Outfit - Fitted Top (y: 1.15 to 1.44)
const topGeom = new THREE.CylinderGeometry(0.152, 0.132, 0.28, 32);
topGeom.scale(1.13, 1, 0.88);
const topMesh = new THREE.Mesh(topGeom);
topMesh.name = 'Top_Female_Outfit';
topMesh.position.set(0, 1.30, 0.005);
charGroup.add(topMesh);

// 6. Pelvis / Hips (y: 0.88 to 1.08)
const pelvisPoints = [
  new THREE.Vector2(0.001, 0.88),
  new THREE.Vector2(0.105, 0.90),
  new THREE.Vector2(0.156, 0.98),  // hip crest
  new THREE.Vector2(0.152, 1.03),
  new THREE.Vector2(0.142, 1.08),
  new THREE.Vector2(0.001, 1.08),
];
const pelvisGeom = new THREE.LatheGeometry(pelvisPoints, 36);
const pPos = pelvisGeom.attributes.position;
for (let i = 0; i < pPos.count; i++) {
  const x = pPos.getX(i);
  const y = pPos.getY(i);
  const z = pPos.getZ(i);
  pPos.setXYZ(i, x * 1.12, y, z < 0 ? z * 0.96 : z * 0.82);
}
pelvisGeom.computeVertexNormals();
const pelvisMesh = new THREE.Mesh(pelvisGeom);
pelvisMesh.name = 'Pelvis_Female_Skin';
charGroup.add(pelvisMesh);

// Outfit - Shorts (y: 0.86 to 1.08)
const shortsGeom = new THREE.CylinderGeometry(0.148, 0.168, 0.22, 32);
shortsGeom.scale(1.14, 1, 0.90);
const shortsMesh = new THREE.Mesh(shortsGeom);
shortsMesh.name = 'Shorts_Female_Outfit';
shortsMesh.position.set(0, 0.97, 0);
charGroup.add(shortsMesh);

// 7. Arms in Neutral Standing Pose (relaxed at sides, slight outward flare ~12°)
[-1, 1].forEach((side) => {
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 16));
  shoulder.name = `Shoulder_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  shoulder.position.set(side * 0.178, 1.42, 0);
  charGroup.add(shoulder);

  // Upper arm
  const upperArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.178, 1.42, 0),
    new THREE.Vector3(side * 0.210, 1.28, 0.01),
    new THREE.Vector3(side * 0.222, 1.15, 0.01),
  ]);
  const upperArm = new THREE.Mesh(new THREE.TubeGeometry(upperArmCurve, 16, 0.038, 16, false));
  upperArm.name = `UpperArm_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  charGroup.add(upperArm);

  // Elbow
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 14));
  elbow.name = `Elbow_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  elbow.position.set(side * 0.222, 1.15, 0.01);
  charGroup.add(elbow);

  // Forearm
  const forearmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.222, 1.15, 0.01),
    new THREE.Vector3(side * 0.224, 1.02, 0.02),
    new THREE.Vector3(side * 0.218, 0.90, 0.03),
  ]);
  const forearm = new THREE.Mesh(new THREE.TubeGeometry(forearmCurve, 16, 0.029, 16, false));
  forearm.name = `Forearm_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  charGroup.add(forearm);

  // Hand
  const handGeom = new THREE.CapsuleGeometry(0.019, 0.065, 8, 16);
  handGeom.scale(0.68, 1, 1.12);
  const hand = new THREE.Mesh(handGeom);
  hand.name = `Hand_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  hand.position.set(side * 0.215, 0.85, 0.03);
  charGroup.add(hand);
});

// 8. Legs in Neutral Standing Pose (y: 0.0 to 0.90, flush to ground)
[-1, 1].forEach((side) => {
  const hipX = side * 0.092;

  // Thigh
  const thighCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hipX, 0.90, 0),
    new THREE.Vector3(hipX * 0.98, 0.72, 0.005),
    new THREE.Vector3(hipX * 0.95, 0.52, 0),
  ]);
  const thigh = new THREE.Mesh(new THREE.TubeGeometry(thighCurve, 20, 0.064, 20, false));
  thigh.name = `Thigh_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  charGroup.add(thigh);

  // Knee
  const knee = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 16));
  knee.name = `Knee_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  knee.position.set(hipX * 0.95, 0.52, 0.008);
  charGroup.add(knee);

  // Calf / Shin
  const calfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hipX * 0.95, 0.52, 0.008),
    new THREE.Vector3(hipX * 0.94, 0.32, -0.005),
    new THREE.Vector3(hipX * 0.92, 0.10, 0),
  ]);
  const calf = new THREE.Mesh(new THREE.TubeGeometry(calfCurve, 20, 0.044, 20, false));
  calf.name = `Calf_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  charGroup.add(calf);

  // Ankle & Foot / Shoe (y: 0.0 to 0.10, flush to ground y = 0)
  const soleGeom = new THREE.CapsuleGeometry(0.034, 0.12, 10, 18);
  soleGeom.scale(1.05, 0.55, 1);
  const foot = new THREE.Mesh(soleGeom);
  foot.name = `Foot_${side > 0 ? 'R' : 'L'}_Female_Skin`;
  foot.position.set(hipX * 0.92, 0.038, 0.038);
  charGroup.add(foot);

  // Shoe heel/sole base flush on floor at y = 0
  const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.16));
  shoeBase.name = `Shoe_${side > 0 ? 'R' : 'L'}_Female_Outfit`;
  shoeBase.position.set(hipX * 0.92, 0.012, 0.038);
  charGroup.add(shoeBase);
});

// Compute exact bounding box so we ensure the model stands perfectly grounded at y = 0
charGroup.updateMatrixWorld(true);
const bbox = new THREE.Box3().setFromObject(charGroup);
console.log('Original Bounding Box:', bbox.min, bbox.max);

// Shift if min.y is not exactly 0
if (Math.abs(bbox.min.y) > 0.0001) {
  const yShift = -bbox.min.y;
  charGroup.position.y += yShift;
  charGroup.updateMatrixWorld(true);
}

const finalBbox = new THREE.Box3().setFromObject(charGroup);
console.log('Grounded Bounding Box:', finalBbox.min, finalBbox.max);
console.log('Total Height (m):', (finalBbox.max.y - finalBbox.min.y).toFixed(3));

// Export OBJ
const exporter = new OBJExporter();
const objData = exporter.parse(charGroup);

// Prepend mtllib reference to OBJ
const finalObjContent = `# Wavefront OBJ generated for realistic_game_female
mtllib realistic_game_female.mtl
${objData}`;

const objPath = path.join(outDir, 'realistic_game_female.obj');
fs.writeFileSync(objPath, finalObjContent, 'utf8');
console.log(`Saved ${objPath} (${(finalObjContent.length / 1024).toFixed(1)} KB)`);

// Create realistic_game_female.mtl
const mtlContent = `# Material Template Library for realistic_game_female.obj
# Plain untextured PBR-ready materials with realistic specular and diffuse lighting

newmtl Female_Skin
Ka 0.25 0.22 0.20
Kd 0.88 0.76 0.70
Ks 0.18 0.18 0.18
Ns 32.0
d 1.0
illum 2

newmtl Female_Outfit
Ka 0.12 0.12 0.15
Kd 0.22 0.22 0.28
Ks 0.25 0.25 0.25
Ns 45.0
d 1.0
illum 2

newmtl Female_Hair
Ka 0.10 0.08 0.07
Kd 0.18 0.14 0.11
Ks 0.22 0.22 0.22
Ns 55.0
d 1.0
illum 2
`;

const mtlPath = path.join(outDir, 'realistic_game_female.mtl');
fs.writeFileSync(mtlPath, mtlContent, 'utf8');
console.log(`Saved ${mtlPath}`);

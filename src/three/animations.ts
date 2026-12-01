import * as THREE from 'three';
import { MotionId } from '../types/studio';
import { CharacterRigInstance } from './characterRig';

/**
 * Target pose angles for procedural animation blending.
 * NOTE FOR REAL GLTF ASSETS:
 * When replacing the procedural rig with a rigged .glb model (see src/three/gltfAdapter.ts),
 * replace this procedural update loop with `mixer.update(delta * speed)` and crossfade
 * between `THREE.AnimationAction` clips loaded from `gltf.animations`.
 */
interface PoseTargets {
  hipY: number;
  hipRotY: number;
  hipRotZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  chestRotX: number;
  chestRotY: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  lArmZ: number;
  lArmX: number;
  lForearmX: number;
  lForearmZ: number;
  rArmZ: number;
  rArmX: number;
  rForearmX: number;
  rForearmZ: number;
  lThighX: number;
  lThighZ: number;
  lShinX: number;
  rThighX: number;
  rThighZ: number;
  rShinX: number;
  rootRotY: number;
}

const _target: PoseTargets = {
  hipY: 0.88,
  hipRotY: 0,
  hipRotZ: 0,
  spineRotX: 0,
  spineRotY: 0,
  spineRotZ: 0,
  chestRotX: 0,
  chestRotY: 0,
  headRotX: 0,
  headRotY: 0,
  headRotZ: 0,
  lArmZ: 0.14,
  lArmX: 0,
  lForearmX: -0.15,
  lForearmZ: 0,
  rArmZ: -0.14,
  rArmX: 0,
  rForearmX: -0.15,
  rForearmZ: 0,
  lThighX: 0,
  lThighZ: -0.04,
  lShinX: 0.04,
  rThighX: 0,
  rThighZ: 0.04,
  rShinX: 0.04,
  rootRotY: 0,
};

export function updateCharacterAnimation(
  rig: CharacterRigInstance,
  motion: MotionId,
  phaseTime: number,
  delta: number,
  intensity: number,
  baseHipHeight: number
): void {
  const b = rig.bones;
  const amp = 0.45 + intensity * 0.85;
  const t = phaseTime;

  // Reset target defaults
  _target.hipY = baseHipHeight;
  _target.hipRotY = 0;
  _target.hipRotZ = 0;
  _target.spineRotX = 0;
  _target.spineRotY = 0;
  _target.spineRotZ = 0;
  _target.chestRotX = 0;
  _target.chestRotY = 0;
  _target.headRotX = 0;
  _target.headRotY = 0;
  _target.headRotZ = 0;
  _target.lArmZ = 0.14;
  _target.lArmX = 0.04;
  _target.lForearmX = -0.18;
  _target.lForearmZ = 0;
  _target.rArmZ = -0.14;
  _target.rArmX = 0.04;
  _target.rForearmX = -0.18;
  _target.rForearmZ = 0;
  _target.lThighX = 0;
  _target.lThighZ = -0.04;
  _target.lShinX = 0.04;
  _target.rThighX = 0;
  _target.rThighZ = 0.04;
  _target.rShinX = 0.04;
  _target.rootRotY = 0;

  if (motion === 'idle') {
    const breath = Math.sin(t * 1.8);
    const sway = Math.sin(t * 0.9);
    _target.hipY = baseHipHeight + breath * 0.006 * amp;
    _target.hipRotZ = sway * 0.03 * amp;
    _target.spineRotZ = -sway * 0.035 * amp;
    _target.chestRotX = breath * 0.025 * amp;
    _target.headRotY = Math.sin(t * 0.55) * 0.1 * amp;
    _target.headRotZ = Math.cos(t * 0.45) * 0.04 * amp;
    _target.lArmZ = 0.14 + breath * 0.025 * amp;
    _target.rArmZ = -0.14 - breath * 0.025 * amp;
    _target.lForearmX = -0.22 + Math.sin(t * 1.1) * 0.04 * amp;
    _target.rForearmX = -0.22 + Math.cos(t * 1.1) * 0.04 * amp;
  } else if (motion === 'runway-pose') {
    const shift = Math.sin(t * 0.85);
    _target.hipY = baseHipHeight - 0.015;
    _target.hipRotY = 0.24 + shift * 0.08 * amp;
    _target.hipRotZ = 0.09 * amp;
    _target.spineRotZ = -0.08 * amp;
    _target.chestRotY = -0.18 - shift * 0.06 * amp;
    _target.headRotY = -0.14 + Math.sin(t * 0.7) * 0.08 * amp;
    _target.headRotX = -0.05;
    // Left hand resting near hip, right arm relaxed poise
    _target.lArmZ = 0.42 * amp;
    _target.lArmX = -0.12;
    _target.lForearmX = -1.15 * amp;
    _target.lForearmZ = -0.35;
    _target.rArmZ = -0.16;
    _target.rArmX = 0.08;
    _target.rForearmX = -0.25;
    // Cross-step stance
    _target.lThighX = -0.08;
    _target.lThighZ = -0.02;
    _target.rThighX = 0.12 * amp;
    _target.rShinX = 0.16 * amp;
  } else if (motion === 'studio-sway') {
    const groove = Math.sin(t * 2.4);
    const bounce = Math.abs(Math.sin(t * 2.4));
    _target.hipY = baseHipHeight - bounce * 0.032 * amp;
    _target.hipRotY = groove * 0.18 * amp;
    _target.hipRotZ = groove * 0.08 * amp;
    _target.spineRotZ = -groove * 0.07 * amp;
    _target.chestRotY = -groove * 0.12 * amp;
    _target.headRotZ = groove * 0.08 * amp;
    _target.headRotY = Math.sin(t * 1.2) * 0.14 * amp;
    _target.lArmZ = 0.28 + Math.sin(t * 2.4) * 0.22 * amp;
    _target.lArmX = -0.25 + Math.cos(t * 2.4) * 0.2 * amp;
    _target.lForearmX = -0.85 + Math.sin(t * 2.4) * 0.25 * amp;
    _target.rArmZ = -0.28 + Math.sin(t * 2.4) * 0.22 * amp;
    _target.rArmX = -0.25 - Math.cos(t * 2.4) * 0.2 * amp;
    _target.rForearmX = -0.85 - Math.sin(t * 2.4) * 0.25 * amp;
    _target.lThighX = -bounce * 0.12 * amp;
    _target.lShinX = bounce * 0.24 * amp;
    _target.rThighX = -bounce * 0.12 * amp;
    _target.rShinX = bounce * 0.24 * amp;
  } else if (motion === 'dynamic-spin') {
    const spinCycle = (t * 1.3) % (Math.PI * 2);
    const lift = Math.sin(t * 2.6);
    _target.rootRotY = spinCycle;
    _target.hipY = baseHipHeight + Math.max(0, lift) * 0.025 * amp;
    _target.spineRotX = 0.04;
    _target.lArmZ = 0.85 * amp;
    _target.lArmX = -0.45;
    _target.lForearmX = -0.55;
    _target.rArmZ = -0.85 * amp;
    _target.rArmX = -0.45;
    _target.rForearmX = -0.55;
    _target.lThighX = -0.18 * Math.max(0, lift) * amp;
    _target.lShinX = 0.36 * Math.max(0, lift) * amp;
  } else if (motion === 'fitness-stretch') {
    const reach = (Math.sin(t * 1.6) + 1) * 0.5;
    _target.hipY = baseHipHeight - (1 - reach) * 0.06 * amp;
    _target.spineRotX = (1 - reach) * 0.12 * amp;
    _target.chestRotX = -reach * 0.1 * amp;
    _target.headRotX = -reach * 0.12 * amp;
    _target.lArmZ = 0.25 + reach * 1.95 * amp;
    _target.lArmX = -0.2 * reach;
    _target.lForearmX = -0.25;
    _target.rArmZ = -0.25 - reach * 1.95 * amp;
    _target.rArmX = -0.2 * reach;
    _target.rForearmX = -0.25;
    _target.lThighX = -(1 - reach) * 0.22 * amp;
    _target.lShinX = (1 - reach) * 0.42 * amp;
    _target.rThighX = -(1 - reach) * 0.22 * amp;
    _target.rShinX = (1 - reach) * 0.42 * amp;
  } else if (motion === 'pop-choreo') {
    const beat = Math.sin(t * 3.6);
    const halfBeat = Math.sin(t * 1.8);
    const step = Math.abs(Math.cos(t * 1.8));
    _target.hipY = baseHipHeight - step * 0.045 * amp;
    _target.hipRotY = halfBeat * 0.28 * amp;
    _target.hipRotZ = beat * 0.11 * amp;
    _target.spineRotZ = -beat * 0.08 * amp;
    _target.chestRotY = -halfBeat * 0.2 * amp;
    _target.headRotY = halfBeat * 0.18 * amp;
    _target.headRotZ = -beat * 0.07 * amp;
    _target.lArmZ = 0.55 + beat * 0.65 * amp;
    _target.lArmX = -0.45 + halfBeat * 0.35 * amp;
    _target.lForearmX = -1.05 + beat * 0.45 * amp;
    _target.rArmZ = -0.55 + beat * 0.65 * amp;
    _target.rArmX = -0.45 - halfBeat * 0.35 * amp;
    _target.rForearmX = -1.05 - beat * 0.45 * amp;
    _target.lThighX = Math.max(0, halfBeat) * -0.28 * amp;
    _target.lShinX = Math.max(0, halfBeat) * 0.52 * amp;
    _target.rThighX = Math.max(0, -halfBeat) * -0.28 * amp;
    _target.rShinX = Math.max(0, -halfBeat) * 0.52 * amp;
  }

  // Smooth exponential damping across all joints
  const lambda = 9.0;
  b.hips.position.y = THREE.MathUtils.damp(b.hips.position.y, _target.hipY, lambda, delta);
  b.hips.rotation.y = THREE.MathUtils.damp(b.hips.rotation.y, _target.hipRotY, lambda, delta);
  b.hips.rotation.z = THREE.MathUtils.damp(b.hips.rotation.z, _target.hipRotZ, lambda, delta);

  b.spine.rotation.x = THREE.MathUtils.damp(b.spine.rotation.x, _target.spineRotX, lambda, delta);
  b.spine.rotation.y = THREE.MathUtils.damp(b.spine.rotation.y, _target.spineRotY, lambda, delta);
  b.spine.rotation.z = THREE.MathUtils.damp(b.spine.rotation.z, _target.spineRotZ, lambda, delta);

  b.chest.rotation.x = THREE.MathUtils.damp(b.chest.rotation.x, _target.chestRotX, lambda, delta);
  b.chest.rotation.y = THREE.MathUtils.damp(b.chest.rotation.y, _target.chestRotY, lambda, delta);

  b.head.rotation.x = THREE.MathUtils.damp(b.head.rotation.x, _target.headRotX, lambda, delta);
  b.head.rotation.y = THREE.MathUtils.damp(b.head.rotation.y, _target.headRotY, lambda, delta);
  b.head.rotation.z = THREE.MathUtils.damp(b.head.rotation.z, _target.headRotZ, lambda, delta);

  b.leftArm.rotation.z = THREE.MathUtils.damp(b.leftArm.rotation.z, _target.lArmZ, lambda, delta);
  b.leftArm.rotation.x = THREE.MathUtils.damp(b.leftArm.rotation.x, _target.lArmX, lambda, delta);
  b.leftForearm.rotation.x = THREE.MathUtils.damp(
    b.leftForearm.rotation.x,
    _target.lForearmX,
    lambda,
    delta
  );
  b.leftForearm.rotation.z = THREE.MathUtils.damp(
    b.leftForearm.rotation.z,
    _target.lForearmZ,
    lambda,
    delta
  );

  b.rightArm.rotation.z = THREE.MathUtils.damp(b.rightArm.rotation.z, _target.rArmZ, lambda, delta);
  b.rightArm.rotation.x = THREE.MathUtils.damp(b.rightArm.rotation.x, _target.rArmX, lambda, delta);
  b.rightForearm.rotation.x = THREE.MathUtils.damp(
    b.rightForearm.rotation.x,
    _target.rForearmX,
    lambda,
    delta
  );
  b.rightForearm.rotation.z = THREE.MathUtils.damp(
    b.rightForearm.rotation.z,
    _target.rForearmZ,
    lambda,
    delta
  );

  b.leftThigh.rotation.x = THREE.MathUtils.damp(
    b.leftThigh.rotation.x,
    _target.lThighX,
    lambda,
    delta
  );
  b.leftThigh.rotation.z = THREE.MathUtils.damp(
    b.leftThigh.rotation.z,
    _target.lThighZ,
    lambda,
    delta
  );
  b.leftShin.rotation.x = THREE.MathUtils.damp(b.leftShin.rotation.x, _target.lShinX, lambda, delta);

  b.rightThigh.rotation.x = THREE.MathUtils.damp(
    b.rightThigh.rotation.x,
    _target.rThighX,
    lambda,
    delta
  );
  b.rightThigh.rotation.z = THREE.MathUtils.damp(
    b.rightThigh.rotation.z,
    _target.rThighZ,
    lambda,
    delta
  );
  b.rightShin.rotation.x = THREE.MathUtils.damp(
    b.rightShin.rotation.x,
    _target.rShinX,
    lambda,
    delta
  );

  if (motion === 'dynamic-spin') {
    b.root.rotation.y = _target.rootRotY;
  } else {
    b.root.rotation.y = THREE.MathUtils.damp(b.root.rotation.y, 0, lambda, delta);
  }

  // Natural periodic eye blink every ~4.2 seconds
  const blinkCycle = phaseTime % 4.2;
  const isBlinking = blinkCycle > 4.02;
  const lidAngle = isBlinking ? 0.55 : -0.38;
  rig.leftEyelid.rotation.x = THREE.MathUtils.damp(rig.leftEyelid.rotation.x, lidAngle, 26, delta);
  rig.rightEyelid.rotation.x = THREE.MathUtils.damp(rig.rightEyelid.rotation.x, lidAngle, 26, delta);
}

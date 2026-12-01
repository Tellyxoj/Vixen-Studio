import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EnvironmentId } from '../types/studio';
import { createContactShadowTexture, createStudioFloorTexture } from './proceduralTextures';

export interface StageEnvironmentInstance {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

let rectAreaInitialized = false;

export function buildStageEnvironment(
  scene: THREE.Scene,
  envId: EnvironmentId,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): StageEnvironmentInstance {
  const group = new THREE.Group();
  group.name = `Stage_${envId}`;

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared contact shadow plane right at y = 0.004 so feet feel grounded
  const shadowTex = track(createContactShadowTexture());
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  const contactShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 1.1)), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  group.add(contactShadow);

  // Environment-specific background, fog, floor, props, and 3-point lighting
  let bgHex = '#09090D';
  let floorVariant: 'obsidian' | 'loft' | 'terrace' | 'neon' = 'obsidian';
  let floorRoughness = 0.42;
  let floorMetalness = 0.15;

  if (envId === 'obsidian-studio') {
    bgHex = '#09090D';
    floorVariant = 'obsidian';
    floorRoughness = 0.36;
    floorMetalness = 0.25;
  } else if (envId === 'warm-loft') {
    bgHex = '#1B1513';
    floorVariant = 'loft';
    floorRoughness = 0.55;
    floorMetalness = 0.05;
  } else if (envId === 'twilight-terrace') {
    bgHex = '#101422';
    floorVariant = 'terrace';
    floorRoughness = 0.65;
    floorMetalness = 0.08;
  } else {
    bgHex = '#0A0712';
    floorVariant = 'neon';
    floorRoughness = 0.25;
    floorMetalness = 0.45;
  }

  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, envId === 'twilight-terrace' ? 0.055 : 0.042);

  // Ground floor disc / extended plane
  const floorTex = track(createStudioFloorTexture(floorVariant, maxAnisotropy));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: floorRoughness,
      metalness: floorMetalness,
    })
  );
  const floorRadius = envId === 'twilight-terrace' ? 28 : 16;
  const floor = new THREE.Mesh(track(new THREE.CircleGeometry(floorRadius, 64)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle low studio stage plinth on obsidian / neon
  if (envId === 'obsidian-studio' || envId === 'neon-stage') {
    const rimMat = track(
      new THREE.MeshStandardMaterial({
        color: envId === 'neon-stage' ? '#EC4899' : '#272736',
        emissive: envId === 'neon-stage' ? '#EC4899' : '#000000',
        emissiveIntensity: envId === 'neon-stage' ? 0.85 : 0,
        roughness: 0.25,
        metalness: 0.75,
      })
    );
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(1.45, 0.014, 12, 72)), rimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.016;
    group.add(ring);
  }

  // Architectural props per environment (never boxy floating void walls!)
  const animatedLights: THREE.PointLight[] = [];

  if (envId === 'warm-loft') {
    // Minimal architectural backdrop column + warm lamp sphere
    const pillarMat = track(
      new THREE.MeshStandardMaterial({ color: '#2B221E', roughness: 0.78, metalness: 0.05 })
    );
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.2, 2.8, 24)), pillarMat);
    pillar.position.set(-1.9, 1.4, -1.6);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const planter = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 24)),
      track(new THREE.MeshStandardMaterial({ color: '#4A3831', roughness: 0.65 }))
    );
    planter.position.set(1.8, 0.21, -1.35);
    planter.castShadow = true;
    group.add(planter);

    const orb = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.16, 20, 16)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#FFF1D6',
          emissive: '#FFBE76',
          emissiveIntensity: 1.2,
          roughness: 0.2,
        })
      )
    );
    orb.position.set(1.8, 0.58, -1.35);
    group.add(orb);
  } else if (envId === 'twilight-terrace') {
    // Natural outer horizon terrace balustrade posts + lantern beacons (open air, no walls)
    const postMat = track(
      new THREE.MeshStandardMaterial({ color: '#2A3042', roughness: 0.55, metalness: 0.35 })
    );
    const glowMat = track(
      new THREE.MeshStandardMaterial({
        color: '#FDE68A',
        emissive: '#F59E0B',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    const angles = [-2.3, -1.6, 1.6, 2.3];
    angles.forEach((a) => {
      const r = 3.2;
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 0.88, 14)), postMat);
      post.position.set(Math.sin(a) * r, 0.44, Math.cos(a) * r);
      post.castShadow = true;
      group.add(post);

      const lantern = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 14, 12)), glowMat);
      lantern.position.set(Math.sin(a) * r, 0.94, Math.cos(a) * r);
      group.add(lantern);
    });
  } else if (envId === 'neon-stage') {
    // Sculpted vertical light pylons around rear arc
    const pylonMat = track(
      new THREE.MeshStandardMaterial({ color: '#171222', roughness: 0.3, metalness: 0.8 })
    );
    const stripMat = track(
      new THREE.MeshStandardMaterial({
        color: '#F472B6',
        emissive: '#EC4899',
        emissiveIntensity: 2.0,
      })
    );
    [-2.2, -1.1, 1.1, 2.2].forEach((x, idx) => {
      const pylon = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 3.2, 0.12)), pylonMat);
      pylon.position.set(x, 1.6, -2.2 - Math.abs(x) * 0.2);
      group.add(pylon);

      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.6, 0.03)), stripMat);
      strip.position.set(x, 1.6, -2.13 - Math.abs(x) * 0.2);
      group.add(strip);

      if (idx === 1 || idx === 2) {
        const pLight = new THREE.PointLight(idx === 1 ? '#EC4899' : '#8B5CF6', 4.5, 9, 2);
        pLight.position.set(x, 1.8, -1.7);
        group.add(pLight);
        animatedLights.push(pLight);
      }
    });
  }

  // --- Balanced 3-Point Studio Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight(
    envId === 'warm-loft' ? '#FFE8CC' : '#C7D2FE',
    envId === 'warm-loft' ? '#2A1E1A' : '#12121A',
    envId === 'warm-loft' ? 0.65 : 0.55
  );
  group.add(hemiLight);

  // Warm Key Light (1 shadow caster)
  const keyColor = envId === 'twilight-terrace' ? '#D8E2FF' : '#FFF1E0';
  const keyLight = new THREE.DirectionalLight(keyColor, envId === 'neon-stage' ? 1.55 : 1.9);
  keyLight.position.set(2.8, 4.2, 3.4);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.6;
  keyLight.shadow.camera.bottom = -0.4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  group.add(keyLight);

  // Cool Fill Light
  const fillLight = new THREE.DirectionalLight('#93C5FD', 0.65);
  fillLight.position.set(-3.2, 2.1, 2.2);
  group.add(fillLight);

  // Magenta / Rose Rim Light for sculptural silhouette separation
  const rimLight = new THREE.DirectionalLight(
    envId === 'warm-loft' ? '#FBBF24' : '#F472B6',
    envId === 'neon-stage' ? 1.65 : 1.15
  );
  rimLight.position.set(-1.4, 2.6, -3.0);
  group.add(rimLight);

  // Studio Softboxes via RectAreaLight (skipped on software WebGL per skill guideline)
  if (!isSoftwareGl) {
    if (!rectAreaInitialized) {
      RectAreaLightUniformsLib.init();
      rectAreaInitialized = true;
    }
    const softbox = new THREE.RectAreaLight('#FFFFFF', 2.4, 2.0, 2.6);
    softbox.position.set(2.4, 1.8, 1.8);
    softbox.lookAt(0, 1.0, 0);
    group.add(softbox);
  }

  scene.add(group);

  return {
    group,
    update: (elapsed: number) => {
      animatedLights.forEach((l, i) => {
        l.intensity = 3.8 + Math.sin(elapsed * 2.5 + i * Math.PI) * 1.4;
      });
    },
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}

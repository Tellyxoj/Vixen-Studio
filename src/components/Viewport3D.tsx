import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CameraPresetId, CharacterConfig, EnvironmentId, MotionId } from '../types/studio';
import {
  afterDraw,
  CAMERA_PRESETS,
  createStudioRenderer,
  detectSoftwareWebGL,
  setupStudioEnvironment,
} from '../three/webglUtils';
import {
  loadRealisticObjCharacter,
  ObjCharacterInstance,
  subscribeObjSourceChange,
} from '../three/objModelLoader';
import {
  createRealisticCharacterInstance,
  RealisticCharacterInstance,
} from '../three/realisticModelLoader';
import { applyCharacterConfig, CharacterRigInstance, createCharacterRig } from '../three/characterRig';
import { updateCharacterAnimation } from '../three/animations';
import { buildStageEnvironment, StageEnvironmentInstance } from '../three/environments';

interface Viewport3DProps {
  character: CharacterConfig;
  motion?: MotionId;
  environment?: EnvironmentId;
  cameraPreset?: CameraPresetId;
  cameraPresetTrigger?: number;
  speed?: number;
  intensity?: number;
  autoRotate?: boolean;
  interactiveControls?: boolean;
  className?: string;
}

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

export function Viewport3D({
  character,
  motion = 'idle',
  environment = 'obsidian-studio',
  cameraPreset = 'full-body',
  cameraPresetTrigger = 0,
  speed = 1.0,
  intensity = 0.75,
  autoRotate = false,
  interactiveControls = true,
  className = '',
}: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [activeModelType, setActiveModelType] = useState<'obj' | 'glb' | 'procedural'>('obj');

  // Store reactive values in refs so WebGL scene never tears down on slider drags
  const characterRef = useRef(character);
  const motionRef = useRef(motion);
  const speedRef = useRef(speed);
  const intensityRef = useRef(intensity);
  const autoRotateRef = useRef(autoRotate);
  const interactiveRef = useRef(interactiveControls);

  const objRigRef = useRef<ObjCharacterInstance | null>(null);
  const realisticRigRef = useRef<RealisticCharacterInstance | null>(null);
  const proceduralRigRef = useRef<CharacterRigInstance | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const stageRef = useRef<StageEnvironmentInstance | null>(null);
  const isSoftwareRef = useRef(false);
  const maxAnisoRef = useRef(4);

  const cameraTransitionRef = useRef<{
    active: boolean;
    position: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    position: CAMERA_PRESETS[cameraPreset].position,
    target: CAMERA_PRESETS[cameraPreset].target,
  });

  // Sync character updates directly into active rig
  useEffect(() => {
    characterRef.current = character;
    if (objRigRef.current) {
      objRigRef.current.applyConfig(character);
    } else if (realisticRigRef.current) {
      realisticRigRef.current.applyConfig(character);
    } else if (proceduralRigRef.current) {
      applyCharacterConfig(proceduralRigRef.current, character);
    }
  }, [character]);

  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    interactiveRef.current = interactiveControls;
  }, [interactiveControls]);

  useEffect(() => {
    const coords = CAMERA_PRESETS[cameraPreset];
    cameraTransitionRef.current = {
      active: true,
      position: coords.position,
      target: coords.target,
    };
  }, [cameraPreset, cameraPresetTrigger]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (stageRef.current) {
      stageRef.current.dispose();
    }
    stageRef.current = buildStageEnvironment(
      scene,
      environment,
      isSoftwareRef.current,
      maxAnisoRef.current
    );
  }, [environment]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    isSoftwareRef.current = isSoftwareGl;

    const renderer = createStudioRenderer(container, isSoftwareGl);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAniso;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const envTexture = setupStudioEnvironment(renderer, scene);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    const initialCoords = CAMERA_PRESETS[cameraPreset];
    camera.position.set(...initialCoords.position);

    // OrbitControls allow inspecting the character from all 360-degree angles
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialCoords.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.45;
    controls.maxDistance = 6.5;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.enablePan = true;
    controls.enabled = interactiveRef.current;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.35;
    controls.update();

    const onControlStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    stageRef.current = buildStageEnvironment(scene, environment, isSoftwareGl, maxAniso);

    let disposed = false;

    const clearActiveModels = () => {
      if (objRigRef.current) {
        scene.remove(objRigRef.current.root);
        objRigRef.current.dispose();
        objRigRef.current = null;
      }
      if (realisticRigRef.current) {
        scene.remove(realisticRigRef.current.root);
        realisticRigRef.current.dispose();
        realisticRigRef.current = null;
      }
      if (proceduralRigRef.current) {
        scene.remove(proceduralRigRef.current.root);
        proceduralRigRef.current.dispose();
        proceduralRigRef.current = null;
      }
    };

    // Load OBJ model and MTL material using Three.js (Requirement 1, 2, 3, 4, 7)
    const loadCharacterModel = async () => {
      setModelReady(false);
      clearActiveModels();

      try {
        // Priority 1: Load realistic_game_female.obj + .mtl
        const objInstance = await loadRealisticObjCharacter(maxAniso);
        if (disposed) {
          objInstance.dispose();
          return;
        }
        objRigRef.current = objInstance;
        objInstance.applyConfig(characterRef.current);
        scene.add(objInstance.root);
        setActiveModelType('obj');
        setModelReady(true);
      } catch (objErr) {
        console.warn('Could not load OBJ model, trying secondary GLB/procedural fallback:', objErr);

        try {
          const glbInstance = await createRealisticCharacterInstance(maxAniso);
          if (disposed) {
            glbInstance?.dispose();
            return;
          }
          if (glbInstance) {
            realisticRigRef.current = glbInstance;
            glbInstance.applyConfig(characterRef.current);
            scene.add(glbInstance.root);
            setActiveModelType('glb');
            setModelReady(true);
          } else {
            throw new Error('GLB unavailable');
          }
        } catch {
          const procedural = createCharacterRig(maxAniso);
          proceduralRigRef.current = procedural;
          applyCharacterConfig(procedural, characterRef.current);
          scene.add(procedural.root);
          setActiveModelType('procedural');
          setModelReady(true);
        }
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    };

    loadCharacterModel();

    // Re-load when user uploads a custom OBJ/MTL
    const unsubObj = subscribeObjSourceChange(() => {
      loadCharacterModel();
    });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const timers: number[] = [];
    const clock = new THREE.Clock();
    let phaseTime = 0;

    const registerTimer = (id: number) => {
      timers.push(id);
    };

    const tick = () => {
      if (disposed) return;
      const rawDelta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      phaseTime += rawDelta * speedRef.current;

      if (objRigRef.current) {
        objRigRef.current.updateAnimation(
          motionRef.current,
          phaseTime,
          rawDelta,
          speedRef.current,
          intensityRef.current
        );
      } else if (realisticRigRef.current) {
        realisticRigRef.current.updateAnimation(
          motionRef.current,
          phaseTime,
          rawDelta,
          speedRef.current,
          intensityRef.current
        );
      } else if (proceduralRigRef.current) {
        const baseHipHeight = 0.88 * (0.5 + 0.5 * characterRef.current.body.limbLength);
        updateCharacterAnimation(
          proceduralRigRef.current,
          motionRef.current,
          phaseTime,
          rawDelta,
          intensityRef.current,
          baseHipHeight
        );
      }

      stageRef.current?.update(elapsed);

      if (cameraTransitionRef.current.active) {
        _goalPos.set(...cameraTransitionRef.current.position);
        _goalTarget.set(...cameraTransitionRef.current.target);

        const dampRate = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _goalPos.x, dampRate, rawDelta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _goalPos.y, dampRate, rawDelta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _goalPos.z, dampRate, rawDelta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, dampRate, rawDelta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, dampRate, rawDelta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, dampRate, rawDelta);

        if (
          camera.position.distanceTo(_goalPos) < 0.012 &&
          controls.target.distanceTo(_goalTarget) < 0.012
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.enabled = interactiveRef.current;
      controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
      controls.update();

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(renderer, tick, registerTimer);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(renderer, tick, registerTimer);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      unsubObj();
      cancelAnimationFrame(rafId);
      timers.forEach((id) => clearTimeout(id));
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      stageRef.current?.dispose();
      clearActiveModels();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#09090D] ${className}`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Badge showing loaded model format */}
      <div className="pointer-events-none absolute left-4 bottom-4 z-10 flex items-center gap-2 text-[11px] text-zinc-400">
        <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-[10px] text-zinc-300 border border-white/10">
          {activeModelType === 'obj'
            ? 'OBJ + MTL · realistic_game_female'
            : activeModelType === 'glb'
            ? 'GLB · realistic_female'
            : 'Procedural Rig'}
        </span>
        <span className="hidden sm:inline text-zinc-500">Drag to rotate 360° · Scroll to zoom</span>
      </div>

      {!modelReady && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#09090D]/60 p-6">
          <div className="w-56 rounded-xl border border-white/12 bg-[#12121A] p-4 text-center shadow-xl">
            <p className="text-xs font-medium text-zinc-200">Loading 3D Female Character</p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#232332]">
              <div className="h-full rounded-full bg-[#EC4899] w-3/4" />
            </div>
            <p className="mt-2 font-mono text-[11px] text-zinc-400">
              realistic_game_female.obj + .mtl
            </p>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090D]/95 p-6 text-center">
          <p className="text-base font-semibold text-white">3D Viewport Paused</p>
          <p className="mt-1 text-sm text-zinc-400">
            WebGL context was interrupted. Refresh or resize to restore rendering.
          </p>
        </div>
      )}
    </div>
  );
}

import { Camera, ChevronDown, ChevronUp, Gauge, Lock, Pause, Play, Sparkles, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CameraPresetId,
  CharacterConfig,
  ENVIRONMENT_CATALOG,
  EnvironmentId,
  MOTION_CATALOG,
  MotionId,
  StudioProgress,
} from '../types/studio';
import { getLevelFromXp, getXpBoundsForLevel, isItemUnlocked } from '../utils/storage';
import { Viewport3D } from './Viewport3D';

interface ScenePlayerProps {
  characters: CharacterConfig[];
  activeCharacter: CharacterConfig;
  progress: StudioProgress;
  onSelectCharacter: (id: string) => void;
  onAddXp: (amount: number) => void;
  onOpenUpgrade: () => void;
  onGoToCreator: () => void;
}

type DockTab = 'motions' | 'camera' | 'stage' | 'tempo';

const CAMERA_PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'full-body', label: 'Full Body' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'three-quarter', label: '3/4 Angle' },
  { id: 'side-profile', label: 'Side Profile' },
  { id: 'back-view', label: 'Back View' },
  { id: 'low-angle', label: 'Low Angle' },
  { id: 'inspection-360', label: '360° Inspect' },
];

export function ScenePlayer({
  characters,
  activeCharacter,
  progress,
  onSelectCharacter,
  onAddXp,
  onOpenUpgrade,
  onGoToCreator,
}: ScenePlayerProps) {
  const [motion, setMotion] = useState<MotionId>('studio-sway');
  const [environment, setEnvironment] = useState<EnvironmentId>('obsidian-studio');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('three-quarter');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [intensity, setIntensity] = useState(0.75);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('motions');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const level = getLevelFromXp(progress.xp);
  const bounds = getXpBoundsForLevel(level);
  const xpPct =
    bounds.nextTarget > bounds.currentFloor
      ? Math.min(
          100,
          Math.round(
            ((progress.xp - bounds.currentFloor) / (bounds.nextTarget - bounds.currentFloor)) * 100
          )
        )
      : 100;

  // Keyboard shortcut 'H' to toggle Cinema / Zen HUD visibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Earn Studio XP periodically while playing stage motions
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      onAddXp(12);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [isPlaying, onAddXp]);

  const handleSelectCamera = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  return (
    <div className="relative h-[calc(100vh-65px)] w-full overflow-hidden bg-[#09090D]">
      {/* Full-Viewport Unobstructed 3D Stage */}
      <Viewport3D
        character={activeCharacter}
        motion={motion}
        environment={environment}
        cameraPreset={cameraPreset}
        cameraPresetTrigger={cameraTrigger}
        speed={isPlaying ? speed : 0}
        intensity={intensity}
        autoRotate={autoRotate}
      />

      {/* Minimal Top-Left Character & Level HUD (No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute left-4 top-4 right-4 z-10 flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/12 bg-[#12121A]/95 px-3.5 py-2.5">
          <div>
            <select
              aria-label="Active character on stage"
              value={activeCharacter.id}
              onChange={(e) => onSelectCharacter(e.target.value)}
              className="bg-transparent text-sm font-semibold text-white outline-none"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#12121A] text-white">
                  {c.name}
                </option>
              ))}
            </select>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
              <span>Level {level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#F472B6]">{progress.xp} XP</span>
            </div>
          </div>

          <div className="hidden w-24 sm:block">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#232332]">
              <div
                className="h-full rounded-full bg-[#EC4899] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToCreator}
            className="rounded-md border border-white/12 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            Edit Look
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (Cinema / Zen Drawer) */}
      <div
        className={`absolute bottom-4 left-1/2 z-20 w-[min(920px,94vw)] -translate-x-1/2 transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#12121A]/95 px-4 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-[#F472B6]" />
                Show Controls (H)
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-[#F472B6]" />
                Hide Controls (H)
              </>
            )}
          </button>
        </div>

        {/* Dock Body */}
        <div className="rounded-xl border border-white/12 bg-[#12121A]/95 p-3.5 shadow-2xl">
          {/* Dock Header Bar: Tabs + Play/Pause */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-2.5">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setDockTab('motions')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  dockTab === 'motions'
                    ? 'bg-[#EC4899] text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Motions
              </button>
              <button
                type="button"
                onClick={() => setDockTab('camera')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  dockTab === 'camera'
                    ? 'bg-[#EC4899] text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                Camera
              </button>
              <button
                type="button"
                onClick={() => setDockTab('stage')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  dockTab === 'stage'
                    ? 'bg-[#EC4899] text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Stage
              </button>
              <button
                type="button"
                onClick={() => setDockTab('tempo')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  dockTab === 'tempo'
                    ? 'bg-[#EC4899] text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                Speed &amp; Intensity
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-white/12 bg-[#09090D] px-3 text-xs font-medium text-white hover:bg-white/5 whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#F472B6]" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#F472B6]" />
                    Play
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dock Tab Panels */}
          <div className="pt-3">
            {dockTab === 'motions' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {MOTION_CATALOG.map((item) => {
                  const unlocked = isItemUnlocked(item.unlockLevel, item.isPro, progress);
                  const active = motion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          onOpenUpgrade();
                          return;
                        }
                        setMotion(item.id);
                      }}
                      className={`flex min-h-[54px] flex-col justify-between rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#EC4899] bg-[#EC4899]/15'
                          : 'border-white/10 bg-[#09090D] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-white">
                          {item.label}
                        </span>
                        {!unlocked && <Lock className="h-3 w-3 shrink-0 text-[#F472B6]" />}
                      </div>
                      <span className="mt-1 truncate text-[11px] text-zinc-400">
                        {unlocked ? item.subtitle : item.isPro ? 'Studio Pro' : `Level ${item.unlockLevel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'camera' && (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectCamera(preset.id)}
                      className={`min-h-[38px] rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        cameraPreset === preset.id
                          ? 'border-[#EC4899] bg-[#EC4899]/15 text-white'
                          : 'border-white/10 bg-[#09090D] text-zinc-300 hover:border-white/20'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`min-h-[38px] rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    autoRotate
                      ? 'border-[#EC4899] bg-[#EC4899] text-white'
                      : 'border-white/12 bg-[#09090D] text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  {autoRotate ? 'Auto-Orbit: On' : 'Auto-Orbit: Off'}
                </button>
              </div>
            )}

            {dockTab === 'stage' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ENVIRONMENT_CATALOG.map((env) => {
                  const unlocked = isItemUnlocked(env.unlockLevel, env.isPro, progress);
                  const active = environment === env.id;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          onOpenUpgrade();
                          return;
                        }
                        setEnvironment(env.id);
                      }}
                      className={`flex min-h-[54px] flex-col justify-between rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#EC4899] bg-[#EC4899]/15'
                          : 'border-white/10 bg-[#09090D] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-white">
                          {env.label}
                        </span>
                        {!unlocked && <Lock className="h-3 w-3 shrink-0 text-[#F472B6]" />}
                      </div>
                      <span className="mt-1 truncate text-[11px] text-zinc-400">
                        {unlocked ? env.subtitle : env.isPro ? 'Studio Pro' : `Level ${env.unlockLevel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'tempo' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="speed-slider" className="font-medium text-zinc-300">
                      Playback Speed
                    </label>
                    <span className="font-mono text-[#F472B6] tabular-nums">
                      {speed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="speed-slider"
                    type="range"
                    min={0.25}
                    max={2.25}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(parseFloat(e.target.value))}
                    className="studio-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="intensity-slider" className="font-medium text-zinc-300">
                      Motion Amplitude
                    </label>
                    <span className="font-mono text-[#F472B6] tabular-nums">
                      {Math.round(intensity * 100)}%
                    </span>
                  </div>
                  <input
                    id="intensity-slider"
                    type="range"
                    min={0.1}
                    max={1.2}
                    step={0.05}
                    value={intensity}
                    onChange={(e) => setIntensity(parseFloat(e.target.value))}
                    className="studio-slider"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

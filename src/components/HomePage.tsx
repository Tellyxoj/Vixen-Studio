import { ArrowRight, Code2, Layers, Sliders, Sparkles } from 'lucide-react';
import { CharacterConfig, PageRoute, StudioProgress } from '../types/studio';
import { getLevelFromXp, getXpBoundsForLevel } from '../utils/storage';
import { Viewport3D } from './Viewport3D';

interface HomePageProps {
  activeCharacter: CharacterConfig;
  progress: StudioProgress;
  onNavigate: (route: PageRoute) => void;
  onOpenAssetGuide: () => void;
  onOpenUpgrade: () => void;
  onOpenDisclaimer: () => void;
}

export function HomePage({
  activeCharacter,
  progress,
  onNavigate,
  onOpenAssetGuide,
  onOpenUpgrade,
  onOpenDisclaimer,
}: HomePageProps) {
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

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
      {/* Hero Split */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6 lg:py-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#F472B6]">
            <span>Browser WebGL</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>Real-Time Morph Targets</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>Zero Downloads</span>
          </div>

          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            Sculpt, style, and direct your 3D character in real time.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400">
            Customize facial geometry, body proportions, hair silhouettes, makeup, and outfits on
            an interactive Three.js rig. Step onto curated 3D stages with orbit camera presets,
            dynamic choreography, and instant browser saves.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('creator')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#EC4899] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#DB2777] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F472B6]"
            >
              Create Character
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scene')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/14 bg-[#12121A] px-6 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:bg-[#1A1A26] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F472B6]"
            >
              Open Scene Stage
            </button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/8 pt-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">7</p>
              <p className="mt-1 text-xs text-zinc-400">Morph Target Axes</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">6</p>
              <p className="mt-1 text-xs text-zinc-400">Interactive Motions</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">4</p>
              <p className="mt-1 text-xs text-zinc-400">Curated 3D Stages</p>
            </div>
          </div>
        </div>

        {/* Live Hero 3D Preview */}
        <div className="relative min-h-[420px] overflow-hidden rounded-2xl border border-white/10 bg-[#12121A] lg:col-span-6 lg:min-h-[540px]">
          <Viewport3D
            character={activeCharacter}
            motion="runway-pose"
            environment="obsidian-studio"
            cameraPreset="three-quarter"
            autoRotate={true}
            speed={0.9}
            intensity={0.7}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#09090D]/90 via-[#09090D]/40 to-transparent p-5">
            <div>
              <p className="text-xs text-zinc-400">Active Profile</p>
              <p className="text-sm font-semibold text-white">{activeCharacter.name}</p>
            </div>
            <span className="font-mono text-xs text-zinc-400">Drag to orbit · Scroll to zoom</span>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="mt-20 border-t border-white/8 pt-14">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Modular 3D Customization &amp; Stage Workflow
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Designed for responsive desktop and touch control with clean separation between character
            authoring and stage playback.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#12121A] p-6">
            <Sliders className="h-5 w-5 text-[#EC4899]" />
            <h3 className="mt-4 text-base font-semibold text-white">Morph-Target Sculpting</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Adjust jawline contour, cheekbones, smile expression, waist taper, hip curve, and
              limb proportions with real Three.js vertex blend shapes.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#12121A] p-6">
            <Sparkles className="h-5 w-5 text-[#EC4899]" />
            <h3 className="mt-4 text-base font-semibold text-white">Interactive Motion Stage</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Switch smoothly between poses and rhythmic dance motions, dial playback speed and
              amplitude, and glide across preset OrbitControls angles.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#12121A] p-6">
            <Layers className="h-5 w-5 text-[#EC4899]" />
            <h3 className="mt-4 text-base font-semibold text-white">Skill &amp; Tier Unlocks</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Build Studio XP during stage sessions to unlock extra hairstyles, outfits, and
              choreography, or preview Studio Pro unlocks at any time.
            </p>
          </div>
        </div>
      </section>

      {/* Progression & Asset Pipeline Strip */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#12121A] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-white">Studio Progression</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Level {level} · <span className="font-mono tabular-nums">{progress.xp} XP</span>{' '}
                earned in Scene Stage
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="rounded-lg border border-white/12 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              View Tiers
            </button>
          </div>
          <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#232332]">
            <div
              className="h-full rounded-full bg-[#EC4899] transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-zinc-400">
            {level < 4
              ? `Next milestone at ${bounds.nextTarget} XP unlocks additional stage styles and poses.`
              : 'All level-based unlocks reached.'}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#12121A] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-white">realistic_game_female.obj + .mtl</h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Loaded via Three.js <code className="font-mono text-xs text-[#F472B6]">OBJLoader</code> and{' '}
                <code className="font-mono text-xs text-[#F472B6]">MTLLoader</code> in a neutral standing pose
                grounded at <code className="font-mono text-xs text-white">y = 0</code> with plain untextured
                PBR materials and 360° inspection controls.
              </p>
            </div>
            <Code2 className="h-5 w-5 shrink-0 text-[#EC4899]" />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
            <button
              type="button"
              onClick={onOpenAssetGuide}
              className="text-xs font-semibold text-[#F472B6] hover:text-white"
            >
              Model Pipeline &amp; Customization
            </button>
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="text-xs text-zinc-400 hover:text-zinc-200"
            >
              Studio Notice
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

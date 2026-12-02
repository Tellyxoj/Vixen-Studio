import { Check, Info, Lock, RotateCcw, ShieldCheck, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import {
  resetToDefaultObjModel,
  setCustomObjMtlFiles,
  setCustomObjUrl,
} from '../three/objModelLoader';
import { loadCustomGlbFile, resetToDefaultModelSource } from '../three/realisticModelLoader';
import { StudioProgress } from '../types/studio';
import { getLevelFromXp } from '../utils/storage';

interface DisclaimerModalProps {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function DisclaimerModal({ open, onAccept, onDecline }: DisclaimerModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#12121A] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EC4899]/15 text-[#F472B6]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 id="disclaimer-title" className="text-lg font-semibold text-white">
              Studio Notice & Local Storage
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">
              Aura 3D Studio is a browser-based 3D character customization and interactive stage
              sandbox.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5 border-t border-white/8 pt-4 text-sm text-zinc-300">
          <p>
            All 3D rendering runs locally in WebGL inside your browser with zero external server
            uploads.
          </p>
          <p>
            Your saved characters, morph presets, and Studio XP progression are stored in your
            device&apos;s <span className="font-mono text-xs text-[#F472B6]">localStorage</span>.
          </p>
          <p className="text-xs text-zinc-400">
            By continuing, you confirm you understand this is a creative 3D character studio using
            procedural placeholder meshes ready for your own glTF assets.
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-[42px] rounded-lg border border-white/12 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5"
          >
            Back to Home
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[42px] rounded-lg bg-[#EC4899] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#DB2777]"
          >
            Enter Studio
          </button>
        </div>
      </div>
    </div>
  );
}

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  progress: StudioProgress;
  onToggleProPreview: () => void;
}

export function UpgradeModal({
  open,
  onClose,
  progress,
  onToggleProPreview,
}: UpgradeModalProps) {
  if (!open) return null;
  const level = getLevelFromXp(progress.xp);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/12 bg-[#12121A] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#F472B6]">
              Level {level} · <span className="font-mono tabular-nums">{progress.xp} XP</span>
            </p>
            <h2 id="pro-modal-title" className="mt-1 text-xl font-semibold text-white">
              Aura Studio Tiers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-sm text-zinc-400">
          Core customization, morph sliders, and standard stage motions are free. Earn XP in the
          Scene Studio to unlock progression items, or enable Studio Pro Preview to test all
          locked items immediately.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-[#09090D] p-4">
            <h3 className="text-sm font-semibold text-white">Free Tier</h3>
            <p className="mt-0.5 text-xs text-zinc-400">Included by default</p>
            <ul className="mt-3 space-y-2 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#EC4899]" />
                Full face &amp; body morph targets
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#EC4899]" />
                3 hairstyles &amp; 2 outfits
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#EC4899]" />
                XP unlocks up to Level 3
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-[#EC4899]/40 bg-[#17111C] p-4">
            <h3 className="text-sm font-semibold text-white">Studio Pro</h3>
            <p className="mt-0.5 text-xs text-[#F472B6]">Instant full catalog access</p>
            <ul className="mt-3 space-y-2 text-xs text-zinc-200">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
                Editorial Pixie &amp; Runway Couture
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
                Pop Choreography motion clip
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
                Magenta Stage concert lighting
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/8 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Lock className="h-3.5 w-3.5" />
            Local demo toggle — no billing integration required
          </span>
          <button
            type="button"
            onClick={onToggleProPreview}
            className={`min-h-[42px] rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${
              progress.proPreviewEnabled
                ? 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                : 'bg-[#EC4899] text-white hover:bg-[#DB2777]'
            }`}
          >
            {progress.proPreviewEnabled ? 'Disable Pro Preview' : 'Enable Pro Preview'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface AssetGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function AssetGuideModal({ open, onClose }: AssetGuideModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    let objFile: File | undefined;
    let mtlFile: File | undefined;
    let glbFile: File | undefined;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.obj')) {
        objFile = file;
      } else if (lower.endsWith('.mtl')) {
        mtlFile = file;
      } else if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
        glbFile = file;
      }
    }

    if (objFile) {
      setCustomObjMtlFiles(objFile, mtlFile);
      setFeedbackMsg(`Loaded ${objFile.name}${mtlFile ? ` with ${mtlFile.name}` : ''}`);
      setTimeout(() => onClose(), 800);
    } else if (glbFile) {
      loadCustomGlbFile(glbFile);
      setFeedbackMsg(`Loaded ${glbFile.name}`);
      setTimeout(() => onClose(), 800);
    } else {
      setFeedbackMsg('Please select a valid .obj or .glb file.');
    }
  };

  const handleApplyUrl = () => {
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    setCustomObjUrl(trimmed);
    setFeedbackMsg('Custom model URL applied');
    setTimeout(() => onClose(), 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-white/12 bg-[#12121A] p-6 shadow-2xl studio-scroll">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#F472B6]">3D Character Model Pipeline</p>
            <h2 id="asset-guide-title" className="mt-1 text-xl font-semibold text-white">
              realistic_game_female.obj + .mtl Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-zinc-300">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3.5">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
              <Check className="h-4 w-4 shrink-0" />
              Active Character Model Loaded
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-300">
              public/models/realistic_game_female.obj (2.6 MB) &amp; realistic_game_female.mtl
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Loaded via Three.js <code className="text-zinc-200">OBJLoader</code> and{' '}
              <code className="text-zinc-200">MTLLoader</code> with 35 sub-mesh components, vertex
              normals, and shadow casting/receiving.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">1. Neutral Standing Pose &amp; Grounding</h3>
            <p className="mt-1 text-zinc-400">
              The female character is oriented in a neutral standing posture with bounding-box
              auto-alignment: the model is centered on X and Z, and aligned flush to the floor at{' '}
              <code className="font-mono text-xs text-[#F472B6]">y = 0</code> with contact shadow
              grounding beneath the feet so it never floats or clips through the ground plane.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">2. Plain, Untextured PBR Material with Realistic Lighting</h3>
            <p className="mt-1 text-zinc-400">
              The character renders with physical Three.js{' '}
              <code className="font-mono text-xs text-[#F472B6]">MeshPhysicalMaterial</code> shaders:
              neutral tone albedo, soft specular sheen (0.25), micro-clearcoat (0.12), and calibrated
              roughness (0.58). Lighting is driven by a 3-point studio rig (warm key light, cool
              hemispherical sky/ground fill, rim light) plus soft contact shadows.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">3. 360° Inspection Camera &amp; Controls</h3>
            <p className="mt-1 text-zinc-400">
              Rotate around the character from any angle by dragging with mouse or touch. Use the
              camera view presets below the viewport:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-zinc-300 border border-white/10">Full Body</span>
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-zinc-300 border border-white/10">Face Focus</span>
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-zinc-300 border border-white/10">3/4 Angle</span>
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-zinc-300 border border-white/10">Side View</span>
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-[#F472B6] border border-[#EC4899]/30">Back View</span>
              <span className="rounded bg-white/5 px-2 py-1 font-mono text-[#F472B6] border border-[#EC4899]/30">360° Inspect</span>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-white">4. Customizing the Character&apos;s Appearance</h3>
            <p className="mt-1 text-zinc-400">
              Navigate to the <span className="font-semibold text-white">Character Creator</span> page to
              customize:
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
                <span><strong className="text-white">Skin Tone &amp; Glow:</strong> Adjust complexion swatches and skin specular clearcoat glow.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
                <span><strong className="text-white">Hair Color &amp; Gloss:</strong> Pick brunette, blonde, platinum, raven, or custom colors + specular glossiness.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
                <span><strong className="text-white">Outfit &amp; Accent:</strong> Switch primary athletic fabric color, trim accent, and fabric sheen.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
                <span><strong className="text-white">Height &amp; Proportions:</strong> Scale overall stature smoothly while remaining flush on the ground.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#09090D] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Load Custom OBJ / MTL / GitHub Link
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Upload local files or provide a GitHub raw file link:
            </p>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".obj,.mtl,.glb,.gltf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <Upload className="h-3.5 w-3.5 text-[#F472B6]" />
                Select .OBJ + .MTL Files
              </button>

              <div className="flex flex-1 items-center gap-2">
                <input
                  type="url"
                  placeholder="https://raw.githubusercontent.com/.../model.obj"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  className="min-h-[38px] flex-1 rounded-lg border border-white/10 bg-[#12121A] px-3 text-xs text-white placeholder-zinc-500 focus:border-[#EC4899] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  disabled={!customUrlInput.trim()}
                  className="min-h-[38px] rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 transition-colors"
                >
                  Load URL
                </button>
              </div>
            </div>

            {feedbackMsg && (
              <p className="mt-2 text-xs text-[#F472B6] font-medium flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" />
                {feedbackMsg}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetToDefaultObjModel();
                resetToDefaultModelSource();
                setFeedbackMsg('Reset to built-in realistic_game_female.obj');
                setTimeout(() => onClose(), 800);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Default Model
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-[#EC4899] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#DB2777]"
          >
            Close &amp; Inspect
          </button>
        </div>
      </div>
    </div>
  );
}


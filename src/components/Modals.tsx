import { Check, Lock, ShieldCheck, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef } from 'react';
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
  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadCustomGlbFile(file);
      onClose();
    }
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
            <p className="text-xs font-medium text-[#F472B6]">Architecture &amp; Extension Notes</p>
            <h2 id="asset-guide-title" className="mt-1 text-xl font-semibold text-white">
              Replacing Procedural Meshes with Real 3D Assets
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

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-zinc-300">
          <div>
            <h3 className="font-semibold text-white">1. Active Realistic GLB Rig</h3>
            <p className="mt-1 text-zinc-400">
              The viewport loads{' '}
              <code className="font-mono text-xs text-[#F472B6]">
                public/models/realistic_female.glb
              </code>{' '}
              via <code className="font-mono text-xs text-[#F472B6]">src/three/realisticModelLoader.ts</code>{' '}
              with a custom{' '}
              <code className="font-mono text-xs text-[#F472B6]">
                KHR_materials_pbrSpecularGlossiness
              </code>{' '}
              loader plugin and <code className="font-mono text-xs">SkeletonUtils</code> instance caching.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">2. Skeletal Proportions &amp; Materials</h3>
            <p className="mt-1 text-zinc-400">
              Body sliders scale the <code className="font-mono text-xs text-[#F472B6]">CC_Base_*</code>{' '}
              skeletal bones, while hair, skin, eye, and wardrobe controls tint and toggle the
              model&apos;s PBR materials and sub-meshes in real time.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">3. Embedded &amp; Procedural Animations</h3>
            <p className="mt-1 text-zinc-400">
              The embedded <code className="font-mono text-xs text-[#F472B6]">FBXExportClip_0</code>{' '}
              animation plays through <code className="font-mono text-xs">THREE.AnimationMixer</code>{' '}
              on Idle, and additional poses smoothly drive the skeleton around its rest pose.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">4. Custom HDRIs &amp; Environments</h3>
            <p className="mt-1 text-zinc-400">
              Stage lighting and floors are isolated in{' '}
              <code className="font-mono text-xs text-[#F472B6]">src/three/environments.ts</code>.
              Swap <code className="font-mono text-xs">RoomEnvironment</code> for{' '}
              <code className="font-mono text-xs">RGBELoader</code> if you add studio{' '}
              <code className="font-mono text-xs">.hdr</code> skyboxes later.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#09090D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/5"
            >
              <Upload className="h-3.5 w-3.5 text-[#F472B6]" />
              Load Local .GLB
            </button>
            <button
              type="button"
              onClick={() => {
                resetToDefaultModelSource();
                onClose();
              }}
              className="min-h-[40px] rounded-lg px-3 py-2 text-xs text-zinc-400 hover:text-white"
            >
              Use Built-in Rig
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-[#EC4899] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#DB2777]"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}

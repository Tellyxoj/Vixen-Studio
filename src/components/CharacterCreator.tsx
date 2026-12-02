import { Check, Lock, Play, Plus, RotateCcw, Save, Shuffle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  CameraPresetId,
  CharacterConfig,
  CreatorTab,
  EYE_COLORS,
  HAIR_CATALOG,
  HAIR_COLORS,
  OUTFIT_CATALOG,
  OUTFIT_COLORS,
  SKIN_TONES,
  StudioProgress,
} from '../types/studio';
import { generateRandomCharacter, isItemUnlocked } from '../utils/storage';
import { Viewport3D } from './Viewport3D';

interface CharacterCreatorProps {
  characters: CharacterConfig[];
  activeCharacter: CharacterConfig;
  progress: StudioProgress;
  onSelectCharacter: (id: string) => void;
  onUpdateCharacter: (updated: CharacterConfig) => void;
  onCreateNewCharacter: () => void;
  onDeleteCharacter: (id: string) => void;
  onGoToScene: () => void;
  onOpenUpgrade: () => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (value: number) => void;
}

function SliderRow({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  format = (v) => `${Math.round(v * 100)}%`,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <label className="font-medium text-zinc-300">{label}</label>
        <span className="font-mono text-zinc-400 tabular-nums">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}

const CREATOR_TABS: { id: CreatorTab; label: string }[] = [
  { id: 'face', label: 'Face' },
  { id: 'body', label: 'Body' },
  { id: 'hair', label: 'Hair' },
  { id: 'skin', label: 'Skin & Makeup' },
  { id: 'outfit', label: 'Outfit' },
];

const CAMERA_BAR: { id: CameraPresetId; label: string }[] = [
  { id: 'full-body', label: 'Full Body' },
  { id: 'portrait', label: 'Face' },
  { id: 'three-quarter', label: '3/4 View' },
  { id: 'side-profile', label: 'Side' },
  { id: 'back-view', label: 'Back' },
  { id: 'inspection-360', label: '360° Inspect' },
];

export function CharacterCreator({
  characters,
  activeCharacter,
  progress,
  onSelectCharacter,
  onUpdateCharacter,
  onCreateNewCharacter,
  onDeleteCharacter,
  onGoToScene,
  onOpenUpgrade,
}: CharacterCreatorProps) {
  const [activeTab, setActiveTab] = useState<CreatorTab>('face');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('three-quarter');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [saveNotice, setSaveNotice] = useState(false);

  const selectPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  const handleTabChange = (tab: CreatorTab) => {
    setActiveTab(tab);
    if (tab === 'face' || tab === 'hair' || tab === 'skin') {
      selectPreset('portrait');
    } else {
      selectPreset('three-quarter');
    }
  };

  const handleRandomize = () => {
    const randomized = generateRandomCharacter(
      activeCharacter.id,
      activeCharacter.name,
      progress
    );
    onUpdateCharacter(randomized);
  };

  const handleSave = () => {
    onUpdateCharacter({ ...activeCharacter, updatedAt: Date.now() });
    setSaveNotice(true);
    window.setTimeout(() => setSaveNotice(false), 1800);
  };

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6 lg:h-[calc(100vh-65px)] lg:flex-row">
      {/* Left: 3D Preview Canvas */}
      <section className="relative flex h-[48vh] min-h-[340px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12121A] lg:h-full">
        <Viewport3D
          character={activeCharacter}
          motion="idle"
          environment="obsidian-studio"
          cameraPreset={cameraPreset}
          cameraPresetTrigger={cameraTrigger}
          intensity={0.55}
        />

        {/* Top-left Profile Switcher */}
        <div className="absolute left-3 top-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/10 bg-[#09090D]/90 px-2.5 py-1.5">
            <select
              aria-label="Select saved character"
              value={activeCharacter.id}
              onChange={(e) => onSelectCharacter(e.target.value)}
              className="bg-transparent text-xs font-medium text-white outline-none"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#12121A] text-white">
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onCreateNewCharacter}
              title="New character slot"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            {characters.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteCharacter(activeCharacter.id)}
                title="Delete current slot"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-rose-500/20 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#09090D]/90 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#1A1A26] whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#F472B6]" />
              Randomize
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#EC4899] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#DB2777] whitespace-nowrap shrink-0"
            >
              {saveNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {saveNotice ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        {/* Bottom Camera Preset Strip */}
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-white/10 bg-[#09090D]/92 p-1">
          {CAMERA_BAR.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => selectPreset(cam.id)}
              className={`min-h-[32px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                cameraPreset === cam.id
                  ? 'bg-[#EC4899] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </section>

      {/* Right: Sculpting & Styling Inspector */}
      <aside className="flex w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12121A] lg:w-[430px] lg:shrink-0">
        {/* Character Name Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div className="min-w-0 flex-1">
            <label htmlFor="char-name-input" className="block text-[11px] font-medium text-zinc-400">
              Character Name
            </label>
            <input
              id="char-name-input"
              type="text"
              maxLength={32}
              value={activeCharacter.name}
              onChange={(e) =>
                onUpdateCharacter({ ...activeCharacter, name: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-white/10 bg-[#09090D] px-3 py-1.5 text-sm font-medium text-white outline-none focus:border-[#EC4899]"
            />
          </div>
          <button
            type="button"
            onClick={onGoToScene}
            className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#EC4899]/40 bg-[#EC4899]/15 px-3.5 text-xs font-semibold text-[#F472B6] transition-colors hover:bg-[#EC4899] hover:text-white whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            Play Scene
          </button>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Character customization categories"
          className="flex items-center gap-1 overflow-x-auto border-b border-white/8 bg-[#0E0E15] px-3 py-2"
        >
          {CREATOR_TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#EC4899] text-white'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 studio-scroll">
          {activeTab === 'face' && (
            <>
              <SliderRow
                label="Jawline Contour"
                value={activeCharacter.face.jawline}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, jawline: v },
                  })
                }
              />
              <SliderRow
                label="Cheekbone Definition"
                value={activeCharacter.face.cheekbone}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, cheekbone: v },
                  })
                }
              />
              <SliderRow
                label="Eye Scale"
                value={activeCharacter.face.eyeSize}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, eyeSize: v },
                  })
                }
              />
              <SliderRow
                label="Brow Arch"
                value={activeCharacter.face.browArch}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, browArch: v },
                  })
                }
              />
              <SliderRow
                label="Lip Fullness"
                value={activeCharacter.face.lipFullness}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, lipFullness: v },
                  })
                }
              />
              <SliderRow
                label="Expression Smile"
                value={activeCharacter.face.smile}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    face: { ...activeCharacter.face, smile: v },
                  })
                }
              />
            </>
          )}

          {activeTab === 'body' && (
            <>
              <SliderRow
                label="Overall Height"
                value={activeCharacter.body.height}
                min={0.88}
                max={1.12}
                format={(v) => `${Math.round(v * 168)} cm`}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, height: v },
                  })
                }
              />
              <SliderRow
                label="Waist Taper"
                value={activeCharacter.body.waistSculpt}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, waistSculpt: v },
                  })
                }
              />
              <SliderRow
                label="Hip Curve"
                value={activeCharacter.body.hipCurve}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, hipCurve: v },
                  })
                }
              />
              <SliderRow
                label="Upper Torso Volume"
                value={activeCharacter.body.bustVolume}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, bustVolume: v },
                  })
                }
              />
              <SliderRow
                label="Athletic Tone"
                value={activeCharacter.body.athleticTone}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, athleticTone: v },
                  })
                }
              />
              <SliderRow
                label="Leg Proportion"
                value={activeCharacter.body.limbLength}
                min={0.92}
                max={1.08}
                format={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    body: { ...activeCharacter.body, limbLength: v },
                  })
                }
              />
            </>
          )}

          {activeTab === 'hair' && (
            <>
              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Hairstyle</p>
                <div className="grid grid-cols-1 gap-2">
                  {HAIR_CATALOG.map((item) => {
                    const unlocked = isItemUnlocked(item.unlockLevel, item.isPro, progress);
                    const selected = activeCharacter.hair.style === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            onOpenUpgrade();
                            return;
                          }
                          onUpdateCharacter({
                            ...activeCharacter,
                            hair: { ...activeCharacter.hair, style: item.id },
                          });
                        }}
                        className={`flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-[#EC4899] bg-[#EC4899]/12'
                            : 'border-white/10 bg-[#09090D] hover:border-white/20'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-zinc-400">{item.subtitle}</p>
                        </div>
                        {!unlocked && (
                          <span className="flex items-center gap-1 text-xs text-[#F472B6]">
                            <Lock className="h-3.5 w-3.5" />
                            {item.isPro ? 'Pro' : `Lv ${item.unlockLevel}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Base Hair Color</p>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={swatch.label}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          hair: { ...activeCharacter.hair, color: swatch.hex },
                        })
                      }
                      className={`h-9 w-9 rounded-lg border-2 transition-transform ${
                        activeCharacter.hair.color === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Accent Streak</p>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Highlight ${swatch.label}`}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          hair: { ...activeCharacter.hair, highlightColor: swatch.hex },
                        })
                      }
                      className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                        activeCharacter.hair.highlightColor === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <SliderRow
                label="Hair Gloss"
                value={activeCharacter.hair.gloss}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    hair: { ...activeCharacter.hair, gloss: v },
                  })
                }
              />
            </>
          )}

          {activeTab === 'skin' && (
            <>
              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Skin Tone</p>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_TONES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={swatch.label}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          skin: { ...activeCharacter.skin, tone: swatch.hex },
                        })
                      }
                      className={`h-9 w-9 rounded-lg border-2 transition-transform ${
                        activeCharacter.skin.tone === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Eye Iris Color</p>
                <div className="flex flex-wrap gap-2.5">
                  {EYE_COLORS.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={swatch.label}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          skin: { ...activeCharacter.skin, eyeColor: swatch.hex },
                        })
                      }
                      className={`h-9 w-9 rounded-lg border-2 transition-transform ${
                        activeCharacter.skin.eyeColor === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lip-color" className="block text-xs font-medium text-zinc-300">
                    Lip Shade
                  </label>
                  <div className="mt-2 flex items-center gap-2.5">
                    <input
                      id="lip-color"
                      type="color"
                      value={activeCharacter.skin.lipColor}
                      onChange={(e) =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          skin: { ...activeCharacter.skin, lipColor: e.target.value },
                        })
                      }
                      className="h-9 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                    <span className="font-mono text-xs text-zinc-400">
                      {activeCharacter.skin.lipColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="shadow-color" className="block text-xs font-medium text-zinc-300">
                    Eyeshadow
                  </label>
                  <div className="mt-2 flex items-center gap-2.5">
                    <input
                      id="shadow-color"
                      type="color"
                      value={activeCharacter.skin.eyeshadowColor}
                      onChange={(e) =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          skin: { ...activeCharacter.skin, eyeshadowColor: e.target.value },
                        })
                      }
                      className="h-9 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                    <span className="font-mono text-xs text-zinc-400">
                      {activeCharacter.skin.eyeshadowColor}
                    </span>
                  </div>
                </div>
              </div>

              <SliderRow
                label="Eyeshadow Intensity"
                value={activeCharacter.skin.eyeshadowIntensity}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    skin: { ...activeCharacter.skin, eyeshadowIntensity: v },
                  })
                }
              />
              <SliderRow
                label="Cheek Blush"
                value={activeCharacter.skin.blushIntensity}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    skin: { ...activeCharacter.skin, blushIntensity: v },
                  })
                }
              />
              <SliderRow
                label="Skin Dewiness"
                value={activeCharacter.skin.skinGlow}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    skin: { ...activeCharacter.skin, skinGlow: v },
                  })
                }
              />
            </>
          )}

          {activeTab === 'outfit' && (
            <>
              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Wardrobe Style</p>
                <div className="grid grid-cols-1 gap-2">
                  {OUTFIT_CATALOG.map((item) => {
                    const unlocked = isItemUnlocked(item.unlockLevel, item.isPro, progress);
                    const selected = activeCharacter.outfit.style === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            onOpenUpgrade();
                            return;
                          }
                          onUpdateCharacter({
                            ...activeCharacter,
                            outfit: { ...activeCharacter.outfit, style: item.id },
                          });
                        }}
                        className={`flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-[#EC4899] bg-[#EC4899]/12'
                            : 'border-white/10 bg-[#09090D] hover:border-white/20'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-zinc-400">{item.subtitle}</p>
                        </div>
                        {!unlocked && (
                          <span className="flex items-center gap-1 text-xs text-[#F472B6]">
                            <Lock className="h-3.5 w-3.5" />
                            {item.isPro ? 'Pro' : `Lv ${item.unlockLevel}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Primary Fabric Color</p>
                <div className="flex flex-wrap gap-2.5">
                  {OUTFIT_COLORS.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={swatch.label}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          outfit: { ...activeCharacter.outfit, primaryColor: swatch.hex },
                        })
                      }
                      className={`h-9 w-9 rounded-lg border-2 transition-transform ${
                        activeCharacter.outfit.primaryColor === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-300">Trim &amp; Accent Color</p>
                <div className="flex flex-wrap gap-2.5">
                  {OUTFIT_COLORS.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Accent ${swatch.label}`}
                      onClick={() =>
                        onUpdateCharacter({
                          ...activeCharacter,
                          outfit: { ...activeCharacter.outfit, accentColor: swatch.hex },
                        })
                      }
                      className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                        activeCharacter.outfit.accentColor === swatch.hex
                          ? 'scale-105 border-[#EC4899]'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <SliderRow
                label="Fabric Sheen"
                value={activeCharacter.outfit.sheen}
                onChange={(v) =>
                  onUpdateCharacter({
                    ...activeCharacter,
                    outfit: { ...activeCharacter.outfit, sheen: v },
                  })
                }
              />
            </>
          )}
        </div>

        {/* Footer Reset Shortcut */}
        <div className="flex items-center justify-between border-t border-white/8 bg-[#0E0E15] px-5 py-3 text-xs text-zinc-400">
          <span>Auto-saved to browser storage</span>
          <button
            type="button"
            onClick={() =>
              onUpdateCharacter({
                ...activeCharacter,
                face: {
                  jawline: 0.6,
                  cheekbone: 0.55,
                  eyeSize: 0.55,
                  browArch: 0.55,
                  lipFullness: 0.55,
                  smile: 0.3,
                },
                body: {
                  height: 1.0,
                  waistSculpt: 0.55,
                  hipCurve: 0.55,
                  bustVolume: 0.5,
                  athleticTone: 0.45,
                  limbLength: 1.0,
                },
              })
            }
            className="inline-flex items-center gap-1 text-zinc-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Morphs
          </button>
        </div>
      </aside>
    </div>
  );
}

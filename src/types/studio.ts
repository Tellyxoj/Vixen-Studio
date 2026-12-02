export type PageRoute = 'home' | 'creator' | 'scene';

export type CreatorTab = 'face' | 'body' | 'hair' | 'skin' | 'outfit';

export type HairStyleId =
  | 'sleek-bob'
  | 'long-waves'
  | 'high-ponytail'
  | 'twin-buns'
  | 'pixie-cut';

export type OutfitId =
  | 'athleisure'
  | 'cocktail'
  | 'streetwear'
  | 'ballet'
  | 'runway';

export type MotionId =
  | 'idle'
  | 'runway-pose'
  | 'studio-sway'
  | 'dynamic-spin'
  | 'fitness-stretch'
  | 'pop-choreo';

export type EnvironmentId =
  | 'obsidian-studio'
  | 'warm-loft'
  | 'twilight-terrace'
  | 'neon-stage';

export type CameraPresetId =
  | 'full-body'
  | 'portrait'
  | 'three-quarter'
  | 'low-angle'
  | 'side-profile'
  | 'back-view'
  | 'inspection-360';

export interface FaceConfig {
  jawline: number; // 0..1 (soft to sculpted)
  cheekbone: number; // 0..1
  eyeSize: number; // 0..1
  browArch: number; // 0..1
  lipFullness: number; // 0..1
  smile: number; // 0..1
}

export interface BodyConfig {
  height: number; // 0.88..1.12
  waistSculpt: number; // 0..1
  hipCurve: number; // 0..1
  bustVolume: number; // 0..1
  athleticTone: number; // 0..1
  limbLength: number; // 0.92..1.08
}

export interface HairConfig {
  style: HairStyleId;
  color: string;
  highlightColor: string;
  gloss: number; // 0..1
}

export interface SkinConfig {
  tone: string;
  eyeColor: string;
  lipColor: string;
  eyeshadowColor: string;
  eyeshadowIntensity: number; // 0..1
  blushIntensity: number; // 0..1
  skinGlow: number; // 0..1
}

export interface OutfitConfig {
  style: OutfitId;
  primaryColor: string;
  accentColor: string;
  sheen: number; // 0..1
}

export interface CharacterConfig {
  id: string;
  name: string;
  updatedAt: number;
  face: FaceConfig;
  body: BodyConfig;
  hair: HairConfig;
  skin: SkinConfig;
  outfit: OutfitConfig;
}

export interface StudioProgress {
  xp: number;
  proPreviewEnabled: boolean;
  disclaimerAccepted: boolean;
}

export interface CatalogItem<T extends string> {
  id: T;
  label: string;
  subtitle: string;
  unlockLevel: number;
  isPro?: boolean;
}

export const HAIR_CATALOG: CatalogItem<HairStyleId>[] = [
  { id: 'sleek-bob', label: 'Sleek Bob', subtitle: 'Chin-length studio cut', unlockLevel: 1 },
  { id: 'long-waves', label: 'Long Waves', subtitle: 'Layered flowing silhouette', unlockLevel: 1 },
  { id: 'high-ponytail', label: 'High Ponytail', subtitle: 'Sculpted crown cascade', unlockLevel: 1 },
  { id: 'twin-buns', label: 'Twin Buns', subtitle: 'Dual sculptural updo', unlockLevel: 2 },
  { id: 'pixie-cut', label: 'Editorial Pixie', subtitle: 'Textured short crop', unlockLevel: 3, isPro: true },
];

export const OUTFIT_CATALOG: CatalogItem<OutfitId>[] = [
  { id: 'athleisure', label: 'Studio Athleisure', subtitle: 'Fitted crop & leggings', unlockLevel: 1 },
  { id: 'cocktail', label: 'Evening Cocktail', subtitle: 'Contoured midi silhouette', unlockLevel: 1 },
  { id: 'streetwear', label: 'Cyber Streetwear', subtitle: 'Cropped jacket & cargo', unlockLevel: 2 },
  { id: 'ballet', label: 'Ballet Practice', subtitle: 'Leotard & sheer wrap', unlockLevel: 3 },
  { id: 'runway', label: 'Runway Couture', subtitle: 'Asymmetric draped look', unlockLevel: 4, isPro: true },
];

export const MOTION_CATALOG: CatalogItem<MotionId>[] = [
  { id: 'idle', label: 'Relaxed Idle', subtitle: 'Natural breathing stance', unlockLevel: 1 },
  { id: 'runway-pose', label: 'Runway Pose', subtitle: 'Editorial weight shift', unlockLevel: 1 },
  { id: 'studio-sway', label: 'Studio Sway', subtitle: 'Smooth rhythmic groove', unlockLevel: 1 },
  { id: 'dynamic-spin', label: 'Pirouette Spin', subtitle: '360° graceful turn', unlockLevel: 2 },
  { id: 'fitness-stretch', label: 'Warmup Flow', subtitle: 'Dynamic athletic reach', unlockLevel: 2 },
  { id: 'pop-choreo', label: 'Pop Choreography', subtitle: 'High-energy stage routine', unlockLevel: 3, isPro: true },
];

export const ENVIRONMENT_CATALOG: CatalogItem<EnvironmentId>[] = [
  { id: 'obsidian-studio', label: 'Obsidian Studio', subtitle: 'Dark cyclorama & softboxes', unlockLevel: 1 },
  { id: 'warm-loft', label: 'Warm Loft', subtitle: 'Golden hour architectural', unlockLevel: 1 },
  { id: 'twilight-terrace', label: 'Twilight Terrace', subtitle: 'Open dusk horizon', unlockLevel: 2 },
  { id: 'neon-stage', label: 'Magenta Stage', subtitle: 'Concert ring & rim beams', unlockLevel: 3, isPro: true },
];

export const SKIN_TONES = [
  { label: 'Porcelain', hex: '#F7DFD4' },
  { label: 'Ivory Rose', hex: '#F0CBB8' },
  { label: 'Warm Sand', hex: '#DFB092' },
  { label: 'Golden Honey', hex: '#C68B66' },
  { label: 'Caramel', hex: '#9D6445' },
  { label: 'Deep Espresso', hex: '#633B28' },
];

export const HAIR_COLORS = [
  { label: 'Raven Black', hex: '#18181E' },
  { label: 'Espresso', hex: '#3B2318' },
  { label: 'Chestnut', hex: '#6A3B26' },
  { label: 'Honey Blonde', hex: '#D6A969' },
  { label: 'Platinum', hex: '#E9E5DF' },
  { label: 'Rose Magenta', hex: '#D9468F' },
  { label: 'Crimson', hex: '#9B2238' },
  { label: 'Silver Lilac', hex: '#B8A9C9' },
];

export const EYE_COLORS = [
  { label: 'Obsidian', hex: '#2B211D' },
  { label: 'Amber Hazel', hex: '#8F622C' },
  { label: 'Emerald', hex: '#2D7A5E' },
  { label: 'Sapphire', hex: '#2F65A8' },
  { label: 'Violet', hex: '#7D4B9E' },
  { label: 'Ice Grey', hex: '#7B909E' },
];

export const OUTFIT_COLORS = [
  { label: 'Onyx', hex: '#1D1D26' },
  { label: 'Magenta', hex: '#EC4899' },
  { label: 'Crimson', hex: '#BE123C' },
  { label: 'Cobalt', hex: '#2563EB' },
  { label: 'Ivory', hex: '#ECEAF0' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Amethyst', hex: '#7C3AED' },
];

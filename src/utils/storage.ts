import {
  CharacterConfig,
  EYE_COLORS,
  HAIR_CATALOG,
  HAIR_COLORS,
  OUTFIT_CATALOG,
  OUTFIT_COLORS,
  SKIN_TONES,
  StudioProgress,
} from '../types/studio';

const CHARACTERS_KEY = 'aura_studio_characters_v1';
const ACTIVE_ID_KEY = 'aura_studio_active_character_v1';
const PROGRESS_KEY = 'aura_studio_progress_v1';

export const DEFAULT_CHARACTER: CharacterConfig = {
  id: 'aura-default-1',
  name: 'Camila',
  updatedAt: Date.now(),
  face: {
    jawline: 0.62,
    cheekbone: 0.58,
    eyeSize: 0.54,
    browArch: 0.55,
    lipFullness: 0.6,
    smile: 0.32,
  },
  body: {
    height: 1.0,
    waistSculpt: 0.5,
    hipCurve: 0.5,
    bustVolume: 0.5,
    athleticTone: 0.45,
    limbLength: 1.0,
  },
  hair: {
    style: 'long-waves',
    color: '#3B2318',
    highlightColor: '#D9468F',
    gloss: 0.55,
  },
  skin: {
    tone: '#F7DFD4',
    eyeColor: '#8F622C',
    lipColor: '#BE3E6A',
    eyeshadowColor: '#8B3A62',
    eyeshadowIntensity: 0.42,
    blushIntensity: 0.3,
    skinGlow: 0.35,
  },
  outfit: {
    style: 'athleisure',
    primaryColor: '#ECEAF0',
    accentColor: '#2563EB',
    sheen: 0.35,
  },
};

export const DEFAULT_PROGRESS: StudioProgress = {
  xp: 0,
  proPreviewEnabled: false,
  disclaimerAccepted: false,
};

export function getLevelFromXp(xp: number): number {
  if (xp >= 450) return 4;
  if (xp >= 240) return 3;
  if (xp >= 100) return 2;
  return 1;
}

export function getXpBoundsForLevel(level: number): { currentFloor: number; nextTarget: number } {
  switch (level) {
    case 1:
      return { currentFloor: 0, nextTarget: 100 };
    case 2:
      return { currentFloor: 100, nextTarget: 240 };
    case 3:
      return { currentFloor: 240, nextTarget: 450 };
    default:
      return { currentFloor: 450, nextTarget: 450 };
  }
}

export function isItemUnlocked(
  unlockLevel: number,
  isPro: boolean | undefined,
  progress: StudioProgress
): boolean {
  if (progress.proPreviewEnabled) return true;
  if (isPro) return false;
  return getLevelFromXp(progress.xp) >= unlockLevel;
}

export function loadCharacters(): CharacterConfig[] {
  try {
    const raw = localStorage.getItem(CHARACTERS_KEY);
    if (!raw) return [DEFAULT_CHARACTER];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore malformed storage
  }
  return [DEFAULT_CHARACTER];
}

export function saveCharacters(characters: CharacterConfig[]): void {
  try {
    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(characters));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveCharacterId(): string {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) || DEFAULT_CHARACTER.id;
  } catch {
    return DEFAULT_CHARACTER.id;
  }
}

export function saveActiveCharacterId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadProgress(): StudioProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: StudioProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore
  }
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min: number, max: number): number {
  return Number((min + Math.random() * (max - min)).toFixed(2));
}

export function generateRandomCharacter(
  baseId: string,
  baseName: string,
  progress: StudioProgress
): CharacterConfig {
  const unlockedHair = HAIR_CATALOG.filter((h) =>
    isItemUnlocked(h.unlockLevel, h.isPro, progress)
  );
  const unlockedOutfits = OUTFIT_CATALOG.filter((o) =>
    isItemUnlocked(o.unlockLevel, o.isPro, progress)
  );

  const lipPalette = ['#B83B5E', '#9E2A47', '#C86D6D', '#7D2842', '#D1587A'];
  const shadowPalette = ['#6B3B5B', '#3E4A6B', '#7A4E3B', '#4B2D5E', '#2D4D4A'];

  return {
    id: baseId,
    name: baseName,
    updatedAt: Date.now(),
    face: {
      jawline: randRange(0.25, 0.9),
      cheekbone: randRange(0.2, 0.88),
      eyeSize: randRange(0.35, 0.85),
      browArch: randRange(0.25, 0.85),
      lipFullness: randRange(0.3, 0.9),
      smile: randRange(0.1, 0.65),
    },
    body: {
      height: randRange(0.93, 1.08),
      waistSculpt: randRange(0.25, 0.92),
      hipCurve: randRange(0.25, 0.9),
      bustVolume: randRange(0.25, 0.85),
      athleticTone: randRange(0.2, 0.85),
      limbLength: randRange(0.95, 1.05),
    },
    hair: {
      style: pick(unlockedHair).id,
      color: pick(HAIR_COLORS).hex,
      highlightColor: pick(OUTFIT_COLORS).hex,
      gloss: randRange(0.35, 0.85),
    },
    skin: {
      tone: pick(SKIN_TONES).hex,
      eyeColor: pick(EYE_COLORS).hex,
      lipColor: pick(lipPalette),
      eyeshadowColor: pick(shadowPalette),
      eyeshadowIntensity: randRange(0.15, 0.7),
      blushIntensity: randRange(0.1, 0.55),
      skinGlow: randRange(0.2, 0.6),
    },
    outfit: {
      style: pick(unlockedOutfits).id,
      primaryColor: pick(OUTFIT_COLORS).hex,
      accentColor: pick(OUTFIT_COLORS).hex,
      sheen: randRange(0.2, 0.8),
    },
  };
}

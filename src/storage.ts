export interface SavedProgress {
  bestScore: number;
  bestCombo: number;
  maxTierReached: number;
  unlockedTiers: number[];
  selectedVariants: Record<number, string>;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  gamesPlayed: number;
  muted: boolean;
  hapticsEnabled: boolean;
}

const STORAGE_KEY = 'suikatsu_save_v1';

const DEFAULT_SAVE: SavedProgress = {
  bestScore: 0,
  bestCombo: 0,
  maxTierReached: 0,
  unlockedTiers: [0, 1, 2, 3, 4],
  selectedVariants: {},
  highestUnlockedLevel: 1,
  levelStars: {},
  gamesPlayed: 0,
  muted: false,
  hapticsEnabled: true,
};

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, unlockedTiers: [...DEFAULT_SAVE.unlockedTiers] };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const unlockedSet = new Set<number>([
      ...DEFAULT_SAVE.unlockedTiers,
      ...(Array.isArray(parsed.unlockedTiers)
        ? parsed.unlockedTiers.filter((n) => Number.isInteger(n) && n >= 0 && n <= 10)
        : []),
    ]);
    const selectedVariants: Record<number, string> = {};
    if (parsed.selectedVariants && typeof parsed.selectedVariants === 'object') {
      for (const [k, v] of Object.entries(parsed.selectedVariants)) {
        const tierNum = Number(k);
        if (Number.isInteger(tierNum) && tierNum >= 0 && tierNum <= 10 && typeof v === 'string') {
          selectedVariants[tierNum] = v;
        }
      }
    }
    const levelStars: Record<number, number> = {};
    if (parsed.levelStars && typeof parsed.levelStars === 'object') {
      for (const [k, v] of Object.entries(parsed.levelStars)) {
        const lvl = Number(k);
        const stars = Number(v);
        if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 100 && Number.isInteger(stars) && stars >= 1 && stars <= 3) {
          levelStars[lvl] = stars;
        }
      }
    }
    return {
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      bestCombo: typeof parsed.bestCombo === 'number' && parsed.bestCombo >= 0 ? parsed.bestCombo : 0,
      maxTierReached:
        typeof parsed.maxTierReached === 'number' && parsed.maxTierReached >= 0
          ? Math.min(10, parsed.maxTierReached)
          : 0,
      unlockedTiers: Array.from(unlockedSet).sort((a, b) => a - b),
      selectedVariants,
      highestUnlockedLevel:
        typeof parsed.highestUnlockedLevel === 'number' && parsed.highestUnlockedLevel >= 1
          ? Math.min(100, Math.round(parsed.highestUnlockedLevel))
          : 1,
      levelStars,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0 ? parsed.gamesPlayed : 0,
      muted: Boolean(parsed.muted),
      hapticsEnabled: parsed.hapticsEnabled !== undefined ? Boolean(parsed.hapticsEnabled) : true,
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
      selectedVariants: {},
      levelStars: {},
    };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

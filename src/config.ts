export type AppMode = 'prod' | 'adm';

function resolveAppMode(): AppMode {
  const raw = String(import.meta.env.VITE_APP_MODE ?? '').toLowerCase();
  if (raw === 'adm' || raw === 'prod') {
    return raw;
  }
  return import.meta.env.DEV ? 'adm' : 'prod';
}

export const APP_MODE: AppMode = resolveAppMode();
export const APP_VERSION = '1.0.0';

let authIsAdmin = false;
let authUnlockedHelmets = new Set<string>();

export function setAuthUnlockState(isAdmin: boolean, unlockedHelmets: string[] = []): void {
  authIsAdmin = isAdmin;
  authUnlockedHelmets = new Set(unlockedHelmets);
}

export function isAllUnlocked(): boolean {
  return APP_MODE === 'adm' || authIsAdmin;
}

export function hasUnlockedHelmet(helmetId: string): boolean {
  return authUnlockedHelmets.has(helmetId);
}

/**
 * In production ('prod'), only the starter Red helmets are unlocked initially
 * (others will be unlocked via the future Loja or when logged in as 'adm').
 */
export const ALL_HELMETS_UNLOCKED = APP_MODE === 'adm';

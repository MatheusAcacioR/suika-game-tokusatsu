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

/**
 * In production ('prod'), only the starter Red helmets are unlocked initially
 * (others will be unlocked via the future Loja). In 'adm', all helmets and levels are unlocked.
 */
export const ALL_HELMETS_UNLOCKED = APP_MODE === 'adm';

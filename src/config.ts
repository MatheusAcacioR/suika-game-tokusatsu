export type AppMode = 'prod' | 'dev' | 'adm';

function resolveAppMode(): AppMode {
  const raw = String(import.meta.env.VITE_APP_MODE ?? '').toLowerCase();
  if (raw === 'adm' || raw === 'dev' || raw === 'prod') {
    return raw;
  }
  return import.meta.env.DEV ? 'dev' : 'prod';
}

export const APP_MODE: AppMode = resolveAppMode();
export const APP_VERSION = '1.0.0';

/**
 * In production ('prod'), only the starter Red helmets are unlocked initially
 * (others will be unlocked via the future Loja). In 'dev' and 'adm', all helmets are unlocked.
 */
export const ALL_HELMETS_UNLOCKED = APP_MODE === 'adm' || APP_MODE === 'dev';

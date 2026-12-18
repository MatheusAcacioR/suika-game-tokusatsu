import { HAS_SUPABASE, SUPABASE_URL, supabaseHeaders } from './supabase';

export type UserRole = 'player' | 'adm';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  coins: number;
  unlockedHelmets: string[];
}

export interface AuthState {
  isConfigured: boolean;
  isLoggedIn: boolean;
  isAdmin: boolean;
  profile: UserProfile | null;
  oauthError?: string;
}

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userId: string;
  email: string;
}

interface SupabaseAuthResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: {
    id?: string;
    email?: string;
    user_metadata?: { display_name?: string };
  };
  error?: string;
  error_description?: string;
  msg?: string;
}

interface SupabaseProfileRow {
  id: string;
  email: string;
  display_name: string;
  role: string;
  coins: number;
  unlocked_helmets: string[] | null;
}

const AUTH_SESSION_KEY = 'suikatsu_auth_session_v1';

let currentState: AuthState = {
  isConfigured: HAS_SUPABASE,
  isLoggedIn: false,
  isAdmin: false,
  profile: null,
};

const listeners = new Set<(state: AuthState) => void>();

function notify(): void {
  for (const fn of listeners) {
    fn(currentState);
  }
}

export function getAuthState(): AuthState {
  return currentState;
}

export function onAuthChange(listener: (state: AuthState) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.accessToken || !parsed.refreshToken || !parsed.userId) return null;
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: Number(parsed.expiresAt ?? 0),
      userId: parsed.userId,
      email: String(parsed.email ?? ''),
    };
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } else {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function extractAuthError(data: SupabaseAuthResponse, fallback: string): string {
  const msg = data.error_description || data.msg || data.error || '';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (lower.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  return msg || fallback;
}

function parseSession(data: SupabaseAuthResponse): StoredSession | null {
  if (!data.access_token || !data.refresh_token || !data.user?.id) return null;
  const expiresIn = Number(data.expires_in ?? 3600);
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + Math.max(60, expiresIn - 30) * 1000,
    userId: data.user.id,
    email: String(data.user.email ?? ''),
  };
}

async function fetchProfile(session: StoredSession): Promise<UserProfile> {
  const fallbackProfile: UserProfile = {
    id: session.userId,
    email: session.email,
    displayName: session.email.split('@')[0] || 'Ranger',
    role: 'player',
    coins: 0,
    unlockedHelmets: [],
  };

  try {
    const url = `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(session.userId)}&select=id,email,display_name,role,coins,unlocked_helmets&limit=1`;
    const res = await fetch(url, {
      headers: supabaseHeaders(session.accessToken),
      cache: 'no-store',
    });
    if (!res.ok) {
      console.warn('[Suikatsu Auth] Falha ao buscar perfil:', res.status);
      return fallbackProfile;
    }
    const rows = (await res.json()) as SupabaseProfileRow[];
    const row = Array.isArray(rows) ? rows[0] : undefined;
    if (!row) return fallbackProfile;

    return {
      id: row.id,
      email: row.email || session.email,
      displayName: row.display_name || fallbackProfile.displayName,
      role: row.role === 'adm' ? 'adm' : 'player',
      coins: Number(row.coins ?? 0),
      unlockedHelmets: Array.isArray(row.unlocked_helmets) ? row.unlocked_helmets : [],
    };
  } catch {
    return fallbackProfile;
  }
}

async function applySession(session: StoredSession | null, oauthError?: string): Promise<AuthState> {
  if (!session) {
    writeStoredSession(null);
    currentState = {
      isConfigured: HAS_SUPABASE,
      isLoggedIn: false,
      isAdmin: false,
      profile: null,
      oauthError,
    };
    notify();
    return currentState;
  }

  writeStoredSession(session);
  const profile = await fetchProfile(session);
  currentState = {
    isConfigured: HAS_SUPABASE,
    isLoggedIn: true,
    isAdmin: profile.role === 'adm',
    profile,
  };
  notify();
  return currentState;
}

async function refreshSession(refreshToken: string): Promise<StoredSession | null> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as SupabaseAuthResponse;
  return parseSession(data);
}

async function fetchAuthUser(accessToken: string): Promise<{ id: string; email: string } | null> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: supabaseHeaders(accessToken),
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string; email?: string };
  if (!user.id) return null;
  return { id: user.id, email: String(user.email ?? '') };
}

function clearOAuthHash(): void {
  if (typeof window === 'undefined' || !window.location.hash) return;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
}

async function consumeOAuthCallback(): Promise<{ session: StoredSession | null; error?: string }> {
  if (typeof window === 'undefined' || !window.location.hash) {
    return { session: null };
  }

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  const errorDesc = hashParams.get('error_description') || hashParams.get('error');

  if (!accessToken && !errorDesc) {
    return { session: null };
  }

  clearOAuthHash();

  if (errorDesc) {
    return { session: null, error: decodeURIComponent(errorDesc.replace(/\+/g, ' ')) };
  }

  if (!accessToken || !refreshToken) {
    return { session: null, error: 'Não foi possível concluir o login com Google.' };
  }

  const user = await fetchAuthUser(accessToken);
  if (!user) {
    return { session: null, error: 'Sessão do Google inválida ou expirada.' };
  }

  const expiresIn = Number(hashParams.get('expires_in') ?? 3600);
  return {
    session: {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + Math.max(60, expiresIn - 30) * 1000,
      userId: user.id,
      email: user.email,
    },
  };
}

export async function initAuth(): Promise<AuthState> {
  if (!HAS_SUPABASE) {
    return applySession(null);
  }

  try {
    const oauth = await consumeOAuthCallback();
    if (oauth.error) {
      return applySession(null, oauth.error);
    }
    if (oauth.session) {
      return applySession(oauth.session);
    }
  } catch {
    // Fall back to stored session if hash parsing fails
  }

  const stored = readStoredSession();
  if (!stored) {
    return applySession(null);
  }

  if (Date.now() >= stored.expiresAt) {
    try {
      const refreshed = await refreshSession(stored.refreshToken);
      return applySession(refreshed);
    } catch {
      return applySession(null);
    }
  }

  return applySession(stored);
}

export function signInWithGoogle(): void {
  if (!HAS_SUPABASE) return;
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const url = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  window.location.assign(url);
}

export async function signInWithPassword(email: string, password: string): Promise<AuthState> {
  if (!HAS_SUPABASE) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para usar o login.');
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  const data = (await res.json()) as SupabaseAuthResponse;
  if (!res.ok) {
    throw new Error(extractAuthError(data, 'Não foi possível entrar.'));
  }

  const session = parseSession(data);
  if (!session) {
    throw new Error('Resposta de autenticação inválida.');
  }

  return applySession(session);
}

export async function signUpWithPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ needsEmailConfirmation: boolean; state: AuthState }> {
  if (!HAS_SUPABASE) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para criar conta.');
  }

  const cleanName = String(displayName ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
      data: cleanName ? { display_name: cleanName } : undefined,
    }),
  });

  const data = (await res.json()) as SupabaseAuthResponse;
  if (!res.ok) {
    throw new Error(extractAuthError(data, 'Não foi possível criar a conta.'));
  }

  const session = parseSession(data);
  if (!session) {
    return { needsEmailConfirmation: true, state: currentState };
  }

  const state = await applySession(session);
  return { needsEmailConfirmation: false, state };
}

export async function signOut(): Promise<void> {
  const stored = readStoredSession();
  if (HAS_SUPABASE && stored) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: supabaseHeaders(stored.accessToken),
      });
    } catch {
      // Ignore network errors on logout
    }
  }
  await applySession(null);
}

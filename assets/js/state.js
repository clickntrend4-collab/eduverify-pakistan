// ============================================================
// EduVerify Pakistan — Lightweight State Manager
// In-memory state + safe localStorage persistence.
// ============================================================

const STORAGE_PREFIX = 'ev_';

const state = {
  user: null,
  session: null,
  profile: null,
  theme: localStorage.getItem('theme') || 'system',
  lang: localStorage.getItem(`${STORAGE_PREFIX}lang`) || 'en',
  adSlots: {}, // populated from DB later
};

const listeners = new Set();

/**
 * Subscribe to any state change.
 * @param {(state: object) => void} fn
 * @returns {() => void} unsubscribe
 */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) {
    try { fn({ ...state }); } catch (e) { console.error(e); }
  }
}

/**
 * Get a snapshot of state.
 */
export function getState() {
  return { ...state };
}

/**
 * Update one or more keys.
 */
export function setState(patch) {
  Object.assign(state, patch);
  emit();
}

/**
 * Reset auth-related state on logout.
 */
export function clearAuth() {
  setState({ user: null, session: null, profile: null });
}

/**
 * Persist language preference.
 */
export function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(`${STORAGE_PREFIX}lang`, lang);
  emit();
}

/**
 * Persist theme preference and apply to <html>.
 */
export function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem('theme', theme);
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', useDark);
  emit();
}

/**
 * Convenience: is a user currently logged in?
 */
export function isLoggedIn() {
  return !!state.user;
}

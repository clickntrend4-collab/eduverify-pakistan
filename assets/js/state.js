// ============================================================
// EduVerify Pakistan — State Manager (Session Fix)
// ============================================================

const STORAGE_PREFIX = 'ev_';

// LocalStorage se purana data uthayen taake refresh par logout na ho
const savedState = localStorage.getItem(`${STORAGE_PREFIX}state`) || '{}';
let parsedState = {};
try { parsedState = JSON.parse(savedState); } catch (e) {}

const state = {
  user: parsedState.user || null,
  session: parsedState.session || null,
  profile: parsedState.profile || null,
  theme: localStorage.getItem('theme') || 'system',
  lang: localStorage.getItem(`${STORAGE_PREFIX}lang`) || 'en',
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) {
    try { fn({ ...state }); } catch (e) { console.error(e); }
  }
}

export function getState() {
  return { ...state };
}

export function setState(patch) {
  Object.assign(state, patch);
  
  // Nayi state ko localStorage mein save karein
  localStorage.setItem(`${STORAGE_PREFIX}state`, JSON.stringify({
    user: state.user,
    session: state.session,
    profile: state.profile
  }));
  
  emit();
}

export function clearAuth() {
  setState({ user: null, session: null, profile: null });
}

export function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem('theme', theme);
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', useDark);
  emit();
}

export function isLoggedIn() {
  return !!state.user;
}

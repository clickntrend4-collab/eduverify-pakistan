// ============================================================
// EduVerify Pakistan — State Manager (Theme Fixed)
// ============================================================

const STORAGE_PREFIX = 'ev_';
const savedState = localStorage.getItem(`${STORAGE_PREFIX}state`) || '{}';
let parsedState = {};
try { parsedState = JSON.parse(savedState); } catch (e) {}

const state = {
  user: parsedState.user || null,
  session: parsedState.session || null,
  profile: parsedState.profile || null,
  theme: localStorage.getItem('theme') || 'system',
  lang: localStorage.getItem('ev_lang') || 'en',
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

export function getState() { return { ...state }; }

export function setState(patch) {
  Object.assign(state, patch);
  localStorage.setItem(`${STORAGE_PREFIX}state`, JSON.stringify({
    user: state.user, session: state.session, profile: state.profile
  }));
  emit();
}

export function clearAuth() {
  setState({ user: null, session: null, profile: null });
}

// ============================================================
// THEME LOGIC (Root Cause Fix)
// ============================================================
export function applyTheme(theme) {
  state.theme = theme;
  localStorage.setItem('theme', theme);
  
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
  
  if (useDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  
  emit();
}

export function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'system';
  applyTheme(savedTheme);
  
  // Listen for system changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (state.theme === 'system') {
      applyTheme('system');
    }
  });
}

export function setTheme(theme) {
  applyTheme(theme);
}

export function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem('ev_lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'ur') ? 'rtl' : 'ltr';
  emit();
}

export function isLoggedIn() { return !!state.user; }

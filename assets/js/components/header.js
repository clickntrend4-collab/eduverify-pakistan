// ============================================================
// EduVerify Pakistan — Header Component
// ============================================================

// FAVICON AUTO-LOADER (Har page par khud lag jayega)
(function loadFavicon() {
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  link.href = '/assets/img/favicon.svg';
  document.head.appendChild(link);
})();

import { getState, subscribe, setTheme, setState, setLanguage } from '../state.js';
// ... (baaki import aur code waisa hi rahega)
// ============================================================
// EduVerify Pakistan — Premium Header (Fixed Links)
// ============================================================

import { getState, subscribe, setTheme, setState, setLanguage } from '../state.js';
import { logout, initAuth } from '../auth.js';
import { t } from '../translations.js';
import { supabase } from '../supabaseClient.js';

const HTML = `
<header class="sticky top-0 z-50 backdrop-blur-lg bg-white/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 transition-colors">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
    
    <a href="index.html" class="flex items-center gap-2.5 font-bold text-xl text-slate-900 dark:text-white group">
      <span class="w-9 h-9 rounded-xl bg-blue-700 text-white grid place-items-center text-sm font-black shadow-lg shadow-blue-500/30 group-hover:scale-105 transition">EV</span>
      <span class="hidden sm:inline tracking-tight">EduVerify <span class="text-blue-700 dark:text-blue-400">Pakistan</span></span>
    </a>

    <nav class="hidden md:flex items-center gap-8 text-sm font-semibold" id="nav-links">
      <a href="index.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition" data-tr="home">Home</a>
      <a href="index.html#authorities" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition" data-tr="authorities">Authorities</a>
      <a href="wizard.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition" data-tr="find_process">Find My Process</a>
      <a href="checklist.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition" data-tr="checklist">Checklist</a>
      <a href="dfy.html" id="nav-dfy" class="hidden text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition" data-tr="my_requests">My Requests</a>
      <a href="dashboard.html" id="nav-dashboard" class="hidden text-blue-700 dark:text-blue-400 font-bold hover:text-blue-800 transition" data-tr="dashboard">My Dashboard</a>
    </nav>

    <div class="flex items-center gap-2">
      
      <div class="relative">
        <button id="ev-lang-btn" class="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300 font-bold text-xs">EN</button>
        <div id="ev-lang-menu" class="hidden absolute right-0 mt-2 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 z-50 overflow-hidden">
          <button data-lang="en" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">🇬🇧 English</button>
          <button data-lang="ur" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">🇵🇰 اردو (Urdu)</button>
          <button data-lang="roman_ur" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">🇵🇰 Roman Urdu</button>
          <button data-lang="zh" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">🇨🇳 Chinese</button>
        </div>
      </div>

      <div class="relative">
        <button id="ev-theme-btn" class="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300">
          <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
          <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
        </button>
        <div id="ev-theme-menu" class="hidden absolute right-0 mt-2 w-36 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 z-50 overflow-hidden">
          <button data-theme="light" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">☀️ Light</button>
          <button data-theme="dark" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">🌙 Dark</button>
          <button data-theme="system" class="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 font-medium">💻 System</button>
        </div>
      </div>

      <div id="ev-auth-area" class="flex items-center gap-3"></div>
    </div>
  </div>
</header>
`;

function updateTranslations(lang) {
  document.querySelectorAll('[data-tr]').forEach(el => {
    const key = el.dataset.tr;
    if (key) el.textContent = t(key, lang);
  });
  
  const authArea = document.getElementById('ev-auth-area');
  if (authArea) {
    const signIn = authArea.querySelector('a[href="auth.html"]');
    if (signIn) signIn.textContent = t('sign_in', lang);
    const getStarted = authArea.querySelector('a[href="auth.html?mode=signup"]');
    if (getStarted) getStarted.textContent = t('get_started', lang);
    const logoutBtn = document.getElementById('ev-logout');
    if (logoutBtn) logoutBtn.textContent = t('logout', lang);
  }
}

async function renderAuthArea(user, profile, lang) {
  const area = document.getElementById('ev-auth-area');
  const navDashboard = document.getElementById('nav-dashboard');
  const navDfy = document.getElementById('nav-dfy');
  
  if (!area) return;

  if (user) {
    if (navDashboard) navDashboard.classList.remove('hidden');
    if (navDfy) navDfy.classList.remove('hidden');
    
    const { data: dbProfile } = await supabase.from('profiles').select('role, plan, avatar_url, full_name, username').eq('id', user.id).single();
    
    const isAdmin = dbProfile?.role === 'admin' || user.email === 'salahuddinranu@gmail.com';
    const isPro = dbProfile?.plan === 'Pro' || isAdmin;
    const name = dbProfile?.full_name || dbProfile?.username || user.email?.split('@')[0] || 'User';
    const avatar = dbProfile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;

    area.innerHTML = `
      <a href="dashboard.html" class="hidden sm:flex items-center gap-2 px-2 py-1 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
        <img src="${avatar}" class="w-8 h-8 rounded-full object-cover" />
        <span class="text-sm font-semibold text-slate-700 dark:text-slate-300 max-w-[100px] truncate">${name}</span>
        ${isAdmin ? `<span class="text-[10px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">Creator</span>` : ''}
        ${isPro ? `<span class="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">Pro</span>` : ''}
      </a>
      <button id="ev-logout" class="text-sm font-bold px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
        ${t('logout', lang)}
      </button>
    `;
    document.getElementById('ev-logout')?.addEventListener('click', logout);
  } else {
    if (navDashboard) navDashboard.classList.add('hidden');
    if (navDfy) navDfy.classList.add('hidden');
    area.innerHTML = `
      <a href="auth.html" class="hidden sm:inline-block text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition px-3 py-2">${t('sign_in', lang)}</a>
      <a href="auth.html?mode=signup" class="inline-block text-sm font-bold px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-500/30 transition">${t('get_started', lang)}</a>
    `;
  }
}

export function mountHeader() {
  const mount = document.getElementById('ev-header');
  if (!mount) return;
  mount.innerHTML = HTML;

  const themeBtn = document.getElementById('ev-theme-btn');
  const themeMenu = document.getElementById('ev-theme-menu');
  const langBtn = document.getElementById('ev-lang-btn');
  const langMenu = document.getElementById('ev-lang-menu');

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    themeMenu.classList.toggle('hidden');
    langMenu?.classList.add('hidden');
  });

  langBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    langMenu.classList.toggle('hidden');
    themeMenu?.classList.add('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!themeMenu?.contains(e.target) && e.target !== themeBtn) themeMenu?.classList.add('hidden');
    if (!langMenu?.contains(e.target) && e.target !== langBtn) langMenu?.classList.add('hidden');
  });

  // THEME FIX: Direct classList toggle
  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      localStorage.setItem('theme', theme);
      
      const root = document.documentElement;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
      
      if (useDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      
      themeMenu.classList.add('hidden');
    });
  });

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      setLanguage(lang);
      langBtn.textContent = lang.toUpperCase();
      updateTranslations(lang);
      langMenu.classList.add('hidden');
    });
  });

  const s = getState();
  renderAuthArea(s.user, s.profile, s.lang);
  updateTranslations(s.lang);
  langBtn.textContent = s.lang.toUpperCase();

  subscribe((next) => {
    renderAuthArea(next.user, next.profile, next.lang);
  });

  initAuth((user) => {
    if (!user) setState({ user: null, session: null, profile: null });
  });
}

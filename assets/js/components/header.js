// ============================================================
// EduVerify Pakistan — Header Component (Final with Modal)
// ============================================================

import { getState, subscribe, setTheme, setState, setLanguage } from '../state.js';
import { logout, initAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { showLogoutConfirmation } from '../ui.js';

// Favicon Loader
(function loadFavicon() {
  if (document.querySelector('link[rel="icon"]')) return;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  link.href = '/assets/img/favicon.svg';
  document.head.appendChild(link);
})();

const HTML = `
<header class="sticky top-0 z-50 backdrop-blur-lg bg-white/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
    
    <a href="index.html" class="flex items-center gap-2.5 font-bold text-xl text-slate-900 dark:text-white group">
      <span class="w-9 h-9 rounded-xl bg-blue-700 text-white grid place-items-center text-sm font-black shadow-lg shadow-blue-500/30 group-hover:scale-105 transition">EV</span>
      <span class="hidden sm:inline tracking-tight">EduVerify <span class="text-blue-700 dark:text-blue-400">Pakistan</span></span>
    </a>

    <nav class="hidden md:flex items-center gap-8 text-sm font-semibold">
      <a href="index.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Home</a>
      <a href="index.html#authorities" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Authorities</a>
      <a href="wizard.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Find My Process</a>
      <a href="pricing.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Pricing</a>
      <a href="faq.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">FAQ</a>
      <a href="contact.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Contact</a>
    </nav>

    <div class="flex items-center gap-3">
      
      <!-- Theme Toggle -->
      <button id="ev-theme-btn" class="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300">
        <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
        <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
      </button>

      <!-- Language Toggle -->
      <button id="ev-lang-btn" class="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300 font-bold text-xs">EN</button>

      <!-- Auth Area -->
      <div id="ev-auth-area" class="flex items-center gap-3"></div>
    </div>
  </div>
</header>
`;

async function renderAuthArea(user, profile) {
  const area = document.getElementById('ev-auth-area');
  if (!area) return;

  if (user) {
    const { data: dbProfile } = await supabase.from('profiles').select('role, plan, avatar_url, full_name').eq('id', user.id).single();
    const isAdmin = dbProfile?.role === 'admin' || user.email === 'salahuddinranu@gmail.com';
    const isPro = dbProfile?.plan === 'Pro' || isAdmin;
    const name = dbProfile?.full_name || user.email?.split('@')[0] || 'User';
    const avatar = dbProfile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;

    area.innerHTML = `
      <div class="relative">
  <button id="avatar-btn" class="flex items-center gap-2 px-2 py-1 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
    <img src="${avatar}" class="w-8 h-8 rounded-full object-cover" />
    <span class="text-sm font-semibold text-slate-700 dark:text-slate-300 max-w-[100px] truncate hidden sm:inline">${name}</span>
    ${isAdmin ? `<span class="text-[10px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">Creator</span>` : ''}
    ${isPro ? `<span class="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">Pro</span>` : ''}
  </button>
  <div id="avatar-menu" class="hidden absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 z-50">
    <a href="dashboard.html" class="block px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">Dashboard</a>
    <a href="profile.html" class="block px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">Profile</a>
    <a href="settings.html" class="block px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">Settings</a>
    ${isAdmin ? `<a href="admin.html" class="block px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20">Admin Panel</a>` : ''}
    <button id="ev-logout" class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">Logout</button>
  </div>
</div>
    `;
    document.getElementById('ev-logout')?.addEventListener('click', () => {
      showLogoutConfirmation(() => logout());
    });
  } else {
    area.innerHTML = `
      <a href="auth.html" class="hidden sm:inline-block text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition px-3 py-2">Sign In</a>
      <a href="auth.html?mode=signup" class="inline-block text-sm font-bold px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-500/30 transition">Get Started</a>
    `;
  }
}

export function mountHeader() {
  const mount = document.getElementById('ev-header');
  if (!mount) return;
  mount.innerHTML = HTML;

  // Theme Toggle
  document.getElementById('ev-theme-btn')?.addEventListener('click', () => {
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    root.classList.toggle('dark', !isDark);
    localStorage.setItem('theme', !isDark ? 'dark' : 'light');
  });

  // Language Toggle
  document.getElementById('ev-lang-btn')?.addEventListener('click', () => {
    const langs = ['en', 'ur', 'roman_ur'];
    const current = localStorage.getItem('ev_lang') || 'en';
    const next = langs[(langs.indexOf(current) + 1) % langs.length];
    localStorage.setItem('ev_lang', next);
    document.getElementById('ev-lang-btn').textContent = next.toUpperCase();
    showToast('info', 'Language', `Switched to ${next.toUpperCase()}. Reload to see changes.`);
  });

  const s = getState();
  renderAuthArea(s.user, s.profile);
  subscribe((next) => renderAuthArea(next.user, next.profile));

  initAuth((user) => {
    if (!user) setState({ user: null, session: null, profile: null });
  });
  // Avatar Dropdown Toggle
document.getElementById('avatar-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  document.getElementById('avatar-menu')?.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  const menu = document.getElementById('avatar-menu');
  const btn = document.getElementById('avatar-btn');
  if (menu && !menu.contains(e.target) && e.target !== btn) {
    menu.classList.add('hidden');
  }
});
}
import { trackVisit } from '../analytics.js';
trackVisit();

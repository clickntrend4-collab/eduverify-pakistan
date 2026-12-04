// ============================================================
// EduVerify Pakistan — VIP Header Component
// ============================================================

import { getState, subscribe, setTheme, setState } from '../state.js';
import { logout, initAuth } from '../auth.js';

const HTML = `
<header class="sticky top-0 z-40 backdrop-blur-lg bg-white/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 transition-colors">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
    
    <!-- Logo -->
    <a href="index.html" class="flex items-center gap-2 font-bold text-lg text-slate-900 dark:text-white group">
      <span class="w-8 h-8 rounded-lg bg-blue-700 text-white grid place-items-center text-sm font-black group-hover:scale-105 transition">EV</span>
      <span class="hidden sm:inline">EduVerify <span class="text-blue-700 dark:text-blue-400">Pakistan</span></span>
    </a>

    <!-- Nav Links (Clean & Focused) -->
    <nav class="hidden md:flex items-center gap-8 text-sm font-medium">
      <a href="index.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Home</a>
      <a href="index.html#authorities" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Authorities</a>
      <a href="wizard.html" class="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Find My Process</a>
      <a href="dashboard.html" id="nav-dashboard" class="hidden text-blue-700 dark:text-blue-400 font-semibold hover:text-blue-800 transition">My Dashboard</a>
    </nav>

    <!-- Right Side -->
    <div class="flex items-center gap-3">
      
      <!-- Theme Toggle -->
      <div class="relative">
        <button id="ev-theme-btn" class="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-800 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300">
          <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
          <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
        </button>
        
        <div id="ev-theme-menu" class="hidden absolute right-0 mt-2 w-36 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 z-50 overflow-hidden">
          <button data-theme="light" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">☀️ Light</button>
          <button data-theme="dark" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">🌙 Dark</button>
          <button data-theme="system" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">💻 System</button>
        </div>
      </div>

      <!-- Auth Area -->
      <div id="ev-auth-area" class="flex items-center gap-3"></div>
    </div>
  </div>
</header>
`;

function renderAuthArea(user, profile) {
  const area = document.getElementById('ev-auth-area');
  const navDashboard = document.getElementById('nav-dashboard');
  if (!area) return;

  if (user) {
    if (navDashboard) navDashboard.classList.remove('hidden');
    
    const name = profile?.full_name || profile?.display_name || user.email?.split('@')[0] || 'User';
    area.innerHTML = `
      <a href="dashboard.html" class="hidden sm:flex items-center gap-2 px-1 py-1 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition pr-3">
        <span class="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-400 grid place-items-center text-xs font-bold">
          ${name.charAt(0).toUpperCase()}
        </span>
        <span class="text-sm font-medium text-slate-700 dark:text-slate-300 max-w-[100px] truncate">${name}</span>
      </a>
      <button id="ev-logout" class="text-sm font-semibold px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
        Logout
      </button>
    `;
    document.getElementById('ev-logout')?.addEventListener('click', logout);
  } else {
    if (navDashboard) navDashboard.classList.add('hidden');
    area.innerHTML = `
      <a href="auth.html" class="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition">Sign In</a>
      <a href="auth.html?mode=signup" class="inline-block text-sm font-semibold px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white shadow-md shadow-blue-500/20 transition">Get Started</a>
    `;
  }
}

export function mountHeader() {
  const mount = document.getElementById('ev-header');
  if (!mount) return;
  mount.innerHTML = HTML;

  const themeBtn = document.getElementById('ev-theme-btn');
  const themeMenu = document.getElementById('ev-theme-menu');

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    themeMenu.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!themeMenu?.contains(e.target) && e.target !== themeBtn) {
      themeMenu?.classList.add('hidden');
    }
  });

  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTheme(btn.dataset.theme);
      themeMenu.classList.add('hidden');
    });
  });

  const s = getState();
  renderAuthArea(s.user, s.profile);
  subscribe((next) => renderAuthArea(next.user, next.profile));

  initAuth((user) => {
    if (!user) setState({ user: null, session: null, profile: null });
  });
}

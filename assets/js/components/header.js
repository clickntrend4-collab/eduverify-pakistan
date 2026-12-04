// ============================================================
// EduVerify Pakistan — Header Component (Final Fix)
// ============================================================

import { getState, subscribe, setTheme } from '../state.js';
import { logout, initAuth } from '../auth.js';

const HTML = `
<header class="sticky top-0 z-40 backdrop-blur bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
    
    <!-- Logo -->
    <a href="index.html" class="flex items-center gap-2 font-bold text-lg text-slate-900 dark:text-white">
      <span class="w-8 h-8 rounded-lg bg-blue-700 text-white grid place-items-center text-sm font-black">EV</span>
      <span class="hidden sm:inline">EduVerify <span class="text-blue-700 dark:text-blue-400">Pakistan</span></span>
    </a>

    <!-- Nav Links -->
    <nav class="hidden md:flex items-center gap-6 text-sm font-medium">
      <a href="index.html#authorities" class="hover:text-blue-700 dark:hover:text-blue-400">Authorities</a>
      <a href="wizard.html" class="hover:text-blue-700 dark:hover:text-blue-400">Find My Process</a>
      <a href="dashboard.html" id="nav-dashboard" class="hidden hover:text-blue-700 dark:hover:text-blue-400 font-semibold text-blue-700 dark:text-blue-400">My Dashboard</a>
    </nav>

    <!-- Right Side -->
    <div class="flex items-center gap-3">
      
      <!-- Theme Dropdown -->
      <div class="relative">
        <button id="ev-theme-btn" aria-label="Toggle dark mode" class="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 grid place-items-center hover:bg-slate-100 dark:hover:bg-slate-800 transition">
          <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
          <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
        </button>
        
        <!-- Dropdown Menu -->
        <div id="ev-theme-menu" class="hidden absolute right-0 mt-2 w-32 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 z-50">
          <button data-theme="light" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700">☀️ Light</button>
          <button data-theme="dark" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700">🌙 Dark</button>
          <button data-theme="system" class="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700">💻 System</button>
        </div>
      </div>

      <!-- Auth Area -->
      <div id="ev-auth-area" class="flex items-center gap-2"></div>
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
      <a href="dashboard.html" class="hidden sm:inline-flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition">
        <span class="w-7 h-7 rounded-full bg-blue-700 text-white grid place-items-center text-xs font-bold">
          ${name.charAt(0).toUpperCase()}
        </span>
        <span class="max-w-[120px] truncate">${name}</span>
      </a>
      <button id="ev-logout" class="text-sm font-medium px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
        Logout
      </button>
    `;
    document.getElementById('ev-logout')?.addEventListener('click', logout);
  } else {
    if (navDashboard) navDashboard.classList.add('hidden');
    area.innerHTML = `
      <a href="auth.html" class="hidden sm:inline-block text-sm font-medium px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition">Sign In</a>
      <a href="auth.html?mode=signup" class="inline-block text-sm font-semibold px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition">Sign Up</a>
    `;
  }
}

export function mountHeader() {
  const mount = document.getElementById('ev-header');
  if (!mount) return;
  mount.innerHTML = HTML;

  // 1. Theme Dropdown Logic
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

  // 2. Auth Area Logic
  const s = getState();
  renderAuthArea(s.user, s.profile);
  subscribe((next) => renderAuthArea(next.user, next.profile));

  // 3. IMPORTANT FIX: Session check karein (taake home page par logout na ho)
  initAuth((user) => {
    if (user) {
      console.log("Session active on this page:", user.email);
    }
  });
}

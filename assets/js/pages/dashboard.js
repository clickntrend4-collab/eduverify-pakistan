// ============================================================
// EduVerify Pakistan — Dashboard Logic (Final)
// ============================================================

import { requireAuth, logout } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { getState, subscribe } from '../state.js';
import { showToast, formatDate, escapeHtml, showLogoutConfirmation } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  const user = await requireAuth();
  if (!user) return;

  const sidebar = $('#sidebar');
  const backdrop = $('#sidebar-backdrop');
  $('#mobile-menu-btn')?.addEventListener('click', () => {
    sidebar.classList.remove('-translate-x-full');
    backdrop.classList.remove('hidden');
  });
  backdrop?.addEventListener('click', () => {
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  });

  $('#sidebar-logout')?.addEventListener('click', () => {
    showLogoutConfirmation(() => logout());
  });

  await loadUserInfo(user);
  await loadDashboardData();
  await loadProgress();

  subscribe(() => loadUserInfo(user));
}

async function loadUserInfo(user) {
  try {
    const { data: profile, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;

    if (!profile) return;

    const name = profile.full_name || profile.username || user.email?.split('@')[0] || 'User';
    const avatarUrl = profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff&size=128`;
    
    $('#welcome-name').textContent = ', ' + escapeHtml(name);
    $('#dashboard-avatar').src = avatarUrl;

    const isAdmin = profile.role === 'admin' || user.email === 'salahuddinranu@gmail.com';
    if (isAdmin) {
      $('#nav-admin').classList.remove('hidden');
      $('#admin-badge').classList.remove('hidden');
    }

    if (profile.plan === 'Pro' || isAdmin) {
      $('#pro-badge').classList.remove('hidden');
    }
  } catch (err) {
    console.error("Error loading user info:", err.message);
  }
}

async function loadDashboardData() {
  const { user } = getState();
  if (!user) return;

  const { data: savedData, error } = await supabase
    .from('user_saved_services')
    .select(`
      id, created_at,
      service:academic_services (
        id, name, slug,
        authority:authorities ( name, short_name, slug )
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const container = $('#saved-services-list');
  
  if (error || !savedData || savedData.length === 0) {
    container.innerHTML = `
      <div class="text-center py-10">
        <div class="w-12 h-12 mx-auto bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-3">
          <i data-lucide="bookmark" class="w-6 h-6"></i>
        </div>
        <h3 class="text-base font-bold text-slate-900 dark:text-white mb-1">No saved services yet</h3>
        <p class="text-sm text-slate-500 mb-4">Explore authorities and save your required services.</p>
        <a href="index.html#authorities" class="inline-block px-4 py-2 bg-blue-50 text-blue-700 font-semibold rounded-lg text-sm hover:bg-blue-100 transition">Browse Authorities</a>
      </div>
    `;
  } else {
    $('#stat-saved').textContent = savedData.length;
    container.innerHTML = `<div class="divide-y divide-slate-100 dark:divide-slate-800">` + savedData.map((row) => {
      const svc = row.service || {};
      const auth = svc.authority || {};
      return `
        <a href="authority.html?slug=${encodeURIComponent(auth.slug || '')}" class="flex items-center justify-between py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition px-2 rounded-lg group">
          <div class="flex items-center gap-4">
            <div class="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
              ${escapeHtml(auth.short_name || 'SRV').substring(0,3).toUpperCase()}
            </div>
            <div>
              <div class="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 transition">${escapeHtml(svc.name || 'Service')}</div>
              <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(auth.name || 'Authority')}</div>
            </div>
          </div>
          <div class="flex items-center gap-2 text-slate-400">
            <span class="text-xs font-medium hidden sm:inline">Saved ${formatDate(row.created_at)}</span>
            <i data-lucide="chevron-right" class="w-5 h-5 group-hover:text-blue-600 transition"></i>
          </div>
        </a>
      `;
    }).join('') + `</div>`;
  }
  
  lucide.createIcons();
}

async function loadProgress() {
  const { user } = getState();
  if (!user) return;

  const container = $('#progress-list');
  if (!container) return;

  const { data } = await supabase.from('user_progress').select(`
    current_step, is_completed, updated_at,
    service:academic_services(name, slug, authority:authorities(short_name, slug))
  `).eq('user_id', user.id).order('updated_at', { ascending: false }).limit(5);

  if (!data || data.length === 0) {
    container.innerHTML = `<p class="text-sm text-slate-500">No progress yet. Start a guide to see it here.</p>`;
    return;
  }

  container.innerHTML = data.map(p => {
    const svc = p.service || {};
    const auth = svc.authority || {};
    return `
    <div class="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 mb-2">
      <div>
        <div class="font-bold text-sm">${escapeHtml(svc.name || 'Service')}</div>
        <div class="text-xs text-slate-500">${escapeHtml(auth.short_name || '')} | Step ${p.current_step + 1} ${p.is_completed ? '(Completed)' : ''}</div>
      </div>
      <a href="authority.html?slug=${auth.slug || ''}" class="text-sm font-semibold text-blue-600 hover:underline">Resume →</a>
    </div>
  `}).join('');
}

boot();

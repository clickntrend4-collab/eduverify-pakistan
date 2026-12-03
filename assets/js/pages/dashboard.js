// ============================================================
// EduVerify Pakistan — Dashboard Page Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { requireAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { getState, subscribe } from '../state.js';
import { showToast, formatDate, escapeHtml, openModal } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

document.getElementById('year').textContent = new Date().getFullYear();

async function boot() {
  const user = await requireAuth();
  if (!user) return;

  mountHeader();
  renderAccount();
  loadSavedServices();

  // React to profile loading
  subscribe(() => renderAccount());

  // Actions
  $('#link-ai')?.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('info', 'Coming soon', 'The AI assistant will be available in Phase 4.');
  });
  $('#link-dfy')?.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('info', 'Coming soon', 'DFY requests will be available in Phase 3.');
  });
  $('#btn-export')?.addEventListener('click', () => {
    showToast('info', 'Coming soon', 'Data export will be available shortly.');
  });
  $('#btn-delete')?.addEventListener('click', () => {
    openModal({
      title: 'Request Account Deletion',
      body: '<p>This will create a deletion request. An admin will process it within 7 days.</p><p class="mt-2 text-xs text-slate-400">Your data will be permanently removed.</p>',
      confirmText: 'Submit Request',
      onConfirm: () => showToast('info', 'Noted', 'Deletion flow coming in Phase 3.'),
    });
  });
}

function renderAccount() {
  const { user, profile } = getState();
  if (!user) return;

  const name = profile?.full_name || profile?.display_name || user.email?.split('@')[0] || 'there';
  $('#welcome-name').textContent = ', ' + escapeHtml(name);
  $('#account-name').textContent = profile?.full_name || profile?.display_name || '—';
  $('#account-email').textContent = user.email || '—';
  $('#account-since').textContent = profile?.created_at ? formatDate(profile.created_at) : formatDate(user.created_at);
}

async function loadSavedServices() {
  const container = $('#saved-services-list');
  if (!container) return;

  const { user } = getState();
  if (!user) return;

  const { data, error } = await supabase
    .from('user_saved_services')
    .select(`
      id,
      created_at,
      service:academic_services (
        id, name, slug,
        authority:authorities ( name, short_name, slug )
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">Could not load</div><div class="ev-empty-desc">${escapeHtml(error.message)}</div></div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `
      <div class="ev-empty">
        <div class="ev-empty-icon">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>
        </div>
        <div class="ev-empty-title">No saved services yet</div>
        <div class="ev-empty-desc">Browse authorities and save the services you need.</div>
        <a href="index.html#authorities" class="mt-4 ev-btn ev-btn-primary">Browse Authorities</a>
      </div>
    `;
    return;
  }

  container.innerHTML = data.map((row) => {
    const svc = row.service || {};
    const auth = svc.authority || {};
    return `
      <a href="authority.html?slug=${encodeURIComponent(auth.slug || '')}"
         class="block p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition mb-3">
        <div class="text-xs font-medium text-blue-700 dark:text-blue-400">${escapeHtml(auth.short_name || auth.name || '')}</div>
        <div class="mt-1 font-semibold">${escapeHtml(svc.name || 'Service')}</div>
        <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Saved on ${formatDate(row.created_at)}</div>
      </a>
    `;
  }).join('');
}

boot();

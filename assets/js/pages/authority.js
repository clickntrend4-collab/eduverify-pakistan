// ============================================================
// EduVerify Pakistan — Authority Detail Page (Guided UI)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml, verificationBadge, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(window.location.search);
const slug = params.get('slug');

let currentAuthority = null;
let currentServices = [];
let savedServiceIds = new Set();

async function boot() {
  if (!slug) { window.location.href = 'index.html#authorities'; return; }
  mountHeader();
  await loadAuthority();
  if (!currentAuthority) return;
  
  await loadLinks();
  await loadServices();
  await loadSavedSet();
}

async function loadAuthority() {
  const { data, error } = await supabase.from('authorities').select('*').eq('slug', slug).eq('is_active', true).maybeSingle();

  if (error || !data) {
    $('#authority-header').innerHTML = `<div class="ev-empty p-8 text-red-600 border-red-200">Authority not found.</div>`;
    return;
  }

  currentAuthority = data;
  document.title = `${data.short_name || data.name} — EduVerify Pakistan`;

  $('#authority-header').innerHTML = `
    <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">${escapeHtml(data.name)}</h1>
    <div class="mt-3 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
      ${verificationBadge(data.verification_status)}
      ${data.last_verified_at ? `<span>Last verified: ${formatDate(data.last_verified_at)}</span>` : ''}
    </div>
  `;

  $('#sidebar-status').innerHTML = `
    <div class="text-base">${verificationBadge(data.verification_status)}</div>
    ${data.last_verified_at ? `<div class="mt-2 text-sm text-slate-500 dark:text-slate-400">Last verified: ${formatDate(data.last_verified_at)}</div>` : ''}
  `;
}

async function loadLinks() {
  const { data } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true).order('created_at');
  const container = $('#links-list');
  
  if (!data || data.length === 0) {
    container.innerHTML = `<p class="text-slate-500">No official links added yet.</p>`;
    return;
  }

  container.innerHTML = data.map((l) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 mb-3 bg-slate-50 dark:bg-slate-800/50">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="font-bold text-base text-slate-900 dark:text-white">${escapeHtml(l.label)}</div>
          ${l.purpose ? `<div class="text-sm text-slate-600 dark:text-slate-400 mt-1">${escapeHtml(l.purpose)}</div>` : ''}
          <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline">
            Open Official Website 
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          </a>
        </div>
      </div>
    </div>
  `).join('');
}

async function loadServices() {
  const { data } = await supabase.from('academic_services').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true).order('name');
  const container = $('#services-list');
  
  if (!data || data.length === 0) {
    container.innerHTML = `<p class="text-slate-500">No services added yet.</p>`;
    return;
  }

  currentServices = data;
  container.innerHTML = data.map((s) => `
    <div class="p-5 rounded-xl border border-slate-200 dark:border-slate-800 mb-4 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 transition">
      <div class="flex items-start justify-between gap-4 flex-col sm:flex-row">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-lg text-slate-900 dark:text-white">${escapeHtml(s.name)}</div>
          ${s.description ? `<div class="mt-1 text-base text-slate-600 dark:text-slate-400">${escapeHtml(s.description)}</div>` : ''}
        </div>
        <div class="flex-shrink-0 flex gap-2 w-full sm:w-auto">
          <button class="ev-btn ev-btn-primary flex-1 sm:flex-none text-sm" data-service-id="${s.id}" data-action="view">View Guide</button>
          <button class="ev-btn ev-btn-secondary flex-1 sm:flex-none text-sm" data-service-id="${s.id}" data-action="save">Save</button>
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-action="view"]').forEach((btn) => btn.addEventListener('click', () => openService(btn.dataset.serviceId)));
  container.querySelectorAll('[data-action="save"]').forEach((btn) => btn.addEventListener('click', () => toggleSave(btn.dataset.serviceId)));
}

async function openService(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  $('#section-detail').classList.remove('hidden');
  $('#detail-title').textContent = svc.name;
  $('#section-detail').scrollIntoView({ behavior: 'smooth', block: 'start' });

  $('#steps-list').innerHTML = `<div class="ev-skeleton" style="height:4rem;margin-bottom:0.5rem;"></div>`;
  $('#docs-list').innerHTML = `<div class="ev-skeleton" style="height:4rem;"></div>`;
  $('#faqs-list').innerHTML = `<div class="ev-skeleton" style="height:4rem;"></div>`;

  const [steps, docs, faqs, videos] = await Promise.all([
    supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number'),
    supabase.from('document_requirements').select('*').eq('service_id', serviceId),
    supabase.from('faqs').select('*').eq('service_id', serviceId),
    supabase.from('video_guides').select('*').eq('service_id', serviceId).eq('is_active', true),
  ]);

  renderSteps(steps.data || []);
  renderDocs(docs.data || []);
  renderFaqs(faqs.data || []);
  renderVideos(videos.data || []);
}

function renderSteps(steps) {
  const container = $('#steps-list');
  if (!steps.length) {
    container.innerHTML = `<p class="text-slate-500">Guide steps are being updated.</p>`;
    return;
  }
  container.innerHTML = steps.map((s) => `
    <div class="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30">
      <div class="flex items-start gap-4">
        <div class="w-8 h-8 rounded-full bg-blue-700 text-white font-bold flex items-center justify-center flex-shrink-0 mt-0.5">${s.step_number}</div>
        <div>
          <h4 class="text-lg font-bold text-slate-900 dark:text-white mb-2">${escapeHtml(s.title)}</h4>
          <p class="text-base text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(s.instructions).replace(/\n/g, '<br>')}</p>
        </div>
      </div>
    </div>
  `).join('');
}

function renderDocs(docs) {
  const container = $('#docs-list');
  if (!docs.length) {
    container.innerHTML = `<p class="text-slate-500">No documents required at this time.</p>`;
    return;
  }
  container.innerHTML = docs.map((d) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-3">
      <div>
        <div class="font-bold text-base text-slate-800 dark:text-slate-200">${escapeHtml(d.document_name)}</div>
        ${d.specification ? `<div class="text-sm text-slate-600 dark:text-slate-400 mt-1">${escapeHtml(d.specification)}</div>` : ''}
      </div>
      <span class="ev-badge ${d.requirement_type === 'mandatory' ? 'ev-badge-outdated' : 'ev-badge-review'} text-xs flex-shrink-0">${escapeHtml(d.requirement_type)}</span>
    </div>
  `).join('');
}

function renderFaqs(faqs) {
  const container = $('#faqs-list');
  if (!faqs.length) {
    container.innerHTML = `<p class="text-slate-500">No FAQs added yet.</p>`;
    return;
  }
  container.innerHTML = faqs.map((f) => `
    <details class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 group">
      <summary class="cursor-pointer font-bold text-base text-slate-900 dark:text-white">${escapeHtml(f.question)}</summary>
      <p class="mt-3 text-base text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(f.answer)}</p>
    </details>
  `).join('');
}

function renderVideos(videos) {
  const container = $('#videos-list');
  if (!videos.length) {
    container.innerHTML = `<p class="text-slate-500">No video guides added yet.</p>`;
    return;
  }
  container.innerHTML = videos.map((v) => `
    <div class="mb-6">
      <div class="aspect-video rounded-xl overflow-hidden shadow-sm">
        <iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtube_video_id)}" allowfullscreen></iframe>
      </div>
      <div class="mt-2 text-base font-bold text-slate-900 dark:text-white">${escapeHtml(v.title)}</div>
    </div>
  `).join('');
}

async function loadSavedSet() {
  const { user } = getState();
  if (!user) return;
  const { data } = await supabase.from('user_saved_services').select('service_id').eq('user_id', user.id);
  savedServiceIds = new Set((data || []).map((r) => r.service_id));
}

async function toggleSave(serviceId) {
  const { user } = getState();
  if (!user) { showToast('info', 'Sign in required'); return; }

  if (savedServiceIds.has(serviceId)) {
    await supabase.from('user_saved_services').delete().eq('user_id', user.id).eq('service_id', serviceId);
    savedServiceIds.delete(serviceId); showToast('success', 'Removed from saved');
  } else {
    await supabase.from('user_saved_services').insert({ user_id: user.id, service_id: serviceId });
    savedServiceIds.add(serviceId); showToast('success', 'Saved to dashboard');
  }

  document.querySelectorAll(`[data-action="save"][data-service-id="${serviceId}"]`).forEach((btn) => {
    btn.textContent = savedServiceIds.has(serviceId) ? 'Saved ✓' : 'Save';
  });
}

boot();

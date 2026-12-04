// ============================================================
// EduVerify Pakistan — Authority Detail Page (Premium UI)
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
    <div class="flex items-center gap-4 mb-2">
      <div class="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xl font-black">
        ${escapeHtml(data.short_name || 'EDU').substring(0,3).toUpperCase()}
      </div>
      <div>
        <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">${escapeHtml(data.name)}</h1>
        <div class="mt-1 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          ${verificationBadge(data.verification_status)}
          ${data.last_verified_at ? `<span>Verified: ${formatDate(data.last_verified_at)}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

async function loadLinks() {
  const { data } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true).order('created_at');
  const container = $('#links-list');
  
  if (!data || data.length === 0) {
    container.innerHTML = `<p class="text-slate-500 text-base">No official links added yet.</p>`;
    return;
  }

  container.innerHTML = data.map((l) => `
    <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="block p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 hover:shadow-md transition group">
      <div class="flex items-center justify-between">
        <div>
          <div class="font-bold text-lg text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">${escapeHtml(l.label)}</div>
          <div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(l.purpose || '')}</div>
        </div>
        <svg class="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
      </div>
    </a>
  `).join('');
}

async function loadServices() {
  const { data } = await supabase.from('academic_services').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true).order('name');
  const container = $('#services-list');
  
  if (!data || data.length === 0) {
    container.innerHTML = `<p class="text-slate-500 text-base">No services added yet.</p>`;
    return;
  }

  currentServices = data;
  container.innerHTML = data.map((s) => `
    <div class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition">
      <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-xl text-slate-900 dark:text-white mb-2">${escapeHtml(s.name)}</div>
          ${s.description ? `<div class="text-base text-slate-600 dark:text-slate-400 leading-relaxed mb-4">${escapeHtml(s.description)}</div>` : ''}
          <div class="flex items-center gap-2">${verificationBadge(s.verification_status)}</div>
        </div>
        <div class="flex-shrink-0 flex flex-col gap-3 w-full sm:w-auto">
          <button class="ev-btn ev-btn-primary w-full sm:w-auto" data-service-id="${s.id}" data-action="view">Start Guide</button>
          <button class="ev-btn ev-btn-secondary w-full sm:w-auto" data-service-id="${s.id}" data-action="save">Save Service</button>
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
    container.innerHTML = `<p class="text-slate-500 text-base">Guide steps are being updated.</p>`;
    return;
  }
  
  // Progress Bar
  let html = `
    <div class="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-800 mb-8 sticky top-20 z-10 shadow-sm backdrop-blur-md">
      <div class="flex items-center justify-between mb-2">
        <span class="text-base font-bold text-blue-900 dark:text-blue-300">Your Progress</span>
        <span id="progress-text" class="text-sm font-extrabold text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-800 px-3 py-1 rounded-full">0%</span>
      </div>
      <div class="w-full bg-blue-200 dark:bg-blue-950 rounded-full h-3">
        <div id="progress-bar" class="bg-blue-600 h-3 rounded-full transition-all duration-300" style="width: 0%"></div>
      </div>
    </div>
  `;

  // Steps List
  html += `<div class="space-y-5">`;
  html += steps.map((s, idx) => `
    <label class="ev-step-card flex items-start gap-4 cursor-pointer group">
      <div class="flex-shrink-0 pt-1">
        <input type="checkbox" class="w-6 h-6 rounded-md border-2 border-slate-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-2 step-checkbox transition-all" data-idx="${idx}">
      </div>
      <div class="flex-1">
        <div class="flex items-center gap-3 mb-2">
          <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm group-hover:bg-blue-100 dark:group-hover:bg-blue-900 group-hover:text-blue-700 transition-colors">${s.step_number}</span>
          <h4 class="text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">${escapeHtml(s.title)}</h4>
        </div>
        <p class="text-base text-slate-600 dark:text-slate-400 leading-relaxed pl-11">${escapeHtml(s.instructions)}</p>
      </div>
    </label>
  `).join('');
  html += `</div>`;

  container.innerHTML = html;

  // Logic
  const checkboxes = container.querySelectorAll('.step-checkbox');
  const progressBar = container.querySelector('#progress-bar');
  const progressText = container.querySelector('#progress-text');

  checkboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      const checked = Array.from(checkboxes).filter(c => c.checked).length;
      const total = checkboxes.length;
      const pct = Math.round((checked / total) * 100);
      progressBar.style.width = `${pct}%`;
      progressText.textContent = `${pct}%`;
    });
  });
}

function renderDocs(docs) {
  const container = $('#docs-list');
  if (!docs.length) {
    container.innerHTML = `<p class="text-slate-500 text-base">No documents required at this time.</p>`;
    return;
  }
  container.innerHTML = docs.map((d) => `
    <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-4 shadow-sm">
      <div>
        <div class="font-bold text-lg text-slate-800 dark:text-slate-200">${escapeHtml(d.document_name)}</div>
        ${d.specification ? `<div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(d.specification)}</div>` : ''}
      </div>
      <span class="ev-badge ${d.requirement_type === 'mandatory' ? 'ev-badge-outdated' : 'ev-badge-review'} text-sm px-3 py-1 flex-shrink-0">${escapeHtml(d.requirement_type)}</span>
    </div>
  `).join('');
}

function renderFaqs(faqs) {
  const container = $('#faqs-list');
  if (!faqs.length) {
    container.innerHTML = `<p class="text-slate-500 text-base">No FAQs added yet.</p>`;
    return;
  }
  container.innerHTML = faqs.map((f) => `
    <details class="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 group shadow-sm hover:border-slate-300 transition">
      <summary class="cursor-pointer font-bold text-lg text-slate-900 dark:text-white flex items-center justify-between list-none">
        ${escapeHtml(f.question)}
        <span class="text-slate-400 group-open:rotate-180 transition-transform">↓</span>
      </summary>
      <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <p class="text-base text-slate-600 dark:text-slate-400 leading-relaxed">${escapeHtml(f.answer)}</p>
      </div>
    </details>
  `).join('');
}

function renderVideos(videos) {
  const container = $('#videos-list');
  if (!videos.length) {
    container.innerHTML = `<p class="text-slate-500 text-base">No video guides added yet.</p>`;
    return;
  }
  container.innerHTML = videos.map((v) => `
    <div class="mb-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
      <div class="aspect-video bg-slate-100 dark:bg-slate-900">
        <iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtube_video_id)}" allowfullscreen></iframe>
      </div>
      <div class="p-4 bg-white dark:bg-slate-900">
        <div class="text-lg font-bold text-slate-900 dark:text-white">${escapeHtml(v.title)}</div>
      </div>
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

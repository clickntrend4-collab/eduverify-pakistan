// ============================================================
// EduVerify Pakistan — Authority Detail Page (Fixed)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml, verificationBadge, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);
document.getElementById('year').textContent = new Date().getFullYear();

const params = new URLSearchParams(window.location.search);
const slug = params.get('slug');

let currentAuthority = null;
let currentServices = [];
let savedServiceIds = new Set();

async function boot() {
  if (!slug) {
    window.location.href = 'index.html#authorities';
    return;
  }
  mountHeader();
  await loadAuthority();
  if (!currentAuthority) return;
  
  await loadLinks();
  await loadServices();
  await loadSavedSet();
}

async function loadAuthority() {
  // Fetch authority by slug
  const { data, error } = await supabase
    .from('authorities')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) {
    $('#authority-header').innerHTML = `
      <div class="ev-empty p-8 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 rounded-xl">
        <div class="ev-empty-title text-red-600 dark:text-red-400">Authority not found</div>
        <div class="ev-empty-desc text-red-800 dark:text-red-300">"${escapeHtml(slug)}" ka data database mein nahi mila.</div>
        <a href="index.html#authorities" class="mt-4 ev-btn ev-btn-primary">Go Back</a>
      </div>`;
    $('#section-links').classList.add('hidden');
    $('#section-services').classList.add('hidden');
    return;
  }

  currentAuthority = data;
  document.title = `${data.short_name || data.name} — EduVerify Pakistan`;

  $('#authority-header').innerHTML = `
    <h1 class="text-3xl font-bold tracking-tight">${escapeHtml(data.name)}</h1>
    <div class="mt-2 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
      ${verificationBadge(data.verification_status)}
      ${data.last_verified_at ? `<span>Last verified: ${formatDate(data.last_verified_at)}</span>` : ''}
    </div>
  `;

  $('#sidebar-status').innerHTML = `
    ${verificationBadge(data.verification_status)}
    ${data.last_verified_at ? `<div class="mt-2 text-xs text-slate-500 dark:text-slate-400">Last verified: ${formatDate(data.last_verified_at)}</div>` : ''}
  `;
}

async function loadLinks() {
  const { data, error } = await supabase
    .from('official_links')
    .select('*')
    .eq('authority_id', currentAuthority.id)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  const container = $('#links-list');
  if (error) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">Could not load links</div></div>`;
    return;
  }
  if (!data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No official links yet</div><div class="ev-empty-desc">Admin has not added links for this authority.</div></div>`;
    return;
  }

  container.innerHTML = data.map((l) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 mb-2">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="font-medium text-sm">${escapeHtml(l.label)}</div>
          ${l.purpose ? `<div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(l.purpose)}</div>` : ''}
          <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-700 dark:text-blue-400 hover:underline break-all">${escapeHtml(l.url)}</a>
        </div>
        <div class="flex-shrink-0">${verificationBadge(l.verification_status)}</div>
      </div>
    </div>
  `).join('');
}

async function loadServices() {
  const { data, error } = await supabase
    .from('academic_services')
    .select('*')
    .eq('authority_id', currentAuthority.id)
    .eq('is_active', true)
    .order('name', { ascending: true });

  const container = $('#services-list');
  if (error || !data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No services yet</div><div class="ev-empty-desc">Admin has not added services for this authority.</div></div>`;
    return;
  }

  currentServices = data;
  container.innerHTML = data.map((s) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 mb-3">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="font-semibold">${escapeHtml(s.name)}</div>
          ${s.description ? `<div class="mt-1 text-sm text-slate-600 dark:text-slate-400">${escapeHtml(s.description)}</div>` : ''}
          <div class="mt-2">${verificationBadge(s.verification_status)}</div>
        </div>
        <div class="flex-shrink-0 flex flex-col gap-2">
          <button class="ev-btn ev-btn-primary text-xs" data-service-id="${s.id}" data-action="view">View Steps</button>
          <button class="ev-btn ev-btn-secondary text-xs" data-service-id="${s.id}" data-action="save">Save</button>
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-action="view"]').forEach((btn) => {
    btn.addEventListener('click', () => openService(btn.dataset.serviceId));
  });
  container.querySelectorAll('[data-action="save"]').forEach((btn) => {
    btn.addEventListener('click', () => toggleSave(btn.dataset.serviceId));
  });
}

async function openService(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  $('#section-detail').classList.remove('hidden');
  $('#detail-title').textContent = svc.name;
  $('#section-detail').scrollIntoView({ behavior: 'smooth', block: 'start' });

  $('#steps-list').innerHTML = `<div class="ev-skeleton" style="height:3rem;margin-bottom:0.5rem;"></div>`;
  $('#docs-list').innerHTML = `<div class="ev-skeleton" style="height:3rem;"></div>`;
  $('#faqs-list').innerHTML = `<div class="ev-skeleton" style="height:3rem;"></div>`;
  $('#videos-list').innerHTML = `<div class="ev-skeleton" style="height:3rem;"></div>`;

  // Fetch all details in parallel
  const [steps, docs, faqs, videos] = await Promise.all([
    supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number', { ascending: true }),
    supabase.from('document_requirements').select('*').eq('service_id', serviceId).order('requirement_type', { ascending: true }),
    supabase.from('faqs').select('*').eq('service_id', serviceId).order('created_at', { ascending: true }),
    supabase.from('video_guides').select('*').eq('service_id', serviceId).eq('is_active', true).order('created_at', { ascending: true }),
  ]);

  renderSteps(steps.data || []);
  renderDocs(docs.data || []);
  renderFaqs(faqs.data || []);
  renderVideos(videos.data || []);
}

function renderSteps(steps) {
  const container = $('#steps-list');
  if (!steps.length) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No steps added yet</div></div>`;
    return;
  }
  container.innerHTML = steps.map((s) => `
    <div class="ev-step">
      <div class="ev-step-num">${s.step_number}</div>
      <div class="ev-step-body">
        <div class="ev-step-title">${escapeHtml(s.title)}</div>
        <div class="ev-step-desc">${escapeHtml(s.instructions)}</div>
      </div>
    </div>
  `).join('');
}

function renderDocs(docs) {
  const container = $('#docs-list');
  if (!docs.length) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No documents required</div></div>`;
    return;
  }
  container.innerHTML = docs.map((d) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 mb-2">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-medium text-sm">${escapeHtml(d.document_name)}</div>
          ${d.specification ? `<div class="text-xs text-slate-600 dark:text-slate-400 mt-1">${escapeHtml(d.specification)}</div>` : ''}
        </div>
        <span class="ev-badge ${d.requirement_type === 'mandatory' ? 'ev-badge-outdated' : d.requirement_type === 'conditional' ? 'ev-badge-review' : 'ev-badge-unverified'}">${escapeHtml(d.requirement_type)}</span>
      </div>
    </div>
  `).join('');
}

function renderFaqs(faqs) {
  const container = $('#faqs-list');
  if (!faqs.length) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No FAQs yet</div></div>`;
    return;
  }
  container.innerHTML = faqs.map((f) => `
    <details class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 mb-2">
      <summary class="cursor-pointer font-medium text-sm">${escapeHtml(f.question)}</summary>
      <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">${escapeHtml(f.answer)}</p>
    </details>
  `).join('');
}

function renderVideos(videos) {
  const container = $('#videos-list');
  if (!videos.length) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No videos yet</div></div>`;
    return;
  }
  container.innerHTML = videos.map((v) => `
    <div class="mb-4">
      <div class="aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
        <iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtube_video_id)}" title="${escapeHtml(v.title)}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      </div>
      <div class="mt-2 text-sm font-medium">${escapeHtml(v.title)}</div>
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
  if (!user) {
    showToast('info', 'Sign in required', 'Create a free account to save services.');
    return;
  }

  const isSaved = savedServiceIds.has(serviceId);

  if (isSaved) {
    const { error } = await supabase.from('user_saved_services').delete().eq('user_id', user.id).eq('service_id', serviceId);
    if (error) { showToast('error', 'Could not remove', error.message); return; }
    savedServiceIds.delete(serviceId);
    showToast('success', 'Removed from saved');
  } else {
    const { error } = await supabase.from('user_saved_services').insert({ user_id: user.id, service_id: serviceId });
    if (error) { showToast('error', 'Could not save', error.message); return; }
    savedServiceIds.add(serviceId);
    showToast('success', 'Saved to your dashboard');
  }

  document.querySelectorAll(`[data-action="save"][data-service-id="${serviceId}"]`).forEach((btn) => {
    btn.textContent = savedServiceIds.has(serviceId) ? 'Saved ✓' : 'Save';
  });
}

boot();

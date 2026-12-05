// ============================================================
// EduVerify Pakistan — Authority Page (Exact Link Fix)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { showToast, escapeHtml, verificationBadge } from '../ui.js';
import { getState } from '../state.js';
import { t } from '../translations.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(window.location.search);
const slug = params.get('slug');

let currentAuthority = null;
let currentServices = [];
let currentSteps = [];
let currentStepIndex = 0;
let currentPortalUrl = '';

// Colorful classes
const colorClasses = [
  { bg: 'bg-rose-500', hover: 'hover:bg-rose-600', text: 'text-white' },
  { bg: 'bg-emerald-500', hover: 'hover:bg-emerald-600', text: 'text-white' },
  { bg: 'bg-blue-500', hover: 'hover:bg-blue-600', text: 'text-white' },
  { bg: 'bg-amber-500', hover: 'hover:bg-amber-600', text: 'text-white' },
  { bg: 'bg-purple-500', hover: 'hover:bg-purple-600', text: 'text-white' },
  { bg: 'bg-teal-500', hover: 'hover:bg-teal-600', text: 'text-white' }
];

async function boot() {
  if (!slug) { window.location.href = 'index.html#authorities'; return; }
  mountHeader();
  await loadAuthority();
  if (!currentAuthority) return;
  await loadServices();
}

async function loadAuthority() {
  const { data, error } = await supabase.from('authorities').select('*').ilike('slug', slug).maybeSingle();
  if (error || !data) { $('#authority-header').innerHTML = `<div class="p-6 text-red-600 font-bold">Authority not found.</div>`; return; }
  
  currentAuthority = data;
  document.title = `${data.name} — EduVerify Pakistan`;

  $('#authority-header').innerHTML = `
    <div class="flex items-center gap-4">
      <div class="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 flex items-center justify-center text-lg font-black shadow-sm">
        ${escapeHtml(data.short_name || 'EDU').substring(0,3).toUpperCase()}
      </div>
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">${escapeHtml(data.name)}</h1>
        <div class="mt-1">${verificationBadge(data.verification_status)}</div>
      </div>
    </div>
  `;
}

async function loadServices() {
  const { data } = await supabase.from('academic_services').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true).order('name');
  const container = $('#services-list');
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No services available.</p>`; return; }

  currentServices = data;
  
  container.innerHTML = data.map((s, index) => {
    const color = colorClasses[index % colorClasses.length];
    return `
    <button class="w-full text-left ${color.bg} ${color.hover} p-5 rounded-2xl shadow-lg transition-transform hover:-translate-y-1 flex flex-col justify-between h-40" data-service-id="${s.id}" data-service-slug="${s.slug}">
      <div>
        <div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center mb-3">
          <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
        </div>
        <h3 class="text-lg font-bold text-white leading-tight">${escapeHtml(s.name)}</h3>
      </div>
      <div class="bg-white text-slate-900 text-center font-bold py-2 rounded-lg text-sm mt-3 w-full shadow-sm">
        APPLY
      </div>
    </button>
  `}).join('');

  container.querySelectorAll('[data-service-id]').forEach((btn) => {
    btn.addEventListener('click', () => initGuidedProcess(btn.dataset.serviceId, btn.dataset.serviceSlug));
  });
}

async function initGuidedProcess(serviceId, serviceSlug) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) { showToast('error', 'No Steps', 'Guide is being updated.'); return; }

  currentSteps = data;
  currentStepIndex = 0;
  const lang = getState().lang;

  // LOGIC: Find exact link from database, or fallback
  let exactLink = currentAuthority.website_url || '#';
  const { data: links } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id);
  
  if (links && links.length > 0) {
    // Try to find a link that matches the service slug (e.g., 'fbise-change-group')
    const matchedLink = links.find(l => l.url.includes(serviceSlug) || l.label.toLowerCase().includes(serviceSlug.replace(/-/g, ' ')));
    if (matchedLink) exactLink = matchedLink.url;
    else exactLink = links[0].url; // Fallback to first link if no match
  }

  $('#initial-state').classList.add('hidden');
  $('#active-guide').classList.remove('hidden');
  $('#active-guide').classList.add('flex');
  $('#guide-title').textContent = svc.name;
  
  $('#right-panel').innerHTML = `
    <div class="w-full h-full flex flex-col bg-white dark:bg-slate-900">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
        <span class="font-bold text-sm">${t('official_portal', lang)}</span>
        <a href="${exactLink}" target="_blank" class="ev-btn ev-btn-secondary text-xs py-1.5 px-3">Open in New Tab ↗</a>
      </div>
      <div class="flex-1 relative overflow-hidden bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center p-8 text-center">
        <div class="max-w-md">
          <div class="w-16 h-16 mx-auto bg-blue-100 dark:bg-blue-900/50 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
             <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          </div>
          <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Ready to Proceed</h3>
          <p class="text-sm text-slate-500 dark:text-slate-400 mb-6">For security, official portals cannot be embedded. Please open the portal in a new tab to continue.</p>
          <a href="${exactLink}" target="_blank" class="ev-btn ev-btn-primary w-full py-3 text-base shadow-lg shadow-blue-500/20">
            Open Official Portal
          </a>
        </div>
      </div>
    </div>
  `;

  renderGuideStep();
}

function renderGuideStep() {
  const content = $('#guide-content');
  const total = currentSteps.length;
  const step = currentSteps[currentStepIndex];
  const pct = Math.round(((currentStepIndex + 1) / total) * 100);
  const lang = getState().lang;

  $('#guide-percent').textContent = `${pct}%`;
  $('#guide-progress-bar').style.width = `${pct}%`;

  content.innerHTML = `
    <div class="animate-fade-in pb-10">
      <div class="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-md text-xs font-bold mb-4 uppercase tracking-wider">${t('step', lang)} ${step.step_number} ${t('of', lang)} ${total}</div>
      <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">${escapeHtml(step.title)}</h2>
      <div class="text-base text-slate-600 dark:text-slate-300 leading-relaxed space-y-4">
        <p>${escapeHtml(step.instructions).replace(/\n/g, '<br>')}</p>
      </div>

      <div class="mt-8 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl">
        <h4 class="text-sm font-bold text-amber-800 dark:text-amber-300 mb-2">${t('practical_action', lang)}</h4>
        <p class="text-sm text-amber-900 dark:text-amber-200 mb-3">${t('practical_desc', lang)}</p>
      </div>
      
      <div class="mt-8 flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
        ${currentStepIndex > 0 ? `<button id="btn-prev" class="ev-btn ev-btn-secondary">${t('back', lang)}</button>` : `<div></div>`}
        ${currentStepIndex < total - 1 
          ? `<button id="btn-next" class="ev-btn ev-btn-primary">${t('mark_done', lang)} →</button>`
          : `<button id="btn-finish" class="ev-btn ev-btn-primary bg-emerald-600 hover:bg-emerald-700">${t('finish', lang)} ✓</button>`
        }
      </div>
    </div>
  `;

  $('#btn-prev')?.addEventListener('click', () => { currentStepIndex--; renderGuideStep(); });
  $('#btn-next')?.addEventListener('click', () => { currentStepIndex++; renderGuideStep(); });
  $('#btn-finish')?.addEventListener('click', () => {
    showToast('success', 'Completed', 'You have finished the guided process.');
    window.location.reload();
  });
}

boot();

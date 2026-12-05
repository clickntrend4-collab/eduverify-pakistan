// ============================================================
// EduVerify Pakistan — Split Screen Guide (Final)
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
  const { data } = await supabase.from('academic_services').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true);
  const container = $('#services-list');
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No services available.</p>`; return; }

  currentServices = data;
  container.innerHTML = data.map((s) => `
    <button class="w-full text-left bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:shadow-md transition group" data-service-id="${s.id}">
      <h3 class="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 mb-1">${escapeHtml(s.name)}</h3>
      <p class="text-sm text-slate-500 dark:text-slate-400 mb-3">${escapeHtml(s.description || 'Step-by-step guide.')}</p>
      <div class="text-blue-600 text-sm font-semibold flex items-center gap-1">Start Guide <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg></div>
    </button>
  `).join('');

  container.querySelectorAll('[data-service-id]').forEach((btn) => {
    btn.addEventListener('click', () => initGuidedProcess(btn.dataset.serviceId));
  });

  // Get Portal Link
  const { data: links } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).limit(1);
  if (links && links.length > 0) currentPortalUrl = links[0].url;
  else currentPortalUrl = '#'; // Fallback
}

async function initGuidedProcess(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) { showToast('error', 'No Steps', 'Guide is being updated.'); return; }

  currentSteps = data;
  currentStepIndex = 0;
  const lang = getState().lang;

  $('#initial-state').classList.add('hidden');
  $('#active-guide').classList.remove('hidden');
  $('#active-guide').classList.add('flex');
  $('#guide-title').textContent = svc.name;
  
  // Right Panel: Iframe Setup
  $('#right-panel').innerHTML = `
    <div class="w-full h-full flex flex-col">
      <div class="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
        <span class="font-bold text-sm">${t('official_portal', lang)}</span>
        <a href="${currentPortalUrl}" target="_blank" class="text-xs font-semibold text-blue-600 hover:underline">Open in new tab ↗</a>
      </div>
      <div class="flex-1 relative bg-white">
        <iframe src="${currentPortalUrl}" class="absolute inset-0 w-full h-full border-0" title="Official Portal"></iframe>
        <!-- Agar iframe block ho to ye message dikhega -->
        <div id="iframe-blocked-msg" class="hidden absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-slate-900">
          <p class="text-sm text-slate-600 dark:text-slate-400 mb-4">This official website has blocked being embedded.</p>
          <a href="${currentPortalUrl}" target="_blank" class="ev-btn ev-btn-primary">Open Portal in New Tab</a>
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
        <p class="text-sm text-amber-900 dark:text-amber-200 mb-3">
          ${t('practical_desc', lang)}
        </p>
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

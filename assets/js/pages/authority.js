// ============================================================
// EduVerify Pakistan — Authority Page (Fixed)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { showToast, escapeHtml, verificationBadge } from '../ui.js';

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
  // Database se authority fetch karein
  const { data, error } = await supabase
    .from('authorities')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) {
    $('#authority-header').innerHTML = `
      <div class="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-xl">
        <h2 class="text-xl font-bold text-red-600 dark:text-red-400 mb-2">Authority not found</h2>
        <p class="text-red-800 dark:text-red-300">"${escapeHtml(slug)}" database mein mojood nahi hai. Please go back.</p>
        <a href="index.html#authorities" class="mt-4 inline-block text-sm font-semibold text-blue-700 hover:underline">← Go Back to Authorities</a>
      </div>
    `;
    return;
  }
  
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
  if (!data || data.length === 0) { 
    container.innerHTML = `<p class="text-slate-500">No services available. Admin has not added services yet.</p>`; 
    return; 
  }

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

  const { data: links } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).limit(1);
  if (links && links.length > 0) currentPortalUrl = links[0].url;
}

// ============================================================
// SPLIT SCREEN GUIDE
// ============================================================
async function initGuidedProcess(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) { showToast('error', 'No Steps', 'Guide is being updated.'); return; }

  currentSteps = data;
  currentStepIndex = 0;
  
  $('#initial-state').classList.add('hidden');
  $('#active-guide').classList.remove('hidden');
  $('#active-guide').classList.add('flex');
  $('#guide-title').textContent = svc.name;
  
  $('#right-panel').innerHTML = `
    <div class="text-center max-w-md w-full">
      <div class="w-20 h-20 mx-auto bg-blue-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-blue-500/30">
        <svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
      </div>
      <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-3">Official Portal</h2>
      <p class="text-slate-600 dark:text-slate-400 mb-8">
        Click below to open the official portal. Keep this guide open to follow steps.
      </p>
      <a href="${currentPortalUrl}" target="_blank" class="ev-btn ev-btn-primary w-full py-4 text-lg shadow-xl shadow-blue-500/20">
        Open Official Portal
      </a>
    </div>
  `;

  renderGuideStep();
}

function renderGuideStep() {
  const content = $('#guide-content');
  const total = currentSteps.length;
  const step = currentSteps[currentStepIndex];
  const pct = Math.round(((currentStepIndex + 1) / total) * 100);

  $('#guide-percent').textContent = `${pct}%`;
  $('#guide-progress-bar').style.width = `${pct}%`;

  content.innerHTML = `
    <div class="animate-fade-in pb-10">
      <div class="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-md text-xs font-bold mb-4 uppercase tracking-wider">Step ${step.step_number} of ${total}</div>
      <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">${escapeHtml(step.title)}</h2>
      <div class="text-base text-slate-600 dark:text-slate-300 leading-relaxed space-y-4">
        <p>${escapeHtml(step.instructions).replace(/\n/g, '<br>')}</p>
      </div>

      <div class="mt-8 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl">
        <h4 class="text-sm font-bold text-amber-800 dark:text-amber-300 mb-2">Practical Action Required</h4>
        <p class="text-sm text-amber-900 dark:text-amber-200 mb-3">
          Open the official portal on the right, do this step, then come back and click 'Next'.
        </p>
      </div>
      
      <div class="mt-8 flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
        ${currentStepIndex > 0 ? `<button id="btn-prev" class="ev-btn ev-btn-secondary">← Back</button>` : `<div></div>`}
        
        ${currentStepIndex < total - 1 
          ? `<button id="btn-next" class="ev-btn ev-btn-primary">Mark Done & Next →</button>`
          : `<button id="btn-finish" class="ev-btn ev-btn-primary bg-emerald-600 hover:bg-emerald-700">Finish Process ✓</button>`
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

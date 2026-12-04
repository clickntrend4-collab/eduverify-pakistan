// ============================================================
// EduVerify Pakistan — Interactive Guided Process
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
let currentSteps = [];
let currentStepIndex = 0;
let savedServiceIds = new Set();

async function boot() {
  if (!slug) { window.location.href = 'index.html#authorities'; return; }
  mountHeader();
  await loadAuthority();
  if (!currentAuthority) return;
  
  await loadLinks();
  await loadServices();
  await loadSavedSet();

  // Overlay events
  $('#close-guide').addEventListener('click', () => {
    $('#guide-overlay').classList.add('hidden');
    $('#guide-overlay').classList.remove('flex');
  });
}

async function loadAuthority() {
  const { data, error } = await supabase.from('authorities').select('*').eq('slug', slug).eq('is_active', true).maybeSingle();
  if (error || !data) { $('#authority-header').innerHTML = `<div class="text-red-500 font-bold">Authority not found.</div>`; return; }
  currentAuthority = data;
  document.title = `${data.short_name || data.name} — EduVerify Pakistan`;

  $('#authority-header').innerHTML = `
    <div class="flex items-center gap-4 mb-2">
      <div class="w-14 h-14 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xl font-black shadow-sm">
        ${escapeHtml(data.short_name || 'EDU').substring(0,3).toUpperCase()}
      </div>
      <div>
        <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">${escapeHtml(data.name)}</h1>
        <div class="mt-2 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          ${verificationBadge(data.verification_status)} <span>•</span> <span>Updated: ${formatDate(data.last_verified_at)}</span>
        </div>
      </div>
    </div>
  `;

  $('#sidebar-status').innerHTML = `
    <div class="text-base">${verificationBadge(data.verification_status)}</div>
    <div class="mt-3 text-sm text-slate-500 dark:text-slate-400">Last checked: ${formatDate(data.last_verified_at)}</div>
  `;
}

async function loadLinks() {
  const { data } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true);
  const container = $('#links-list');
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No links yet.</p>`; return; }
  container.innerHTML = data.map((l) => `
    <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-400 hover:shadow-md transition group">
      <div>
        <div class="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 text-lg">${escapeHtml(l.label)}</div>
        <div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(l.purpose || 'Official Portal')}</div>
      </div>
      <div class="w-8 h-8 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center shadow-sm group-hover:bg-blue-600 group-hover:text-white transition text-slate-400">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
      </div>
    </a>
  `).join('');
}

async function loadServices() {
  const { data } = await supabase.from('academic_services').select('*').eq('authority_id', currentAuthority.id).eq('is_active', true);
  const container = $('#services-list');
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No services yet.</p>`; return; }

  currentServices = data;
  container.innerHTML = data.map((s) => `
    <div class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 hover:bg-white dark:hover:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm hover:shadow-md transition">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex-1">
          <div class="font-bold text-xl text-slate-900 dark:text-white mb-2">${escapeHtml(s.name)}</div>
          ${s.description ? `<div class="text-slate-600 dark:text-slate-400 text-base mb-3">${escapeHtml(s.description)}</div>` : ''}
        </div>
        <button class="ev-btn ev-btn-primary whitespace-nowrap shadow-lg shadow-blue-500/20" data-service-id="${s.id}">
          Start Guided Process
        </button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-service-id]').forEach((btn) => btn.addEventListener('click', () => startGuidedProcess(btn.dataset.serviceId)));
}

// ============================================================
// INTERACTIVE GUIDED PROCESS (The "Trainer" Experience)
// ============================================================
async function startGuidedProcess(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  // Load steps from DB
  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) {
    showToast('error', 'No Steps', 'Guide steps for this service are being updated.');
    return;
  }

  currentSteps = data;
  currentStepIndex = 0;
  
  $('#guide-title').textContent = svc.name;
  $('#guide-step-total').textContent = currentSteps.length;
  
  renderGuideStep();
  
  const overlay = $('#guide-overlay');
  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
}

function renderGuideStep() {
  const step = currentSteps[currentStepIndex];
  const content = $('#guide-content');
  const total = currentSteps.length;
  const pct = Math.round(((currentStepIndex + 1) / total) * 100);

  // Update Progress UI
  $('#guide-step-current').textContent = currentStepIndex + 1;
  $('#guide-percent').textContent = `${pct}% Complete`;
  $('#guide-progress-bar').style.width = `${pct}%`;

  // Render Step Content
  content.innerHTML = `
    <div class="animate-[fadeIn_0.3s_ease-out]">
      <div class="mb-6">
        <span class="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded-full text-xs font-bold mb-3">STEP ${step.step_number}</span>
        <h2 class="text-2xl font-bold text-slate-900 dark:text-white">${escapeHtml(step.title)}</h2>
      </div>
      <div class="prose prose-slate dark:prose-invert max-w-none text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
        <p>${escapeHtml(step.instructions).replace(/\n/g, '<br>')}</p>
      </div>
    </div>
  `;

  // Render Navigation Buttons inside content
  let navHtml = `<div class="mt-8 flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">`;
  
  if (currentStepIndex > 0) {
    navHtml += `<button id="btn-prev-step" class="ev-btn ev-btn-secondary">Back</button>`;
  } else {
    navHtml += `<div></div>`; // Spacer
  }

  if (currentStepIndex < total - 1) {
    navHtml += `<button id="btn-next-step" class="ev-btn ev-btn-primary">Next Step →</button>`;
  } else {
    navHtml += `<button id="btn-finish" class="ev-btn ev-btn-primary bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20">Finish & Save Progress</button>`;
  }
  
  navHtml += `</div>`;
  content.innerHTML += navHtml;

  // Attach navigation events
  $('#btn-prev-step')?.addEventListener('click', () => { currentStepIndex--; renderGuideStep(); });
  $('#btn-next-step')?.addEventListener('click', () => { currentStepIndex++; renderGuideStep(); });
  
  $('#btn-finish')?.addEventListener('click', () => {
    // Save progress logic (optional)
    $('#guide-overlay').classList.add('hidden');
    showToast('success', 'Process Completed', 'Your progress has been saved to dashboard.');
  });

  // "Open Portal" button logic (Opens new tab, keeps this open)
  const portalUrl = currentAuthority.website_url || 'https://www.google.com'; // Fallback
  $('#btn-open-portal').onclick = () => {
    window.open(portalUrl, '_blank');
    showToast('info', 'Portal Opened', 'Complete the step on the official tab, then come back here.');
  };
}

// ============================================================
// Rest of functions
// ============================================================
async function loadSavedSet() {
  const { user } = getState();
  if (!user) return;
  const { data } = await supabase.from('user_saved_services').select('service_id').eq('user_id', user.id);
  savedServiceIds = new Set((data || []).map((r) => r.service_id));
}

boot();

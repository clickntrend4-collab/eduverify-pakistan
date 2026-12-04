// ============================================================
// EduVerify Pakistan — Practical Guided Process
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
let currentStepIndex = -1;
let currentPortalUrl = '';

async function boot() {
  if (!slug) { window.location.href = 'index.html#authorities'; return; }
  mountHeader();
  await loadAuthority();
  if (!currentAuthority) return;
  await loadServices();

  $('#close-guide').addEventListener('click', closeGuide);
}

async function loadAuthority() {
  const { data } = await supabase.from('authorities').select('*').eq('slug', slug).maybeSingle();
  if (!data) { $('#authority-header').innerHTML = `<div class="text-red-500 font-bold">Authority not found.</div>`; return; }
  
  currentAuthority = data;
  document.title = `${data.name} — EduVerify Pakistan`;

  $('#authority-header').innerHTML = `
    <div class="flex items-center gap-4">
      <div class="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 flex items-center justify-center text-lg font-black shadow-sm">
        ${escapeHtml(data.short_name || 'EDU').substring(0,3).toUpperCase()}
      </div>
      <div>
        <h1 class="text-3xl font-bold text-slate-900 dark:text-white">${escapeHtml(data.name)}</h1>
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
    <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
      <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">${escapeHtml(s.name)}</h3>
      <p class="text-slate-600 dark:text-slate-400 text-sm mb-6">${escapeHtml(s.description || 'Get step-by-step help for this process.')}</p>
      <button class="ev-btn ev-btn-primary w-full shadow-lg shadow-blue-500/20" data-service-id="${s.id}">
        Start Practical Guide
      </button>
    </div>
  `).join('');

  container.querySelectorAll('[data-service-id]').forEach((btn) => {
    btn.addEventListener('click', () => initGuidedProcess(btn.dataset.serviceId));
  });

  // Fetch portal link for this authority
  const { data: links } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).limit(1);
  if (links && links.length > 0) currentPortalUrl = links[0].url;
}

// ============================================================
// GUIDED PROCESS
// ============================================================
async function initGuidedProcess(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) { showToast('error', 'No Steps', 'Guide is being updated.'); return; }

  currentSteps = data;
  currentStepIndex = -1;
  
  $('#guide-title').textContent = svc.name;
  $('#guide-step-total').textContent = currentSteps.length + 1;
  
  renderGuideStep();

  $('#guide-overlay').classList.remove('hidden');
  $('#guide-overlay').classList.add('flex');
}

function closeGuide() {
  $('#guide-overlay').classList.add('hidden');
  $('#guide-overlay').classList.remove('flex');
}

function renderGuideStep() {
  const content = $('#guide-content');
  const total = currentSteps.length + 1;

  // --- STEP 0: CONFIRMATION ---
  if (currentStepIndex === -1) {
    $('#guide-step-current').textContent = '1';
    $('#guide-percent').textContent = '0%';
    $('#guide-progress-bar').style.width = '0%';

    content.innerHTML = `
      <div class="text-center py-6">
        <div class="w-16 h-16 mx-auto bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 mb-4">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        </div>
        <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-3">Confirm Your Goal</h2>
        <p class="text-slate-600 dark:text-slate-400 mb-8 max-w-sm mx-auto text-base">
          Before we begin, please confirm what you need help with:
        </p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <button id="btn-go-verify" class="ev-btn ev-btn-secondary flex-1 py-3">I need Verification</button>
          <button id="btn-go-attest" class="ev-btn ev-btn-primary flex-1 py-3">I need Attestation</button>
        </div>
      </div>
    `;

    $('#btn-go-verify')?.addEventListener('click', () => { currentStepIndex = 0; renderGuideStep(); });
    $('#btn-go-attest')?.addEventListener('click', () => { currentStepIndex = 0; renderGuideStep(); });
    $('#btn-open-portal').style.display = 'none';
    return;
  }

  // --- ACTUAL STEPS (PRACTICAL) ---
  $('#btn-open-portal').style.display = 'flex';
  const step = currentSteps[currentStepIndex];
  const displayStepNum = currentStepIndex + 2;
  const pct = Math.round((displayStepNum / total) * 100);

  $('#guide-step-current').textContent = displayStepNum;
  $('#guide-percent').textContent = `${pct}%`;
  $('#guide-progress-bar').style.width = `${pct}%`;

  content.innerHTML = `
    <div class="animate-fade-in flex flex-col h-full">
      <div class="flex-1">
        <div class="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-md text-xs font-bold mb-4 uppercase tracking-wider">Action Required</div>
        <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">${escapeHtml(step.title)}</h2>
        <div class="text-base text-slate-600 dark:text-slate-300 leading-relaxed space-y-4">
          <p>${escapeHtml(step.instructions).replace(/\n/g, '<br>')}</p>
        </div>

        <!-- PRACTICAL ACTION BOX -->
        <div class="mt-6 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl">
          <h4 class="text-sm font-bold text-amber-800 dark:text-amber-300 mb-2 flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            Practical Action
          </h4>
          <p class="text-sm text-amber-900 dark:text-amber-200 mb-4">
            Click the button below to open the official portal. Complete the form there, then come back here.
          </p>
          <a href="${currentPortalUrl}" target="_blank" class="ev-btn ev-btn-primary w-full bg-amber-600 hover:bg-amber-700">
            Open Official Portal for this Step
          </a>
        </div>
      </div>
      
      <div class="mt-8 flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
        ${currentStepIndex > 0 ? `<button id="btn-prev" class="ev-btn ev-btn-secondary">← Back</button>` : `<div></div>`}
        ${currentStepIndex < currentSteps.length - 1 
          ? `<button id="btn-next" class="ev-btn ev-btn-primary">Mark as Done & Next →</button>`
          : `<button id="btn-finish" class="ev-btn ev-btn-primary bg-emerald-600 hover:bg-emerald-700">Finish Process ✓</button>`
        }
      </div>
    </div>
  `;

  $('#btn-prev')?.addEventListener('click', () => { currentStepIndex--; renderGuideStep(); });
  $('#btn-next')?.addEventListener('click', () => { currentStepIndex++; renderGuideStep(); });
  $('#btn-finish')?.addEventListener('click', () => {
    closeGuide();
    showToast('success', 'Completed', 'You have finished the guided process.');
  });

  $('#btn-open-portal').onclick = () => {
    window.open(currentPortalUrl, '_blank');
    showToast('info', 'Opened Portal', 'Please complete the step on the new tab, then return here.');
  };
}

boot();

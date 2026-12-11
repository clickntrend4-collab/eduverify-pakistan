// ============================================================
// EduVerify Pakistan — Authority Page (Progress Saved)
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
let currentServiceId = null;
let isFocusMode = false;

const colorClasses = [
  { bg: 'bg-rose-500', hover: 'hover:bg-rose-600' },
  { bg: 'bg-emerald-500', hover: 'hover:bg-emerald-600' },
  { bg: 'bg-blue-500', hover: 'hover:bg-blue-600' },
  { bg: 'bg-amber-500', hover: 'hover:bg-amber-600' },
  { bg: 'bg-purple-500', hover: 'hover:bg-purple-600' },
  { bg: 'bg-teal-500', hover: 'hover:bg-teal-600' }
];

async function boot() {
  // Security Guard
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    showToast('info', 'Login Required', 'Please sign in to access guided processes.');
    const redirect = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `auth.html?redirect=${redirect}`;
    return;
  }

  if (!slug) { window.location.href = 'index.html#authorities'; return; }
  mountHeader();
  
  if (params.get('focus') === 'true') toggleFocusMode(true);
  $('#btn-fullscreen')?.addEventListener('click', () => toggleFocusMode(!isFocusMode));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isFocusMode) toggleFocusMode(false); });

  await loadAuthority();
  if (!currentAuthority) return;
  await loadServices();
}

function toggleFocusMode(enable) {
  isFocusMode = enable;
  const header = $('#ev-header');
  if (enable) {
    header.style.display = 'none';
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('focus', 'true');
    window.history.pushState({}, '', newUrl);
  } else {
    header.style.display = 'block';
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.delete('focus');
    window.history.pushState({}, '', newUrl);
  }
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
    <button class="w-full text-left ${color.bg} ${color.hover} p-5 rounded-2xl shadow-lg transition-transform hover:-translate-y-1 flex flex-col justify-between h-40" data-service-id="${s.id}">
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
    btn.addEventListener('click', () => initGuidedProcess(btn.dataset.serviceId));
  });

  const { data: links } = await supabase.from('official_links').select('*').eq('authority_id', currentAuthority.id).limit(1);
  currentPortalUrl = links?.[0]?.url || currentAuthority.website_url || 'https://google.com';
}

async function initGuidedProcess(serviceId) {
  const svc = currentServices.find((s) => s.id === serviceId);
  if (!svc) return;

  currentServiceId = serviceId;

  const { data } = await supabase.from('procedure_steps').select('*').eq('service_id', serviceId).order('step_number');
  if (!data || data.length === 0) { showToast('error', 'No Steps', 'Guide is being updated.'); return; }

  currentSteps = data;
  currentStepIndex = 0;

  // Load saved progress from database
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: progressData } = await supabase.from('user_progress').select('current_step').eq('user_id', user.id).eq('service_id', serviceId).maybeSingle();
    if (progressData) currentStepIndex = progressData.current_step;
  }

  $('#initial-state').classList.add('hidden');
  $('#active-guide').classList.remove('hidden');
  $('#active-guide').classList.add('flex');
  $('#guide-title').textContent = svc.name;
  
  $('#default-right-view').classList.add('hidden');
  $('#iframe-container').classList.remove('hidden');
  
  $('#iframe-external-link').href = currentPortalUrl;
  $('#blocked-external-link').href = currentPortalUrl;

  const iframe = $('#official-iframe');
  iframe.src = currentPortalUrl;
  iframe.onload = () => $('#iframe-blocked-overlay').classList.add('hidden');
  iframe.onerror = () => $('#iframe-blocked-overlay').classList.remove('hidden');

  setTimeout(() => {
    try {
      if (!iframe.contentWindow || !iframe.contentWindow.document || iframe.contentWindow.document.body.innerHTML === '') {
        $('#iframe-blocked-overlay').classList.remove('hidden');
      }
    } catch (e) {}
  }, 3000);

  renderGuideStep();
}

async function renderGuideStep() {
  const content = $('#guide-content');
  const total = currentSteps.length;
  const step = currentSteps[currentStepIndex];
  const pct = Math.round(((currentStepIndex + 1) / total) * 100);
  const lang = getState().lang;

  // Save progress to database
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await supabase.from('user_progress').upsert({
      user_id: user.id,
      service_id: currentServiceId,
      current_step: currentStepIndex,
      is_completed: currentStepIndex === total - 1,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,service_id' });
  }

  $('#guide-percent').textContent = `${pct}%`;
  $('#guide-progress-bar').style.width = `${pct}%`;

  content.innerHTML = `
    <div class="animate-fade-in pb-10">
      <div class="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-md text-xs font-bold mb-4 uppercase tracking-wider">${t('step', lang)} ${step.step_number} ${t('of', lang)} ${total}</div>
      <h2 class="text-2xl font-bold mb-4">${escapeHtml(step.title)}</h2>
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

// Print Guide
$('#btn-print')?.addEventListener('click', () => { window.print(); });

boot();

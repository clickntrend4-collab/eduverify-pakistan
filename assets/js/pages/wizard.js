// ============================================================
// EduVerify Pakistan — Smart Process Finder Wizard
// ============================================================

import { mountHeader } from '../components/header.js';
import { escapeHtml } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

const TOTAL_STEPS = 3;
let currentStep = 1;
const answers = {
  education: null,
  board: null,
  purpose: null,
};

function boot() {
  mountHeader();

  document.querySelectorAll('.wizard-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      const value = btn.dataset.value;
      answers[key] = value;

      // Visual selection
      btn.parentElement.querySelectorAll('.wizard-card').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');

      $('#btn-next').disabled = false;
    });
  });

  $('#btn-next').addEventListener('click', next);
  $('#btn-prev').addEventListener('click', prev);
  $('#btn-restart').addEventListener('click', restart);

  renderStep();
}

function renderStep() {
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const el = document.getElementById(`step-${i}`);
    if (el) el.classList.toggle('hidden', i !== currentStep);
  }

  $('#result-screen').classList.add('hidden');
  $('#nav-buttons').classList.remove('hidden');

  $('#current-step').textContent = String(currentStep);
  const pct = Math.round((currentStep / TOTAL_STEPS) * 100);
  $('#progress-bar').style.width = `${pct}%`;
  $('#progress-percent').textContent = `${pct}%`;

  $('#btn-prev').disabled = currentStep === 1;

  const currentKey = ['education', 'board', 'purpose'][currentStep - 1];
  $('#btn-next').disabled = !answers[currentKey];

  const selected = answers[currentKey];
  if (selected) {
    document.querySelectorAll(`#step-${currentStep} .wizard-card`).forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.value === selected);
    });
  }
}

function next() {
  if (currentStep < TOTAL_STEPS) {
    currentStep++;
    renderStep();
  } else {
    showResult();
  }
}

function prev() {
  if (currentStep > 1) {
    currentStep--;
    renderStep();
  }
}

function restart() {
  currentStep = 1;
  Object.keys(answers).forEach((k) => (answers[k] = null));
  document.querySelectorAll('.wizard-card').forEach((b) => b.classList.remove('selected'));
  renderStep();
}

function showResult() {
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    document.getElementById(`step-${i}`)?.classList.add('hidden');
  }
  $('#nav-buttons').classList.add('hidden');
  $('#result-screen').classList.remove('hidden');

  const roadmap = buildRoadmap(answers);
  const list = $('#roadmap-list');

  list.innerHTML = roadmap.map((step, idx) => `
    <div class="flex items-start gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
      <div class="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center flex-shrink-0">${idx + 1}</div>
      <div class="flex-1">
        <div class="font-bold text-lg">${escapeHtml(step.title)}</div>
        <div class="text-sm text-slate-600 dark:text-slate-400 mt-1">${escapeHtml(step.desc)}</div>
        ${step.link ? `<a href="${step.link}" class="mt-3 inline-block px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800">Start Guide →</a>` : ''}
      </div>
    </div>
  `).join('');

  $('#progress-bar').style.width = '100%';
  $('#progress-percent').textContent = '100%';
  $('#current-step').textContent = '3';
}

function buildRoadmap(a) {
  const steps = [];
  const isBoard = a.education === 'matric' || a.education === 'inter';

  // 1. Board Verification
  if (isBoard) {
    if (a.board === 'fbise') {
      steps.push({ title: 'FBISE — Board Verification', desc: 'Get your certificate verified from FBISE. This is required before IBCC.', link: 'authority.html?slug=fbise' });
    } else if (a.board === 'bise-mirpur-ajk') {
      steps.push({ title: 'BISE Mirpur AJK — Board Verification', desc: 'Get your certificate verified from BISE Mirpur. Required before IBCC.', link: 'authority.html?slug=bise-mirpur-ajk' });
    } else {
      steps.push({ title: 'Provincial Board — Verification', desc: 'Visit your respective board (Lahore, Karachi, etc.) to verify your documents first.', link: null });
    }
  }

  // 2. IBCC Attestation
  if (a.purpose === 'attestation' && isBoard) {
    steps.push({ title: 'IBCC — Certificate Attestation', desc: 'After board verification, apply on IBCC portal for attestation.', link: 'authority.html?slug=ibcc' });
  }

  // 3. HEC Degree
  if (a.education === 'bachelors' || a.education === 'masters' || a.board === 'hec') {
    steps.push({ title: 'HEC — Degree Attestation', desc: 'Apply for HEC attestation via e-services portal.', link: 'authority.html?slug=hec' });
  }

  // 4. Equivalence
  if (a.purpose === 'equivalence') {
    steps.push({ title: 'HEC — Foreign Equivalence', desc: 'Apply for equivalence of your foreign qualification.', link: 'authority.html?slug=hec' });
  }

  if (steps.length === 0) {
    steps.push({ title: 'Browse Authorities', desc: 'We could not determine an exact match. Please explore the authorities page.', link: 'index.html#authorities' });
  }

  return steps;
}

boot();

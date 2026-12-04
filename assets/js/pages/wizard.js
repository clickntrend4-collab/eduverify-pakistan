// ============================================================
// EduVerify Pakistan — Smart Process Finder Wizard (Upgraded)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { escapeHtml, showToast } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

const TOTAL_STEPS = 4;
let currentStep = 1;
const answers = {
  education_level: null,
  issuing_board: null,
  document_type: null,
  purpose: null,
};

let dbAuthorities = [];

async function boot() {
  mountHeader();

  // Load authorities from database to show real names
  const { data } = await supabase.from('authorities').select('id, slug, name, short_name').eq('is_active', true);
  if (data) dbAuthorities = data;

  document.querySelectorAll('.wizard-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      const value = btn.dataset.value;
      answers[key] = value;

      // Visual selection
      btn.parentElement.querySelectorAll('.wizard-option').forEach((b) => b.classList.remove('selected'));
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

  $('#wizard-result').classList.add('hidden');
  $('#wizard-nav').classList.remove('hidden');

  $('#current-step').textContent = String(currentStep);
  const pct = Math.round((currentStep / TOTAL_STEPS) * 100);
  $('#progress-bar').style.width = `${pct}%`;
  $('#progress-percent').textContent = `${pct}%`;

  $('#btn-prev').disabled = currentStep === 1;

  // Next enabled only if current step has an answer
  const currentKey = ['education_level', 'issuing_board', 'document_type', 'purpose'][currentStep - 1];
  $('#btn-next').disabled = !answers[currentKey];

  // Restore selection
  const selected = answers[currentKey];
  if (selected) {
    document.querySelectorAll(`#step-${currentStep} .wizard-option`).forEach((btn) => {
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
  document.querySelectorAll('.wizard-option').forEach((b) => b.classList.remove('selected'));
  renderStep();
}

function showResult() {
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    document.getElementById(`step-${i}`)?.classList.add('hidden');
  }
  $('#wizard-nav').classList.add('hidden');
  $('#wizard-result').classList.remove('hidden');

  const roadmap = buildRoadmap(answers);
  const list = $('#result-list');

  list.innerHTML = roadmap.map((step, idx) => `
    <div class="ev-step">
      <div class="ev-step-num">${idx + 1}</div>
      <div class="ev-step-body">
        <div class="ev-step-title">${escapeHtml(step.title)}</div>
        <div class="ev-step-desc">${escapeHtml(step.desc)}</div>
        ${step.slug ? `<a href="authority.html?slug=${encodeURIComponent(step.slug)}" class="mt-2 inline-block text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline">Open ${escapeHtml(step.title)} →</a>` : ''}
      </div>
    </div>
  `).join('');

  $('#progress-bar').style.width = '100%';
  $('#progress-percent').textContent = '100%';
  $('#current-step').textContent = '4';
}

function buildRoadmap(a) {
  const steps = [];

  // 1. Board verification (if matric/inter from a board)
  const isBoardLevel = a.education_level === 'matric' || a.education_level === 'inter';
  if (isBoardLevel && a.issuing_board) {
    if (a.issuing_board === 'fbise') {
      steps.push({
        title: 'FBISE — Board Verification',
        desc: 'Get your certificate/DMC verified at FBISE first. This is a prerequisite for IBCC attestation.',
        slug: 'fbise',
      });
    } else if (a.issuing_board === 'bise-mirpur-ajk') {
      steps.push({
        title: 'BISE Mirpur AJK — Board Verification',
        desc: 'Get your certificate/DMC verified at BISE Mirpur AJK first. This is a prerequisite for IBCC attestation.',
        slug: 'bise-mirpur-ajk',
      });
    } else {
      steps.push({
        title: 'Your Provincial Board — Board Verification',
        desc: 'Get your certificate/DMC verified at your issuing board first (e.g. BISE Lahore, Karachi, etc). This is a prerequisite for IBCC attestation.',
        slug: null,
      });
    }
  }

  // 2. IBCC attestation (if certificate / both)
  if (isBoardLevel && a.issuing_board !== 'hec') {
    steps.push({
      title: 'IBCC — Certificate Attestation',
      desc: 'After board verification, IBCC attests your SSC/HSSC certificate. This is required for foreign study/work.',
      slug: 'ibcc',
    });
  }

  // 3. HEC attestation (if degree / university)
  if (a.education_level === 'bachelors' || a.education_level === 'masters' || a.issuing_board === 'hec' || a.document_type === 'degree' || a.document_type === 'both') {
    steps.push({
      title: 'HEC — Degree Attestation',
      desc: 'Get your degree and transcript attested at HEC. Required for foreign study/work and many local jobs.',
      slug: 'hec',
    });
  }

  // 4. Equivalence if foreign study/purpose
  if (a.purpose === 'foreign_study' || a.purpose === 'equivalence') {
    steps.push({
      title: 'HEC — Foreign Degree Equivalence',
      desc: 'If you studied abroad and need equivalence, HEC handles foreign degree equivalence.',
      slug: 'hec',
    });
  }

  if (steps.length === 0) {
    steps.push({
      title: 'Browse Authorities',
      desc: 'We could not determine a precise roadmap from your answers. Please explore the authorities to find your exact process.',
      slug: null,
    });
  }

  return steps;
}

boot();

// ============================================================
// EduVerify Pakistan — Document Readiness Checker
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { escapeHtml } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

let currentServiceSlug = 'ibcc';
let documents = [];
let savedState = JSON.parse(localStorage.getItem('ev_doc_checklist') || '{}');

async function boot() {
  mountHeader();
  
  $('#service-select').value = currentServiceSlug;
  $('#service-select').addEventListener('change', (e) => {
    currentServiceSlug = e.target.value;
    loadChecklist();
  });
  
  $('#reset-btn').addEventListener('click', resetChecklist);
  
  await loadChecklist();
}

async function loadChecklist() {
  const container = $('#checklist-container');
  container.innerHTML = `<div class="animate-pulse h-16 bg-slate-200 dark:bg-slate-800 rounded-xl mb-3"></div><div class="animate-pulse h-16 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>`;

  // Get Authority ID
  const { data: authData } = await supabase.from('authorities').select('id').eq('slug', currentServiceSlug).maybeSingle();
  if (!authData) return;

  // Get Services for this authority
  const { data: services } = await supabase.from('academic_services').select('id').eq('authority_id', authData.id);
  if (!services || services.length === 0) return;
  
  const serviceIds = services.map(s => s.id);

  // Get Documents for these services
  const { data: docs } = await supabase.from('document_requirements').select('*').in('service_id', serviceIds);

  if (!docs || docs.length === 0) {
    container.innerHTML = `<p class="text-slate-500">No documents found for this process.</p>`;
    return;
  }

  documents = docs;
  renderChecklist();
}

function renderChecklist() {
  const container = $('#checklist-container');
  
  // Get saved state for current slug
  const currentSaved = savedState[currentServiceSlug] || {};

  container.innerHTML = documents.map((doc) => {
    const isChecked = currentSaved[doc.id] || false;
    return `
      <label class="flex items-start gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-500 transition shadow-sm">
        <input type="checkbox" class="mt-1 w-5 h-5 text-blue-600 rounded doc-checkbox" data-id="${doc.id}" ${isChecked ? 'checked' : ''}>
        <div>
          <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(doc.document_name)}</div>
          ${doc.specification ? `<div class="text-sm text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(doc.specification)}</div>` : ''}
          <div class="mt-2">
            <span class="text-xs font-bold px-2 py-1 rounded-md ${doc.requirement_type === 'mandatory' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}">${escapeHtml(doc.requirement_type)}</span>
          </div>
        </div>
      </label>
    `;
  }).join('');

  // Attach events
  const checkboxes = container.querySelectorAll('.doc-checkbox');
  checkboxes.forEach(cb => {
    cb.addEventListener('change', (e) => {
      if (!savedState[currentServiceSlug]) savedState[currentServiceSlug] = {};
      savedState[currentServiceSlug][e.target.dataset.id] = e.target.checked;
      
      localStorage.setItem('ev_doc_checklist', JSON.stringify(savedState));
      updateProgress();
    });
  });

  updateProgress();
}

function updateProgress() {
  const checkboxes = document.querySelectorAll('.doc-checkbox');
  if (checkboxes.length === 0) return;

  const checked = Array.from(checkboxes).filter(c => c.checked).length;
  const total = checkboxes.length;
  const pct = Math.round((checked / total) * 100);

  $('#progress-bar').style.width = `${pct}%`;
  $('#progress-text').textContent = `${pct}%`;

  const msg = $('#progress-message');
  if (pct === 100) {
    msg.textContent = "All documents ready! You can proceed to the official portal.";
    msg.className = "text-sm text-emerald-600 font-medium mb-4";
  } else if (pct > 50) {
    msg.textContent = "Good progress! Just a few more documents to go.";
    msg.className = "text-sm text-blue-600 font-medium mb-4";
  } else {
    msg.textContent = "Gather your documents based on the checklist.";
    msg.className = "text-sm text-slate-600 dark:text-slate-400 mb-4";
  }
}

function resetChecklist() {
  if (!confirm('Are you sure you want to reset the checklist for this process?')) return;
  savedState[currentServiceSlug] = {};
  localStorage.setItem('ev_doc_checklist', JSON.stringify(savedState));
  renderChecklist();
}

boot();

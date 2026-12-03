// ============================================================
// EduVerify Pakistan — DFY Request Page
// ============================================================

import { mountHeader } from '../components/header.js';
import { requireAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  const user = await requireAuth();
  if (!user) return;

  mountHeader();
  await loadServices();
  await loadMyRequests();

  $('#dfy-form').addEventListener('submit', handleSubmit);
}

async function loadServices() {
  const select = $('#service-select');
  const { data, error } = await supabase
    .from('academic_services')
    .select('id, name, authority:authorities(name, short_name)')
    .eq('is_active', true)
    .order('name');

  if (error || !data) {
    select.innerHTML = '<option value="">Could not load services</option>';
    return;
  }

  select.innerHTML = '<option value="">Select a service…</option>' +
    data.map((s) => `<option value="${s.id}">${escapeHtml(s.authority?.short_name || s.authority?.name || '')} — ${escapeHtml(s.name)}</option>`).join('');
}

async function handleSubmit(e) {
  e.preventDefault();

  const { user } = getState();
  if (!user) return;

  // Reset errors
  document.querySelectorAll('.ev-error-text').forEach((n) => (n.textContent = ''));

  const serviceId = $('#service-select').value;
  const complexity = document.querySelector('input[name="complexity"]:checked')?.value || 'standard';
  const message = $('#user-message').value.trim();
  const consent = $('#consent').checked;

  let hasError = false;
  if (!serviceId) {
    document.querySelector('[data-error-for="service-select"]').textContent = 'Please select a service.';
    hasError = true;
  }
  if (!consent) {
    document.querySelector('[data-error-for="consent"]').textContent = 'You must give consent to continue.';
    hasError = true;
  }
  if (hasError) return;

  const btn = $('#btn-submit');
  btn.disabled = true;
  btn.textContent = 'Submitting…';

  const { error } = await supabase.from('service_requests').insert({
    user_id: user.id,
    service_id: serviceId,
    complexity_level: complexity,
    user_message: message,
    consent_given: true,
    consent_given_at: new Date().toISOString(),
    status: 'Pending',
  });

  btn.disabled = false;
  btn.textContent = 'Submit Request';

  if (error) {
    showToast('error', 'Could not submit', error.message);
    return;
  }

  showToast('success', 'Request submitted', 'Our team will review it shortly.');
  $('#dfy-form').reset();
  await loadMyRequests();
}

async function loadMyRequests() {
  const { user } = getState();
  const container = $('#my-requests');
  if (!user) return;

  const { data, error } = await supabase
    .from('service_requests')
    .select('id, status, complexity_level, quoted_amount_pkr, created_at, service:academic_services(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">Could not load</div><div class="ev-empty-desc">${escapeHtml(error.message)}</div></div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No requests yet</div><div class="ev-empty-desc">Submit your first request above.</div></div>`;
    return;
  }

  container.innerHTML = data.map((r) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mb-3">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-semibold">${escapeHtml(r.service?.name || 'Service')}</div>
          <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ${formatDate(r.created_at)} · ${escapeHtml(r.complexity_level)}
            ${r.quoted_amount_pkr ? ` · Quoted: PKR ${Number(r.quoted_amount_pkr).toLocaleString()}` : ''}
          </div>
        </div>
        <span class="ev-badge ev-badge-review">${escapeHtml(r.status)}</span>
      </div>
      ${r.status === 'Quoted' || r.status === 'Awaiting User Approval' ? `
        <a href="payment.html?request=${r.id}" class="mt-3 inline-block ev-btn ev-btn-primary text-xs">View & Pay</a>
      ` : ''}
    </div>
  `).join('');
}

boot();

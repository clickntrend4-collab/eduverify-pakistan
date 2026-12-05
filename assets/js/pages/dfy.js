// ============================================================
// EduVerify Pakistan — DFY Request Logic (Fixed)
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  mountHeader();
  
  // Note: requireAuth hata diya hai taake baghair login ke form dikhe
  await loadServices();
  
  // Agar user login hai to requests load karein
  const { user } = getState();
  if (user) {
    await loadMyRequests();
  }

  $('#dfy-form').addEventListener('submit', handleSubmit);
}

async function loadServices() {
  const select = $('#service-select');
  // Bina login ke bhi data fetch karne ki koshish karein (RLS policy chahiye)
  const { data, error } = await supabase
    .from('academic_services')
    .select('id, name, authority:authorities(short_name)')
    .eq('is_active', true)
    .order('name');

  if (error) {
    select.innerHTML = '<option value="">Database error. Please refresh.</option>';
    return;
  }

  if (!data || data.length === 0) {
    select.innerHTML = '<option value="">No services found in database.</option>';
    return;
  }

  select.innerHTML = '<option value="">Select a service…</option>' +
    data.map((s) => `<option value="${s.id}">${escapeHtml(s.authority?.short_name || '')} — ${escapeHtml(s.name)}</option>`).join('');
}

async function handleSubmit(e) {
  e.preventDefault();
  const { user } = getState();
  
  if (!user) {
    showToast('error', 'Login Required', 'Please sign in to submit a DFY request.');
    return;
  }

  const serviceId = $('#service-select').value;
  const complexity = document.querySelector('input[name="complexity"]:checked')?.value || 'standard';
  const message = $('#user-message').value.trim();
  const consent = $('#consent').checked;

  if (!serviceId) { showToast('error', 'Please select a service'); return; }
  if (!consent) { showToast('error', 'Please give consent'); return; }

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
    showToast('error', 'Failed to submit', error.message);
  } else {
    showToast('success', 'Request submitted successfully');
    $('#dfy-form').reset();
    await loadMyRequests();
  }
}

async function loadMyRequests() {
  const { user } = getState();
  const container = $('#my-requests');
  if (!user) {
    container.innerHTML = `<p class="text-sm text-slate-500">Please login to see your requests.</p>`;
    return;
  }

  const { data, error } = await supabase
    .from('service_requests')
    .select('id, status, complexity_level, created_at, service:academic_services(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) {
    container.innerHTML = `<p class="text-sm text-slate-500">No requests yet.</p>`;
    return;
  }

  container.innerHTML = data.map((r) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
      <div class="font-bold text-sm mb-1">${escapeHtml(r.service?.name || 'Service')}</div>
      <div class="flex items-center justify-between text-xs">
        <span class="text-slate-500">${formatDate(r.created_at)}</span>
        <span class="font-semibold text-blue-600">${escapeHtml(r.status)}</span>
      </div>
    </div>
  `).join('');
}

boot();

// ============================================================
// EduVerify Pakistan — Payment Proof Upload
// ============================================================

import { mountHeader } from '../components/header.js';
import { requireAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml } from '../ui.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(window.location.search);
const requestId = params.get('request');
let currentRequest = null;

async function boot() {
  const user = await requireAuth();
  if (!user) return;
  mountHeader();

  if (!requestId) {
    $('#request-summary').innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No request selected</div><div class="ev-empty-desc">Go back and select a request.</div></div>`;
    return;
  }

  await loadRequest();
  $('#payment-form').addEventListener('submit', handleSubmit);
}

async function loadRequest() {
  const { user } = getState();
  const { data, error } = await supabase
    .from('service_requests')
    .select('id, status, quoted_amount_pkr, complexity_level, service:academic_services(name)')
    .eq('id', requestId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !data) {
    $('#request-summary').innerHTML = `<div class="ev-empty"><div class="ev-empty-title">Request not found</div></div>`;
    return;
  }

  currentRequest = data;
  const amount = data.quoted_amount_pkr || 0;

  $('#request-summary').innerHTML = `
    <div class="flex items-start justify-between gap-3">
      <div>
        <div class="text-xs font-medium text-blue-700 dark:text-blue-400">${escapeHtml(data.service?.name || 'Service')}</div>
        <div class="mt-1 font-semibold text-lg">PKR ${Number(amount).toLocaleString()}</div>
        <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">Status: ${escapeHtml(data.status)}</div>
      </div>
      <span class="ev-badge ev-badge-review">${escapeHtml(data.status)}</span>
    </div>
  `;

  if (amount > 0) $('#amount').value = amount;
}

async function handleSubmit(e) {
  e.preventDefault();
  const { user } = getState();

  const method = $('#payment-method').value;
  const amount = parseFloat($('#amount').value);
  const tid = $('#tid').value.trim();
  const file = $('#receipt').files[0];

  if (!method || !amount || !tid || !file) {
    showToast('error', 'Missing fields', 'Please fill all fields and attach a receipt.');
    return;
  }

  const btn = $('#btn-pay');
  btn.disabled = true;
  btn.textContent = 'Uploading…';

  try {
    // 1. Upload receipt to private bucket
    const ext = file.name.split('.').pop();
    const path = `${user.id}/${requestId}/${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from('payment-receipts')
      .upload(path, file, { upsert: false });

    if (uploadErr) throw new Error(uploadErr.message);

    // 2. Insert payment proof row
    const { error: insertErr } = await supabase.from('payment_proofs').insert({
      request_id: requestId,
      user_id: user.id,
      payment_method: method,
      amount_pkr: amount,
      transaction_id: tid,
      receipt_storage_path: path,
      status: 'Pending',
    });

    if (insertErr) throw new Error(insertErr.message);

    showToast('success', 'Submitted', 'Admin will verify your payment shortly.');
    setTimeout(() => (window.location.href = 'dfy.html'), 800);
  } catch (err) {
    showToast('error', 'Upload failed', err.message || 'Try again.');
    btn.disabled = false;
    btn.textContent = 'Submit for Verification';
  }
}

boot();

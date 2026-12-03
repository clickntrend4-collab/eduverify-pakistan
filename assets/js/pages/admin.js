// ============================================================
// EduVerify Pakistan — Admin Panel Logic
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

  // Admin guard
  const { data: adminCheck } = await supabase
    .from('user_admin_roles')
    .select('role_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!adminCheck) {
    alert('Access denied. Admin only.');
    window.location.href = 'dashboard.html';
    return;
  }

  mountHeader();
  setupTabs();
  loadRequests();
  loadPayments();
  loadUsers();
  loadContentCounts();

  $('#refresh-requests')?.addEventListener('click', loadRequests);
  $('#refresh-payments')?.addEventListener('click', loadPayments);
  $('#refresh-users')?.addEventListener('click', loadUsers);
}

function setupTabs() {
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.admin-tab-panel').forEach((p) => p.classList.add('hidden'));
      document.getElementById(`tab-${tab.dataset.tab}`).classList.remove('hidden');
    });
  });
}

/* ---------- REQUESTS ---------- */
async function loadRequests() {
  const container = $('#requests-list');
  const { data, error } = await supabase
    .from('service_requests')
    .select(`
      id, status, complexity_level, quoted_amount_pkr, user_message, created_at,
      service:academic_services(name),
      profile:profiles(full_name)
    `)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">Could not load</div></div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No requests yet</div></div>`;
    return;
  }

  container.innerHTML = data.map((r) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="font-semibold text-sm">${escapeHtml(r.profile?.full_name || 'User')} — ${escapeHtml(r.service?.name || 'Service')}</div>
          <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">${formatDate(r.created_at)} · ${escapeHtml(r.complexity_level)}</div>
          ${r.user_message ? `<div class="text-sm text-slate-600 dark:text-slate-400 mt-2">"${escapeHtml(r.user_message)}"</div>` : ''}
        </div>
        <div class="flex flex-col gap-2 flex-shrink-0">
          <span class="ev-badge ev-badge-review">${escapeHtml(r.status)}</span>
          ${r.status === 'Pending' ? `<button class="ev-btn ev-btn-primary text-xs" data-quote="${r.id}">Quote</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-quote]').forEach((btn) => {
    btn.addEventListener('click', () => quoteRequest(btn.dataset.quote));
  });
}

async function quoteRequest(requestId) {
  const amount = prompt('Enter quoted amount in PKR:');
  if (!amount || isNaN(amount)) return;

  const { error } = await supabase
    .from('service_requests')
    .update({ quoted_amount_pkr: parseFloat(amount), status: 'Quoted' })
    .eq('id', requestId);

  if (error) { showToast('error', 'Failed', error.message); return; }
  showToast('success', 'Quoted', 'Status updated to Quoted.');
  loadRequests();
}

/* ---------- PAYMENTS ---------- */
async function loadPayments() {
  const container = $('#payments-list');
  const { data, error } = await supabase
    .from('payment_proofs')
    .select(`
      id, payment_method, amount_pkr, transaction_id, status, created_at, receipt_storage_path,
      profile:profiles(full_name)
    `)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No payment proofs yet</div></div>`;
    return;
  }

  container.innerHTML = data.map((p) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-semibold text-sm">${escapeHtml(p.profile?.full_name || 'User')} — PKR ${Number(p.amount_pkr).toLocaleString()}</div>
          <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(p.payment_method)} · TID: ${escapeHtml(p.transaction_id)} · ${formatDate(p.created_at)}</div>
        </div>
        <div class="flex flex-col gap-2 flex-shrink-0">
          <span class="ev-badge ${p.status === 'Verified' ? 'ev-badge-verified' : p.status === 'Rejected' ? 'ev-badge-outdated' : 'ev-badge-review'}">${escapeHtml(p.status)}</span>
          ${p.status === 'Pending' ? `
            <button class="ev-btn ev-btn-primary text-xs" data-verify="${p.id}">Verify</button>
            <button class="ev-btn ev-btn-secondary text-xs" data-reject="${p.id}">Reject</button>
          ` : ''}
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-verify]').forEach((btn) => {
    btn.addEventListener('click', () => verifyPayment(btn.dataset.verify, 'Verified'));
  });
  container.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', () => verifyPayment(btn.dataset.reject, 'Rejected'));
  });
}

async function verifyPayment(paymentId, status) {
  const { user } = getState();
  const reason = status === 'Rejected' ? prompt('Rejection reason:') : null;

  const { error } = await supabase
    .from('payment_proofs')
    .update({
      status,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      rejection_reason: reason,
    })
    .eq('id', paymentId);

  if (error) { showToast('error', 'Failed', error.message); return; }

  await supabase.from('payment_reconciliation_events').insert({
    payment_proof_id: paymentId,
    action: status === 'Verified' ? 'verified' : 'rejected',
    actor_id: user.id,
    note: reason,
  });

  showToast('success', status, `Payment ${status.toLowerCase()}.`);
  loadPayments();
}

/* ---------- USERS ---------- */
async function loadUsers() {
  const container = $('#users-list');
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No users yet</div></div>`;
    return;
  }

  container.innerHTML = data.map((u) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
      <div>
        <div class="font-medium text-sm">${escapeHtml(u.full_name || 'Unnamed')}</div>
        <div class="text-xs text-slate-500 dark:text-slate-400">Joined ${formatDate(u.created_at)}</div>
      </div>
    </div>
  `).join('');
}

/* ---------- CONTENT COUNTS ---------- */
async function loadContentCounts() {
  const [auth, svc, links] = await Promise.all([
    supabase.from('authorities').select('id', { count: 'exact', head: true }),
    supabase.from('academic_services').select('id', { count: 'exact', head: true }),
    supabase.from('official_links').select('id', { count: 'exact', head: true }),
  ]);
  $('#count-authorities').textContent = auth.count ?? 0;
  $('#count-services').textContent = svc.count ?? 0;
  $('#count-links').textContent = links.count ?? 0;
}

boot();

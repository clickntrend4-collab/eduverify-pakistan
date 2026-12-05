// ============================================================
// EduVerify Pakistan — Admin Panel Logic (With Feedbacks)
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

  const { data: adminCheck } = await supabase.from('user_admin_roles').select('role_id').eq('user_id', user.id).maybeSingle();
  if (!adminCheck) { alert('Access denied. Admin only.'); window.location.href = 'dashboard.html'; return; }

  mountHeader();
  setupTabs();
  loadRequests();
  
  $('#refresh-requests')?.addEventListener('click', loadRequests);
  $('#refresh-payments')?.addEventListener('click', loadPayments);
  $('#refresh-users')?.addEventListener('click', loadUsers);
  $('#refresh-feedbacks')?.addEventListener('click', loadFeedbacks);
}

function setupTabs() {
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.admin-tab-panel').forEach((p) => p.classList.add('hidden'));
      
      const target = tab.dataset.tab;
      document.getElementById(`tab-${target}`).classList.remove('hidden');
      
      if (target === 'requests') loadRequests();
      if (target === 'payments') loadPayments();
      if (target === 'users') loadUsers();
      if (target === 'feedbacks') loadFeedbacks();
    });
  });
}

/* ================== REQUESTS ================== */
async function loadRequests() {
  const container = $('#requests-list');
  const { data } = await supabase.from('service_requests').select(`id, status, complexity_level, quoted_amount_pkr, user_message, created_at, service:academic_services(name), profile:profiles(full_name)`).order('created_at', { ascending: false }).limit(50);
  if (!data || data.length === 0) { container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No requests yet</div></div>`; return; }
  container.innerHTML = data.map((r) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-semibold text-sm">${escapeHtml(r.profile?.full_name || 'User')} — ${escapeHtml(r.service?.name || 'Service')}</div>
          <div class="text-xs text-slate-500 mt-1">${formatDate(r.created_at)} · ${escapeHtml(r.complexity_level)}</div>
        </div>
        <div class="flex flex-col gap-2 flex-shrink-0">
          <span class="ev-badge ev-badge-review">${escapeHtml(r.status)}</span>
          ${r.status === 'Pending' ? `<button class="ev-btn ev-btn-primary text-xs" data-quote="${r.id}">Quote</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
  container.querySelectorAll('[data-quote]').forEach((btn) => btn.addEventListener('click', () => quoteRequest(btn.dataset.quote)));
}
async function quoteRequest(id) {
  const amount = prompt('Enter quoted amount in PKR:');
  if (!amount || isNaN(amount)) return;
  await supabase.from('service_requests').update({ quoted_amount_pkr: parseFloat(amount), status: 'Quoted' }).eq('id', id);
  showToast('success', 'Quoted'); loadRequests();
}

/* ================== PAYMENTS ================== */
async function loadPayments() {
  const container = $('#payments-list');
  const { data } = await supabase.from('payment_proofs').select(`id, payment_method, amount_pkr, transaction_id, status, created_at, profile:profiles(full_name)`).order('created_at', { ascending: false }).limit(50);
  if (!data || data.length === 0) { container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No payments yet</div></div>`; return; }
  container.innerHTML = data.map((p) => `
    <div class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-semibold text-sm">${escapeHtml(p.profile?.full_name || 'User')} — PKR ${Number(p.amount_pkr).toLocaleString()}</div>
          <div class="text-xs text-slate-500 mt-1">${escapeHtml(p.payment_method)} · TID: ${escapeHtml(p.transaction_id)}</div>
        </div>
        <div class="flex flex-col gap-2">
          <span class="ev-badge ${p.status === 'Verified' ? 'ev-badge-verified' : p.status === 'Rejected' ? 'ev-badge-outdated' : 'ev-badge-review'}">${escapeHtml(p.status)}</span>
          ${p.status === 'Pending' ? `<button class="ev-btn ev-btn-primary text-xs" data-verify="${p.id}">Verify</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
  container.querySelectorAll('[data-verify]').forEach((btn) => btn.addEventListener('click', () => verifyPayment(btn.dataset.verify)));
}
async function verifyPayment(id) {
  const { user } = getState();
  await supabase.from('payment_proofs').update({ status: 'Verified', reviewed_by: user.id, reviewed_at: new Date().toISOString() }).eq('id', id);
  await supabase.from('payment_reconciliation_events').insert({ payment_proof_id: id, action: 'verified', actor_id: user.id });
  showToast('success', 'Payment Verified'); loadPayments();
}

/* ================== USERS ================== */
async function loadUsers() {
  const container = $('#users-list');
  const { data } = await supabase.from('profiles').select('id, full_name, created_at').order('created_at', { ascending: false }).limit(50);
  if (!data || data.length === 0) { container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No users yet</div></div>`; return; }
  container.innerHTML = data.map((u) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between">
      <div><div class="font-medium text-sm">${escapeHtml(u.full_name || 'Unnamed')}</div><div class="text-xs text-slate-500">Joined ${formatDate(u.created_at)}</div></div>
    </div>
  `).join('');
}

/* ================== FEEDBACKS (NEW) ================== */
async function loadFeedbacks() {
  const container = $('#feedbacks-list');
  const { data, error } = await supabase.from('feedbacks').select('*').order('created_at', { ascending: false });

  if (error) { container.innerHTML = `<div class="text-red-500">Failed to load feedbacks.</div>`; return; }
  if (!data || data.length === 0) { container.innerHTML = `<div class="ev-empty"><div class="ev-empty-title">No feedbacks yet</div></div>`; return; }

  container.innerHTML = data.map(fb => `
    <div class="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
      <div class="flex justify-between items-start mb-2">
        <div>
          <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(fb.name)}</div>
          <div class="text-xs text-slate-500">${escapeHtml(fb.email)} · ${formatDate(fb.created_at)}</div>
        </div>
        <span class="text-xs font-bold px-2 py-1 rounded-md ${fb.status === 'Replied' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
          ${fb.status}
        </span>
      </div>
      
      <div class="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg text-sm text-slate-700 dark:text-slate-300 mt-3 mb-4">
        "${escapeHtml(fb.message)}"
      </div>

      ${fb.admin_reply ? `
        <div class="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg text-sm border border-blue-100 dark:border-blue-800">
          <div class="font-bold text-blue-700 dark:text-blue-400 mb-1">Your Reply:</div>
          <p class="text-blue-900 dark:text-blue-200">${escapeHtml(fb.admin_reply)}</p>
        </div>
      ` : `
        <div class="flex gap-2">
          <input type="text" id="reply-input-${fb.id}" placeholder="Type your reply here..." class="ev-input flex-1 text-sm" />
          <button class="ev-btn ev-btn-primary text-sm" data-reply-id="${fb.id}">Send Reply</button>
        </div>
      `}
    </div>
  `).join('');

  container.querySelectorAll('[data-reply-id]').forEach(btn => {
    btn.addEventListener('click', () => replyToFeedback(btn.dataset.replyId));
  });
}

async function replyToFeedback(id) {
  const input = document.getElementById(`reply-input-${id}`);
  const reply = input?.value.trim();
  if (!reply) { showToast('error', 'Please write a reply'); return; }

  const { error } = await supabase.from('feedbacks').update({ admin_reply: reply, status: 'Replied', replied_at: new Date().toISOString() }).eq('id', id);

  if (error) { showToast('error', 'Failed to send reply', error.message); }
  else { showToast('success', 'Reply sent successfully'); loadFeedbacks(); }
}

boot();

// ============================================================
// EduVerify Pakistan — Admin Panel Logic (with Full CMS)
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
  if (!adminCheck) {
    alert('Access denied. Admin only.');
    window.location.href = 'dashboard.html';
    return;
  }

  mountHeader();
  setupTabs();
  loadRequests();
  
  $('#refresh-requests')?.addEventListener('click', loadRequests);
  $('#refresh-payments')?.addEventListener('click', loadPayments);
  $('#refresh-users')?.addEventListener('click', loadUsers);
  
  $('#btn-add-authority')?.addEventListener('click', () => showAuthorityForm());
  $('#btn-add-service')?.addEventListener('click', () => showServiceForm());
  $('#btn-add-link')?.addEventListener('click', () => showLinkForm());
  $('#btn-add-video')?.addEventListener('click', () => showVideoForm());
  $('#btn-add-faq')?.addEventListener('click', () => showFaqForm());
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
      if (target === 'authorities') loadAuthorities();
      if (target === 'services') loadServices();
      if (target === 'links') loadLinks();
      if (target === 'videos') loadVideos();
      if (target === 'faqs') loadFaqs();
    });
  });
}

/* ================== 1. REQUESTS ================== */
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

/* ================== 2. PAYMENTS ================== */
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

/* ================== 3. USERS ================== */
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

/* ================== 4. AUTHORITIES ================== */
async function loadAuthorities() {
  const container = $('#authorities-list');
  const { data } = await supabase.from('authorities').select('*').order('name');
  if (!data) return;
  container.innerHTML = data.map((a) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
      <div><div class="font-medium text-sm">${escapeHtml(a.name)}</div><div class="text-xs text-slate-500">${escapeHtml(a.slug)}</div></div>
      <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="window.deleteRow('authorities', '${a.id}', window.loadAuthorities)">Delete</button>
    </div>
  `).join('');
  window.loadAuthorities = loadAuthorities;
}
async function showAuthorityForm() {
  const name = prompt('Authority Name (e.g. BISE Lahore):'); if (!name) return;
  const slug = prompt('Slug (e.g. bise-lahore):'); if (!slug) return;
  await supabase.from('authorities').insert({ name, slug, authority_type: 'board', verification_status: 'Verified', last_verified_at: new Date().toISOString() });
  showToast('success', 'Authority Added'); loadAuthorities();
}

/* ================== 5. SERVICES ================== */
async function loadServices() {
  const container = $('#services-list');
  const { data } = await supabase.from('academic_services').select(`id, name, authority:authorities(name)`).order('name');
  if (!data) return;
  container.innerHTML = data.map((s) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
      <div><div class="font-medium text-sm">${escapeHtml(s.name)}</div><div class="text-xs text-slate-500">${escapeHtml(s.authority?.name)}</div></div>
      <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="window.deleteRow('academic_services', '${s.id}', window.loadServices)">Delete</button>
    </div>
  `).join('');
  window.loadServices = loadServices;
}
async function showServiceForm() {
  const name = prompt('Service Name:'); if (!name) return;
  const slug = prompt('Slug:'); if (!slug) return;
  const { data } = await supabase.from('authorities').select('id').limit(1).single();
  if (!data) { showToast('error', 'Add an authority first'); return; }
  await supabase.from('academic_services').insert({ name, slug, authority_id: data.id, service_category: 'attestation' });
  showToast('success', 'Service Added'); loadServices();
}

/* ================== 6. LINKS ================== */
async function loadLinks() {
  const container = $('#links-list');
  const { data } = await supabase.from('official_links').select(`id, label, url, authority:authorities(name)`).order('label');
  if (!data) return;
  container.innerHTML = data.map((l) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
      <div><div class="font-medium text-sm">${escapeHtml(l.label)}</div><div class="text-xs text-slate-500 truncate max-w-xs">${escapeHtml(l.url)}</div></div>
      <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="window.deleteRow('official_links', '${l.id}', window.loadLinks)">Delete</button>
    </div>
  `).join('');
  window.loadLinks = loadLinks;
}
async function showLinkForm() {
  const label = prompt('Link Label:'); if (!label) return;
  const url = prompt('URL (https://...):'); if (!url) return;
  await supabase.from('official_links').insert({ label, url, verification_status: 'Verified' });
  showToast('success', 'Link Added'); loadLinks();
}

/* ================== 7. VIDEOS ================== */
async function loadVideos() {
  const container = $('#videos-list');
  const { data } = await supabase.from('video_guides').select(`id, title, youtube_video_id, language`).order('title');
  if (!data) return;
  container.innerHTML = data.map((v) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
      <div><div class="font-medium text-sm">${escapeHtml(v.title)}</div><div class="text-xs text-slate-500">${escapeHtml(v.language)} • ID: ${escapeHtml(v.youtube_video_id)}</div></div>
      <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="window.deleteRow('video_guides', '${v.id}', window.loadVideos)">Delete</button>
    </div>
  `).join('');
  window.loadVideos = loadVideos;
}
async function showVideoForm() {
  const title = prompt('Video Title:'); if (!title) return;
  const yid = prompt('YouTube Video ID (e.g. dQw4w9WgXcQ):'); if (!yid) return;
  await supabase.from('video_guides').insert({ title, youtube_video_id: yid, language: 'Urdu', is_active: true });
  showToast('success', 'Video Added'); loadVideos();
}

/* ================== 8. FAQs ================== */
async function loadFaqs() {
  const container = $('#faqs-list');
  const { data } = await supabase.from('faqs').select(`id, question, answer`).order('created_at');
  if (!data) return;
  container.innerHTML = data.map((f) => `
    <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-3">
      <div><div class="font-medium text-sm">${escapeHtml(f.question)}</div><div class="text-xs text-slate-500 mt-1 line-clamp-2">${escapeHtml(f.answer)}</div></div>
      <button class="ev-btn ev-btn-secondary text-xs text-red-600 shrink-0" onclick="window.deleteRow('faqs', '${f.id}', window.loadFaqs)">Delete</button>
    </div>
  `).join('');
  window.loadFaqs = loadFaqs;
}
async function showFaqForm() {
  const question = prompt('Question:'); if (!question) return;
  const answer = prompt('Answer:'); if (!answer) return;
  await supabase.from('faqs').insert({ question, answer, is_active: true });
  showToast('success', 'FAQ Added'); loadFaqs();
}

/* ================== SHARED DELETE ================== */
window.deleteRow = async (table, id, callback) => {
  if (!confirm('Are you sure you want to delete this?')) return;
  await supabase.from(table).delete().eq('id', id);
  showToast('success', 'Deleted');
  if (typeof callback === 'function') callback();
};

boot();

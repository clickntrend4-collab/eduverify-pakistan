// ============================================================
// EduVerify Pakistan — Admin Panel (Final)
// ============================================================

import { requireAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { showToast, escapeHtml, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  const user = await requireAuth();
  if (!user) return;

  const isAdmin = user.email === 'salahuddinranu@gmail.com';
  if (!isAdmin) {
    const { data } = await supabase.from('user_admin_roles').select('role_id').eq('user_id', user.id).maybeSingle();
    if (!data) { window.location.href = 'dashboard.html'; return; }
  }

  setupNav();
  loadOverview();
  loadAuthorities();
  loadServices();
  loadProPayments();
  loadFeedbacks();
  loadAnalytics();
  loadUsers();
}

function setupNav() {
  document.querySelectorAll('.admin-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const target = btn.dataset.target;
      document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.add('hidden'));
      $(`#tab-${target}`).classList.remove('hidden');
      $('#page-title').textContent = btn.textContent.trim();

      if (target === 'analytics') loadAnalytics();
      if (target === 'users') loadUsers();
    });
  });
}

/* ================== OVERVIEW ================== */
async function loadOverview() {
  const { count: totalUsers } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
  const { count: proUsers } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('plan', 'Pro');
  const { count: pendingPayments } = await supabase.from('pro_payments').select('*', { count: 'exact', head: true }).eq('status', 'Pending');

  $('#stat-total-users').textContent = totalUsers || 0;
  $('#stat-pro-users').textContent = proUsers || 0;
  $('#stat-pending-payments').textContent = pendingPayments || 0;
}

/* ================== AUTHORITIES ================== */
async function loadAuthorities() {
  const container = $('#authorities-list');
  const { data } = await supabase.from('authorities').select('*').order('name');
  
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No authorities found.</p>`; return; }

  container.innerHTML = data.map(a => `
    <div class="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div>
        <div class="font-bold">${escapeHtml(a.name)}</div>
        <div class="text-sm text-slate-500">Slug: ${escapeHtml(a.slug)}</div>
      </div>
      <div class="flex gap-2">
        <button class="text-sm font-semibold text-blue-600 hover:underline" onclick="editAuthority('${a.id}')">Edit</button>
        <button class="text-sm font-semibold text-red-600 hover:underline" onclick="deleteRow('authorities', '${a.id}', loadAuthorities)">Delete</button>
      </div>
    </div>
  `).join('');
}

$('#btn-add-authority')?.addEventListener('click', async () => {
  const name = prompt('Authority Name:');
  const slug = prompt('Slug (e.g. hec):');
  if (!name || !slug) return;
  await supabase.from('authorities').insert({ name, slug, authority_type: 'board', is_active: true });
  showToast('success', 'Authority Added');
  loadAuthorities();
});

window.editAuthority = async (id) => {
  const name = prompt('New Authority Name:');
  if (!name) return;
  await supabase.from('authorities').update({ name }).eq('id', id);
  showToast('success', 'Updated');
  loadAuthorities();
};

/* ================== SERVICES ================== */
async function loadServices() {
  const container = $('#services-list');
  const { data } = await supabase.from('academic_services').select(`id, name, slug, authority:authorities(name)`).order('name');
  
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No services found.</p>`; return; }

  container.innerHTML = data.map(s => `
    <div class="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div>
        <div class="font-bold">${escapeHtml(s.name)}</div>
        <div class="text-sm text-slate-500">${escapeHtml(s.authority?.name || '')}</div>
      </div>
      <button class="text-sm font-semibold text-red-600 hover:underline" onclick="deleteRow('academic_services', '${s.id}', loadServices)">Delete</button>
    </div>
  `).join('');
}

$('#btn-add-service')?.addEventListener('click', async () => {
  const name = prompt('Service Name:');
  const slug = prompt('Slug:');
  const { data: auths } = await supabase.from('authorities').select('id').limit(1);
  if (!name || !slug || !auths?.length) return;
  await supabase.from('academic_services').insert({ name, slug, authority_id: auths[0].id, is_active: true });
  showToast('success', 'Service Added');
  loadServices();
});

/* ================== PRO PAYMENTS ================== */
async function loadProPayments() {
  const container = $('#pro-payments-list');
  const { data } = await supabase.from('pro_payments').select(`*, profile:profiles(full_name)`).order('created_at', { ascending: false });

  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No payment requests.</p>`; return; }

  container.innerHTML = data.map(p => `
    <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mb-3">
      <div class="flex justify-between items-start mb-2">
        <div class="font-bold">${escapeHtml(p.profile?.full_name || 'User')}</div>
        <span class="text-xs font-bold px-2 py-1 rounded-md ${p.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : p.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}">${p.status}</span>
      </div>
      <div class="text-sm text-slate-500 mb-3">Method: ${p.method} | TID: ${p.transaction_id} | Rs. ${p.amount_pkr}</div>
      ${p.status === 'Pending' ? `
        <div class="flex gap-2">
          <button class="ev-btn ev-btn-primary text-xs" onclick="approvePayment('${p.id}', '${p.user_id}')">Approve</button>
          <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="rejectPayment('${p.id}')">Reject</button>
        </div>
      ` : ''}
    </div>
  `).join('');
}

window.approvePayment = async (paymentId, userId) => {
  await supabase.from('pro_payments').update({ status: 'Approved', reviewed_at: new Date().toISOString() }).eq('id', paymentId);
  await supabase.from('profiles').update({ plan: 'Pro' }).eq('id', userId);
  showToast('success', 'Payment Approved', 'User upgraded to Pro.');
  loadProPayments();
  loadOverview();
};

window.rejectPayment = async (paymentId) => {
  await supabase.from('pro_payments').update({ status: 'Rejected', reviewed_at: new Date().toISOString() }).eq('id', paymentId);
  showToast('success', 'Payment Rejected');
  loadProPayments();
};

/* ================== FEEDBACKS ================== */
async function loadFeedbacks() {
  const container = $('#feedbacks-list');
  const { data } = await supabase.from('feedbacks').select('*').order('created_at', { ascending: false });
  
  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No feedbacks found.</p>`; return; }

  container.innerHTML = data.map(f => `
    <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div class="flex justify-between mb-2">
        <div class="font-bold">${escapeHtml(f.name)}</div>
        <div class="text-xs text-slate-500">${formatDate(f.created_at)}</div>
      </div>
      <div class="text-sm text-slate-600 dark:text-slate-400 mb-3">"${escapeHtml(f.message)}"</div>
      ${f.admin_reply ? `<div class="text-sm bg-blue-50 dark:bg-blue-900/30 p-2 rounded text-blue-800 dark:text-blue-200">Reply: ${escapeHtml(f.admin_reply)}</div>` : ''}
    </div>
  `).join('');
}

/* ================== ANALYTICS ================== */
async function loadAnalytics() {
  const { count: totalVisitors } = await supabase.from('visitors').select('*', { count: 'exact', head: true });
  const { count: todayVisits } = await supabase.from('page_views').select('*', { count: 'exact', head: true })
    .gte('viewed_at', new Date().toISOString().split('T')[0]);
  const { count: registeredUsers } = await supabase.from('profiles').select('*', { count: 'exact', head: true });

  $('#stat-visitors').textContent = totalVisitors || 0;
  $('#stat-today-visits').textContent = todayVisits || 0;
  $('#stat-registered').textContent = registeredUsers || 0;
}

/* ================== USERS ================== */
async function loadUsers() {
  const container = $('#users-list');
  const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });

  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No users found.</p>`; return; }

  container.innerHTML = data.map(u => `
    <div class="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div class="flex items-center gap-4">
        <img src="${u.avatar_url || 'https://ui-avatars.com/api/?name=' + (u.full_name || 'U')}" class="w-10 h-10 rounded-full" />
        <div>
          <div class="font-bold">${escapeHtml(u.full_name || 'Unnamed')}</div>
          <div class="text-sm text-slate-500">${escapeHtml(u.username || 'no-username')} | ${u.plan}</div>
        </div>
      </div>
      <div class="flex gap-2">
        <button class="text-sm font-semibold text-blue-600 hover:underline" onclick="togglePro('${u.id}', '${u.plan}')">
          ${u.plan === 'Pro' ? 'Revoke Pro' : 'Grant Pro'}
        </button>
      </div>
    </div>
  `).join('');
}

window.togglePro = async (userId, currentPlan) => {
  const newPlan = currentPlan === 'Pro' ? 'Free' : 'Pro';
  await supabase.from('profiles').update({ plan: newPlan }).eq('id', userId);
  showToast('success', `User plan changed to ${newPlan}`);
  loadUsers();
};

/* ================== SHARED ================== */
window.deleteRow = async (table, id, callback) => {
  if (!confirm('Are you sure?')) return;
  await supabase.from(table).delete().eq('id', id);
  showToast('success', 'Deleted');
  if (typeof callback === 'function') callback();
};

boot();
/* ================== PRO PAYMENTS ================== */
async function loadProPayments() {
  const container = $('#pro-payments-list');
  const { data } = await supabase.from('pro_payments').select(`*, profile:profiles(full_name)`).order('created_at', { ascending: false });

  if (!data || data.length === 0) { container.innerHTML = `<p class="text-slate-500">No payment requests.</p>`; return; }

  container.innerHTML = data.map(p => `
    <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mb-3">
      <div class="flex justify-between items-start mb-2">
        <div class="font-bold">${escapeHtml(p.profile?.full_name || 'User')}</div>
        <span class="text-xs font-bold px-2 py-1 rounded-md ${p.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : p.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}">${p.status}</span>
      </div>
      <div class="text-sm text-slate-500 mb-3">Method: ${p.method} | TID: ${p.transaction_id} | Rs. ${p.amount_pkr}</div>
      ${p.status === 'Pending' ? `
        <div class="flex gap-2">
          <button class="ev-btn ev-btn-primary text-xs" onclick="approvePayment('${p.id}', '${p.user_id}')">Approve</button>
          <button class="ev-btn ev-btn-secondary text-xs text-red-600" onclick="rejectPayment('${p.id}')">Reject</button>
        </div>
      ` : ''}
    </div>
  `).join('');
}

window.approvePayment = async (paymentId, userId) => {
  await supabase.from('pro_payments').update({ status: 'Approved', reviewed_at: new Date().toISOString() }).eq('id', paymentId);
  await supabase.from('profiles').update({ plan: 'Pro' }).eq('id', userId);
  showToast('success', 'Payment Approved', 'User upgraded to Pro.');
  loadProPayments();
  loadOverview();
};

window.rejectPayment = async (paymentId) => {
  await supabase.from('pro_payments').update({ status: 'Rejected', reviewed_at: new Date().toISOString() }).eq('id', paymentId);
  showToast('success', 'Payment Rejected');
  loadProPayments();
};

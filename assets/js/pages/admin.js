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

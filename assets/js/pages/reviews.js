// ============================================================
// EduVerify Pakistan — User Feedback Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast, escapeHtml, formatDate } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  mountHeader();
  
  const { user, profile } = getState();
  if (user && profile) {
    $('#name').value = profile.full_name || '';
    $('#email').value = user.email || '';
  }

  $('#feedback-form').addEventListener('submit', handleSubmit);
  await loadMyFeedback();
}

async function handleSubmit(e) {
  e.preventDefault();
  const { user } = getState();
  
  const name = $('#name').value.trim();
  const email = $('#email').value.trim();
  const message = $('#message').value.trim();

  if (!name || !email || !message) {
    showToast('error', 'Please fill all fields');
    return;
  }

  const btn = $('#btn-submit');
  btn.disabled = true;
  btn.textContent = 'Submitting...';

  const { error } = await supabase.from('feedbacks').insert({
    user_id: user ? user.id : null,
    name,
    email,
    message,
    status: 'Pending'
  });

  btn.disabled = false;
  btn.textContent = 'Submit Feedback';

  if (error) {
    showToast('error', 'Failed to submit', error.message);
  } else {
    showToast('success', 'Thank you! Your feedback has been submitted.');
    $('#message').value = '';
    await loadMyFeedback();
  }
}

async function loadMyFeedback() {
  const { user } = getState();
  const container = $('#my-feedback-list');
  
  let query = supabase.from('feedbacks').select('*').order('created_at', { ascending: false });
  
  if (user) {
    query = query.or(`user_id.eq.${user.id},email.eq.${user.email}`);
  } else {
    // Agar user guest hai to uske email se dhoondein
    const email = $('#email').value.trim();
    if (!email) { container.innerHTML = '<p class="text-sm text-slate-500">Please enter your email to see previous feedback.</p>'; return; }
    query = query.eq('email', email);
  }

  const { data, error } = await query;

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p class="text-sm text-slate-500">No feedback history found.</p>';
    return;
  }

  container.innerHTML = data.map(fb => `
    <div class="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div class="flex justify-between items-start mb-2">
        <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(fb.message)}</div>
        <span class="text-xs font-bold px-2 py-1 rounded-md ${fb.status === 'Replied' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
          ${fb.status}
        </span>
      </div>
      <div class="text-xs text-slate-500 mb-4">${formatDate(fb.created_at)}</div>
      
      ${fb.admin_reply ? `
        <div class="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg mt-2 border border-blue-100 dark:border-blue-800">
          <div class="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1">Admin Reply:</div>
          <p class="text-sm text-blue-900 dark:text-blue-200">${escapeHtml(fb.admin_reply)}</p>
        </div>
      ` : ''}
    </div>
  `).join('');
}

boot();

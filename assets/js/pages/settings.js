// ============================================================
// EduVerify Pakistan — Settings Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { requireAuth } from '../auth.js';
import { showToast, showLogoutConfirmation } from '../ui.js';

const $ = (sel) => document.querySelector(sel);
let currentUser = null;
let currentProfile = null;

async function boot() {
  currentUser = await requireAuth();
  if (!currentUser) return;
  mountHeader();

  // Load profile
  const { data } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
  currentProfile = data;

  // Fill account info
  $('#account-email').value = currentUser.email;
  if (data.plan === 'Pro' || currentUser.email === 'salahuddinranu@gmail.com') {
    $('#plan-badge').textContent = 'Pro';
    $('#plan-badge').className = 'text-sm font-bold bg-emerald-100 text-emerald-700 px-3 py-1 rounded-md';
    $('#go-pro-link').style.display = 'none';
  }

  // Tab switching
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.settings-panel').forEach(p => p.classList.add('hidden'));
      $(`#tab-${tab.dataset.tab}`).classList.remove('hidden');
    });
  });

  // Theme select
  const savedTheme = localStorage.getItem('theme') || 'system';
  $('#theme-select').value = savedTheme;
  $('#theme-select').addEventListener('change', (e) => {
    const theme = e.target.value;
    localStorage.setItem('theme', theme);
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', useDark);
  });

  // Language select
  const savedLang = localStorage.getItem('ev_lang') || 'en';
  $('#lang-select').value = savedLang;
  $('#lang-select').addEventListener('change', (e) => {
    localStorage.setItem('ev_lang', e.target.value);
    document.documentElement.lang = e.target.value;
    showToast('info', 'Language changed', 'Reload page to see changes.');
  });

  // Password form
  $('#password-form').addEventListener('submit', handlePasswordChange);

  // Delete account
  $('#btn-delete-account').addEventListener('click', handleDeleteAccount);
}

async function handlePasswordChange(e) {
  e.preventDefault();
  const newPass = $('#new-pass').value;
  const confirmPass = $('#confirm-pass').value;

  if (newPass !== confirmPass) { showToast('error', 'Passwords do not match'); return; }
  if (newPass.length < 8) { showToast('error', 'Password must be 8+ characters'); return; }

  const btn = $('#btn-change-pass');
  btn.disabled = true;
  btn.textContent = 'Updating...';

  const { error } = await supabase.auth.updateUser({ password: newPass });

  btn.disabled = false;
  btn.textContent = 'Update Password';

  if (error) { showToast('error', 'Failed to update', error.message); }
  else {
    showToast('success', 'Password updated successfully!');
    $('#password-form').reset();
  }
}

async function handleDeleteAccount() {
  if (!confirm('Are you absolutely sure? This will delete your account permanently.')) return;

  const { error } = await supabase.from('profiles').delete().eq('id', currentUser.id);
  if (error) { showToast('error', 'Failed to delete', error.message); return; }

  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

boot();

// ============================================================
// EduVerify Pakistan — Settings Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { requireAuth } from '../auth.js';
import { showToast } from '../ui.js';

const $ = (sel) => document.querySelector(sel);
let currentUser = null;

async function boot() {
  currentUser = await requireAuth();
  if (!currentUser) return;
  mountHeader();

  $('#password-form').addEventListener('submit', handlePasswordChange);
  $('#btn-delete').addEventListener('click', handleDeleteAccount);
}

async function handlePasswordChange(e) {
  e.preventDefault();
  const currentPass = $('#current-pass').value;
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

  const { error } = await supabase.rpc('delete_user_account');
  if (error) {
    showToast('error', 'Failed to delete', error.message);
  } else {
    await supabase.auth.signOut();
    window.location.href = 'index.html';
  }
}

boot();

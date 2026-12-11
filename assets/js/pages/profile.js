// ============================================================
// EduVerify Pakistan — Profile Page Logic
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
  await loadProfile();

  $('#profile-form').addEventListener('submit', handleSave);
  $('#avatar-upload').addEventListener('change', handleAvatarUpload);
  $('#btn-remove-avatar').addEventListener('click', handleRemoveAvatar);
}

async function loadProfile() {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
  if (error) { showToast('error', 'Failed to load profile', error.message); return; }

  $('#profile-display-name').textContent = data.full_name || 'User Name';
  $('#profile-display-email').textContent = currentUser.email;
  
  if (data.avatar_url) {
    $('#avatar-preview').src = data.avatar_url;
  } else {
    $('#avatar-preview').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(data.full_name || 'User')}&background=2563EB&color=fff&size=128`;
  }

  $('#input-name').value = data.full_name || '';
  $('#input-username').value = data.username || '';
  $('#input-phone').value = data.phone || '';
  $('#input-city').value = data.city || '';
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) { showToast('error', 'File too large', 'Max 2MB allowed.'); return; }

  const fileExt = file.name.split('.').pop();
  const fileName = `${currentUser.id}-${Date.now()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: true });
  if (uploadError) { showToast('error', 'Upload failed', uploadError.message); return; }

  const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(fileName);

  const { error: updateError } = await supabase.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', currentUser.id);
  if (updateError) { showToast('error', 'Update failed', updateError.message); return; }

  $('#avatar-preview').src = urlData.publicUrl;
  showToast('success', 'Profile picture updated!');
  setTimeout(() => window.location.reload(), 1000);
}

async function handleRemoveAvatar() {
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', currentUser.id);
  if (error) { showToast('error', 'Failed to remove', error.message); return; }

  $('#avatar-preview').src = `https://ui-avatars.com/api/?name=User&background=2563EB&color=fff&size=128`;
  showToast('success', 'Photo removed');
  setTimeout(() => window.location.reload(), 1000);
}

async function handleSave(e) {
  e.preventDefault();

  const btn = $('#btn-save');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const { error } = await supabase.from('profiles').update({
    full_name: $('#input-name').value.trim(),
    username: $('#input-username').value.trim(),
    phone: $('#input-phone').value.trim(),
    city: $('#input-city').value.trim()
  }).eq('id', currentUser.id);

  btn.disabled = false;
  btn.textContent = 'Save Changes';

  if (error) { showToast('error', 'Save failed', error.message); }
  else {
    showToast('success', 'Profile updated!', 'Redirecting...');
    setTimeout(() => window.location.href = 'dashboard.html', 1000);
  }
}

boot();

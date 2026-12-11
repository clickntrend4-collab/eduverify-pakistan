// ============================================================
// EduVerify Pakistan — Profile Settings Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { supabase } from '../supabaseClient.js';
import { requireAuth } from '../auth.js';
import { showToast } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

let currentUser = null;
let currentProfile = null;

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
  currentProfile = data;

  // Update UI
  $('#profile-display-name').textContent = data.full_name || 'User Name';
  $('#profile-display-email').textContent = currentUser.email;
  
  if (data.avatar_url) {
    $('#avatar-preview').src = data.avatar_url;
  } else {
    $('#avatar-preview').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(data.full_name || 'User')}&background=2563EB&color=fff&size=128`;
  }

  // Fill form
  $('#input-name').value = data.full_name || '';
  $('#input-username').value = data.username || '';
  $('#input-phone').value = data.phone || '';
  $('#input-city').value = data.city || '';
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  // Validation
  if (file.size > 2 * 1024 * 1024) {
    showToast('error', 'File too large', 'Please upload a file smaller than 2MB.');
    return;
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${currentUser.id}-${Date.now()}.${fileExt}`;
  const filePath = `${fileName}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file, { upsert: true });

  if (uploadError) {
    showToast('error', 'Upload failed', uploadError.message);
    return;
  }

  // Get Public URL
  const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const newAvatarUrl = urlData.publicUrl;

  // Update Profile
  const { error: updateError } = await supabase.from('profiles').update({ avatar_url: newAvatarUrl }).eq('id', currentUser.id);

  if (updateError) {
    showToast('error', 'Database update failed', updateError.message);
    return;
  }

  // Update UI
  $('#avatar-preview').src = newAvatarUrl;
  showToast('success', 'Profile picture updated!');
}

async function handleRemoveAvatar() {
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', currentUser.id);
  
  if (error) { showToast('error', 'Failed to remove', error.message); return; }

  $('#avatar-preview').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentProfile.full_name || 'User')}&background=2563EB&color=fff&size=128`;
  showToast('success', 'Profile picture removed');
}

async function handleSave(e) {
  e.preventDefault();

  const name = $('#input-name').value.trim();
  const username = $('#input-username').value.trim();
  const phone = $('#input-phone').value.trim();
  const city = $('#input-city').value.trim();

  const btn = $('#btn-save');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const { error } = await supabase.from('profiles').update({
    full_name: name,
    username: username,
    phone: phone,
    city: city
  }).eq('id', currentUser.id);

  btn.disabled = false;
  btn.textContent = 'Save Changes';

  if (error) {
    showToast('error', 'Save failed', error.message);
  } else {
    showToast('success', 'Profile updated successfully!');
    $('#profile-display-name').textContent = name || 'User Name';
  }
}

boot();

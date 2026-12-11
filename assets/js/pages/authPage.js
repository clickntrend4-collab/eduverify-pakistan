// ============================================================
// EduVerify Pakistan — Auth Page Logic (Phase 2)
// ============================================================

import { showToast } from '../ui.js';
import { supabase } from '../supabaseClient.js';
import { initAuth } from '../auth.js';

const $ = (sel) => document.querySelector(sel);

const el = {
  heading: $('#auth-heading'),
  subheading: $('#auth-subheading'),
  fieldName: $('#field-name'),
  fullName: $('#full-name'),
  fieldUsername: $('#field-username'),
  username: $('#username'),
  email: $('#email'),
  password: $('#password'),
  togglePassword: $('#toggle-password'),
  fieldConfirm: $('#field-confirm-password'),
  confirmPassword: $('#confirm-password'),
  btnSubmit: $('#btn-submit'),
  btnForgot: $('#btn-forgot'),
  toggleText: $('#toggle-text'),
  btnToggleMode: $('#btn-toggle-mode'),
  btnGoogle: $('#btn-google'),
};

let mode = 'signin'; // 'signin' | 'signup'
const params = new URLSearchParams(window.location.search);
if (params.get('mode') === 'signup') mode = 'signup';

function renderMode() {
  if (mode === 'signup') {
    el.heading.textContent = 'Create your account';
    el.subheading.textContent = 'Join to save checklists and track progress.';
    el.fieldName.style.display = '';
    el.fieldUsername.style.display = '';
    el.fieldConfirm.style.display = '';
    el.btnSubmit.textContent = 'Create Account';
    el.toggleText.textContent = 'Already have an account?';
    el.btnToggleMode.textContent = 'Sign In';
  } else {
    el.heading.textContent = 'Welcome back';
    el.subheading.textContent = 'Sign in to continue.';
    el.fieldName.style.display = 'none';
    el.fieldUsername.style.display = 'none';
    el.fieldConfirm.style.display = 'none';
    el.btnSubmit.textContent = 'Sign In';
    el.toggleText.textContent = "Don't have an account?";
    el.btnToggleMode.textContent = 'Sign Up';
  }
}

el.btnToggleMode.addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  renderMode();
});

// Toggle Password Visibility
el.togglePassword.addEventListener('click', () => {
  if (el.password.type === 'password') {
    el.password.type = 'text';
    el.togglePassword.textContent = 'Hide';
  } else {
    el.password.type = 'password';
    el.togglePassword.textContent = 'Show';
  }
});

// Google Sign In
el.btnGoogle.addEventListener('click', async () => {
  try {
    el.btnGoogle.disabled = true;
    el.btnGoogle.innerHTML = 'Redirecting...';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard.html`
      }
    });
    if (error) throw error;
  } catch (err) {
    showToast('error', 'Google Sign-In failed', err.message);
    el.btnGoogle.disabled = false;
    el.btnGoogle.innerHTML = 'Continue with Google';
  }
});

// Form Submit (Sign In / Sign Up)
el.btnSubmit.closest('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = el.email.value.trim();
  const password = el.password.value;
  
  // Basic validation
  if (!email || !password) {
    showToast('error', 'Please fill all fields');
    return;
  }

  el.btnSubmit.disabled = true;
  el.btnSubmit.textContent = 'Please wait...';

  try {
    if (mode === 'signup') {
      const name = el.fullName.value.trim();
      const username = el.username.value.trim();
      const confirmPass = el.confirmPassword.value;

      if (!name || !username) {
        throw new Error("Name and Username are required.");
      }
      if (password !== confirmPass) {
        throw new Error("Passwords do not match.");
      }

      // Sign up
      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) throw authError;

      // Profile update (username, full name)
      if (authData.user) {
        await supabase.from('profiles').upsert({
          id: authData.user.id,
          full_name: name,
          username: username,
          plan: 'Free',
          role: 'user'
        });
      }

      showToast('success', 'Account created!', 'Redirecting to dashboard...');
      setTimeout(() => (window.location.href = 'dashboard.html'), 1000);

    } else {
      // Sign In
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      showToast('success', 'Signed in!', 'Redirecting...');
      setTimeout(() => (window.location.href = 'dashboard.html'), 800);
    }
  } catch (err) {
    showToast('error', 'Error', err.message || 'Something went wrong.');
    el.btnSubmit.disabled = false;
    el.btnSubmit.textContent = mode === 'signup' ? 'Create Account' : 'Sign In';
  }
});

// Forgot Password
el.btnForgot.addEventListener('click', async () => {
  const email = el.email.value.trim();
  if (!email) {
    showToast('error', 'Please enter your email first.');
    return;
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth.html?mode=reset`,
  });
  if (error) showToast('error', 'Error', error.message);
  else showToast('success', 'Reset link sent!', 'Check your email.');
});

// Initial Setup
renderMode();

// Check if user is already logged in
initAuth((user) => {
  if (user) window.location.href = 'dashboard.html';
});

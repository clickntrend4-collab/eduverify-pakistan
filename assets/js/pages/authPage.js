// ============================================================
// EduVerify Pakistan — Auth Page Logic (Full)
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
  toggleText: $('#toggle-text'),
  btnToggleMode: $('#btn-toggle-mode'),
  btnGoogle: $('#btn-google'),
  strengthMeter: $('#strength-meter'),
  bar1: $('#bar-1'), bar2: $('#bar-2'), bar3: $('#bar-3'), bar4: $('#bar-4'),
  strengthText: $('#strength-text'),
};

let mode = 'signin';
const params = new URLSearchParams(window.location.search);
if (params.get('mode') === 'signup') mode = 'signup';

function checkStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const bars = [el.bar1, el.bar2, el.bar3, el.bar4];
  bars.forEach(bar => bar.className = 'h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700');

  if (password.length === 0) {
    el.strengthText.textContent = 'Password strength';
    el.strengthText.className = 'text-xs font-medium text-slate-500';
  } else if (score <= 1) {
    el.bar1.className = 'h-1.5 flex-1 rounded-full bg-red-500';
    el.strengthText.textContent = 'Weak';
    el.strengthText.className = 'text-xs font-medium text-red-500';
  } else if (score === 2) {
    el.bar1.className = 'h-1.5 flex-1 rounded-full bg-amber-500';
    el.bar2.className = 'h-1.5 flex-1 rounded-full bg-amber-500';
    el.strengthText.textContent = 'Fair';
    el.strengthText.className = 'text-xs font-medium text-amber-500';
  } else if (score === 3) {
    el.bar1.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
    el.bar2.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
    el.bar3.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
    el.strengthText.textContent = 'Good';
    el.strengthText.className = 'text-xs font-medium text-blue-500';
  } else {
    bars.forEach(bar => bar.className = 'h-1.5 flex-1 rounded-full bg-emerald-500');
    el.strengthText.textContent = 'Strong';
    el.strengthText.className = 'text-xs font-medium text-emerald-500';
  }
  return score === 4;
}

function renderMode() {
  if (mode === 'signup') {
    el.heading.textContent = 'Create your account';
    el.subheading.textContent = 'Join to save checklists and track progress.';
    el.fieldName.style.display = '';
    el.fieldUsername.style.display = '';
    el.fieldConfirm.style.display = '';
    el.strengthMeter.classList.remove('hidden');
    el.btnSubmit.textContent = 'Create Account';
    el.toggleText.textContent = 'Already have an account?';
    el.btnToggleMode.textContent = 'Sign In';
  } else {
    el.heading.textContent = 'Welcome back';
    el.subheading.textContent = 'Sign in to continue.';
    el.fieldName.style.display = 'none';
    el.fieldUsername.style.display = 'none';
    el.fieldConfirm.style.display = 'none';
    el.strengthMeter.classList.add('hidden');
    el.btnSubmit.textContent = 'Sign In';
    el.toggleText.textContent = "Don't have an account?";
    el.btnToggleMode.textContent = 'Sign Up';
  }
}

el.btnToggleMode.addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  renderMode();
});

el.password.addEventListener('input', (e) => {
  if (mode === 'signup') checkStrength(e.target.value);
});

el.togglePassword.addEventListener('click', () => {
  el.password.type = el.password.type === 'password' ? 'text' : 'password';
  el.togglePassword.textContent = el.password.type === 'password' ? 'Show' : 'Hide';
});

el.btnGoogle.addEventListener('click', async () => {
  try {
    el.btnGoogle.disabled = true;
    el.btnGoogle.innerHTML = 'Redirecting...';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard.html` }
    });
    if (error) throw error;
  } catch (err) {
    showToast('error', 'Google Sign-In failed', err.message);
    el.btnGoogle.disabled = false;
    el.btnGoogle.innerHTML = 'Continue with Google';
  }
});

$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = el.email.value.trim();
  const password = el.password.value;
  
  if (!email || !password) { showToast('error', 'Please fill all fields'); return; }

  el.btnSubmit.disabled = true;
  el.btnSubmit.textContent = 'Please wait...';

  try {
    if (mode === 'signup') {
      const name = el.fullName.value.trim();
      const username = el.username.value.trim();
      const confirmPass = el.confirmPassword.value;

      if (!name || !username) throw new Error("Name and Username are required.");
      if (!checkStrength(password)) throw new Error("Please create a strong password (8+ chars, uppercase, lowercase, number, symbol).");
      if (password !== confirmPass) throw new Error("Passwords do not match.");

      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) throw authError;

      if (authData.user) {
        await supabase.from('profiles').upsert({
          id: authData.user.id,
          full_name: name,
          username: username,
          plan: 'Free',
          role: 'user'
        });
      }

      showToast('success', 'Account created!', 'Redirecting...');
      setTimeout(() => (window.location.href = 'dashboard.html'), 1000);

    } else {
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

renderMode();
initAuth((user) => { if (user) window.location.href = 'dashboard.html'; });

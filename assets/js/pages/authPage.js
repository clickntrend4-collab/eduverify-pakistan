// ============================================================
// EduVerify Pakistan — Auth Page Logic (Modern with Strength)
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
  toggleConfirmPassword: $('#toggle-confirm-password'),
  btnSubmit: $('#btn-submit'),
  btnForgot: $('#btn-forgot'),
  toggleText: $('#toggle-text'),
  btnToggleMode: $('#btn-toggle-mode'),
  btnGoogle: $('#btn-google'),
  rememberWrapper: $('#remember-wrapper'),
  
  // Strength Meter Elements
  strengthMeter: $('#strength-meter'),
  bar1: $('#bar-1'),
  bar2: $('#bar-2'),
  bar3: $('#bar-3'),
  bar4: $('#bar-4'),
  strengthText: $('#strength-text'),
  reqLength: $('#req-length'),
  reqUpper: $('#req-upper'),
  reqLower: $('#req-lower'),
  reqNumber: $('#req-number'),
  reqSymbol: $('#req-symbol'),
};

let mode = 'signin'; // 'signin' | 'signup'
const params = new URLSearchParams(window.location.search);
if (params.get('mode') === 'signup') mode = 'signup';

// ==========================================
// PASSWORD STRENGTH LOGIC
// ==========================================
function checkPasswordStrength(password) {
  let score = 0;
  const reqs = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  // Update Checklist UI
  el.reqLength.innerHTML = `${reqs.length ? '✓' : '✗'} At least 8 characters`;
  el.reqLength.className = reqs.length ? 'text-emerald-600 font-medium' : 'text-slate-500';

  el.reqUpper.innerHTML = `${reqs.upper ? '✓' : '✗'} Uppercase letter (A-Z)`;
  el.reqUpper.className = reqs.upper ? 'text-emerald-600 font-medium' : 'text-slate-500';

  el.reqLower.innerHTML = `${reqs.lower ? '✓' : '✗'} Lowercase letter (a-z)`;
  el.reqLower.className = reqs.lower ? 'text-emerald-600 font-medium' : 'text-slate-500';

  el.reqNumber.innerHTML = `${reqs.number ? '✓' : '✗'} Number (0-9)`;
  el.reqNumber.className = reqs.number ? 'text-emerald-600 font-medium' : 'text-slate-500';

  el.reqSymbol.innerHTML = `${reqs.symbol ? '✓' : '✗'} Special character (!@#$%^&*)`;
  el.reqSymbol.className = reqs.symbol ? 'text-emerald-600 font-medium' : 'text-slate-500';

  // Calculate Score
  if (reqs.length) score++;
  if (reqs.upper && reqs.lower) score++;
  if (reqs.number) score++;
  if (reqs.symbol) score++;

  // Update Bars
  const bars = [el.bar1, el.bar2, el.bar3, el.bar4];
  bars.forEach(bar => bar.className = 'h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800');

  if (password.length > 0) {
    if (score <= 1) {
      el.bar1.className = 'h-1.5 flex-1 rounded-full bg-red-500';
      el.strengthText.textContent = 'Weak';
      el.strengthText.className = 'font-medium text-red-500';
    } else if (score === 2) {
      el.bar1.className = 'h-1.5 flex-1 rounded-full bg-amber-500';
      el.bar2.className = 'h-1.5 flex-1 rounded-full bg-amber-500';
      el.strengthText.textContent = 'Fair';
      el.strengthText.className = 'font-medium text-amber-500';
    } else if (score === 3) {
      el.bar1.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
      el.bar2.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
      el.bar3.className = 'h-1.5 flex-1 rounded-full bg-blue-500';
      el.strengthText.textContent = 'Good';
      el.strengthText.className = 'font-medium text-blue-500';
    } else if (score === 4) {
      el.bar1.className = 'h-1.5 flex-1 rounded-full bg-emerald-500';
      el.bar2.className = 'h-1.5 flex-1 rounded-full bg-emerald-500';
      el.bar3.className = 'h-1.5 flex-1 rounded-full bg-emerald-500';
      el.bar4.className = 'h-1.5 flex-1 rounded-full bg-emerald-500';
      el.strengthText.textContent = 'Strong';
      el.strengthText.className = 'font-medium text-emerald-500';
    }
  } else {
    el.strengthText.textContent = 'Password strength';
    el.strengthText.className = 'font-medium text-slate-500';
  }

  return score === 4; // Return true if all requirements met
}

// ==========================================
// UI LOGIC
// ==========================================
function renderMode() {
  if (mode === 'signup') {
    el.heading.textContent = 'Create your account';
    el.subheading.textContent = 'Join to save checklists and track progress.';
    el.fieldName.style.display = '';
    el.fieldUsername.style.display = '';
    el.fieldConfirm.style.display = '';
    el.strengthMeter.classList.remove('hidden');
    el.rememberWrapper.classList.add('hidden');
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
    el.rememberWrapper.classList.remove('hidden');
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
  if (mode === 'signup') checkPasswordStrength(e.target.value);
});

el.togglePassword.addEventListener('click', () => {
  el.password.type = el.password.type === 'password' ? 'text' : 'password';
  el.togglePassword.textContent = el.password.type === 'password' ? 'Show' : 'Hide';
});

el.toggleConfirmPassword.addEventListener('click', () => {
  el.confirmPassword.type = el.confirmPassword.type === 'password' ? 'text' : 'password';
  el.toggleConfirmPassword.textContent = el.confirmPassword.type === 'password' ? 'Show' : 'Hide';
});

// ==========================================
// FORM SUBMIT
// ==========================================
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
      
      const isStrong = checkPasswordStrength(password);
      if (!isStrong) throw new Error("Please create a strong password that meets all requirements.");
      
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

el.btnForgot.addEventListener('click', async () => {
  const email = el.email.value.trim();
  if (!email) { showToast('error', 'Please enter your email first.'); return; }
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth.html?mode=reset`,
  });
  if (error) showToast('error', 'Error', error.message);
  else showToast('success', 'Reset link sent!', 'Check your email.');
});

renderMode();
initAuth((user) => { if (user) window.location.href = 'dashboard.html'; });

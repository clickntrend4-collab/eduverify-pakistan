// ============================================================
// EduVerify Pakistan — Auth Page Logic
// ============================================================

import { showToast } from '../ui.js';
import {
  signUpWithPassword,
  signInWithPassword,
  sendMagicLink,
  verifyEmailOtp,
  sendPasswordReset,
  initAuth,
} from '../auth.js';

/* ---------- DOM ---------- */
const $ = (sel) => document.querySelector(sel);

const el = {
  heading: $('#auth-heading'),
  subheading: $('#auth-subheading'),
  tabPassword: $('#tab-password'),
  tabOtp: $('#tab-otp'),
  panelPassword: $('#panel-password'),
  panelOtp: $('#panel-otp'),
  fieldName: $('#field-name'),
  fullName: $('#full-name'),
  emailPw: $('#email-pw'),
  password: $('#password'),
  btnSubmitPw: $('#btn-submit-pw'),
  btnForgot: $('#btn-forgot'),
  emailOtp: $('#email-otp'),
  btnSendOtp: $('#btn-send-otp'),
  fieldOtpCode: $('#field-otp-code'),
  otpCode: $('#otp-code'),
  btnVerifyOtp: $('#btn-verify-otp'),
  toggleText: $('#toggle-text'),
  btnToggleMode: $('#btn-toggle-mode'),
};

/* ---------- STATE ---------- */
let mode = 'signin'; // 'signin' | 'signup'
let activeTab = 'password'; // 'password' | 'otp'

/* ---------- URL PARAMS ---------- */
const params = new URLSearchParams(window.location.search);
if (params.get('mode') === 'signup') mode = 'signup';

/* ---------- HELPERS ---------- */
function clearErrors() {
  document.querySelectorAll('.ev-error-text').forEach((n) => (n.textContent = ''));
  document.querySelectorAll('.ev-field').forEach((n) => n.classList.remove('ev-field-error'));
}

function showError(fieldId, message) {
  const err = document.querySelector(`[data-error-for="${fieldId}"]`);
  if (err) err.textContent = message;
  const field = document.getElementById(fieldId)?.closest('.ev-field');
  if (field) field.classList.add('ev-field-error');
}

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function renderMode() {
  if (mode === 'signup') {
    el.heading.textContent = 'Create your account';
    el.subheading.textContent = 'Sign up to save checklists, track progress, and request assistance.';
    el.fieldName.style.display = '';
    el.btnSubmitPw.textContent = 'Create Account';
    el.toggleText.textContent = 'Already have an account?';
    el.btnToggleMode.textContent = 'Sign In';
  } else {
    el.heading.textContent = 'Welcome back';
    el.subheading.textContent = 'Sign in to continue.';
    el.fieldName.style.display = 'none';
    el.btnSubmitPw.textContent = 'Sign In';
    el.toggleText.textContent = "Don't have an account?";
    el.btnToggleMode.textContent = 'Sign Up';
  }
}

function renderTab() {
  const isPw = activeTab === 'password';
  el.tabPassword.setAttribute('aria-selected', String(isPw));
  el.tabOtp.setAttribute('aria-selected', String(!isPw));

  el.tabPassword.classList.toggle('bg-white', isPw);
  el.tabPassword.classList.toggle('dark:bg-slate-700', isPw);
  el.tabPassword.classList.toggle('shadow-sm', isPw);
  el.tabPassword.classList.toggle('text-slate-600', !isPw);
  el.tabPassword.classList.toggle('dark:text-slate-300', !isPw);

  el.tabOtp.classList.toggle('bg-white', !isPw);
  el.tabOtp.classList.toggle('dark:bg-slate-700', !isPw);
  el.tabOtp.classList.toggle('shadow-sm', !isPw);
  el.tabOtp.classList.toggle('text-slate-600', isPw);
  el.tabOtp.classList.toggle('dark:text-slate-300', isPw);

  el.panelPassword.classList.toggle('hidden', !isPw);
  el.panelOtp.classList.toggle('hidden', isPw);
}

/* ---------- EVENTS ---------- */
el.tabPassword.addEventListener('click', () => { activeTab = 'password'; renderTab(); });
el.tabOtp.addEventListener('click', () => { activeTab = 'otp'; renderTab(); });

el.btnToggleMode.addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  clearErrors();
  renderMode();
});

/* Password form submit */
el.panelPassword.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const email = el.emailPw.value.trim();
  const password = el.password.value;
  const name = el.fullName?.value.trim() || '';

  let hasError = false;
  if (!isValidEmail(email)) { showError('email-pw', 'Enter a valid email address.'); hasError = true; }
  if (password.length < 6) { showError('password', 'Password must be at least 6 characters.'); hasError = true; }
  if (hasError) return;

  el.btnSubmitPw.disabled = true;
  el.btnSubmitPw.textContent = 'Please wait…';

  try {
    if (mode === 'signup') {
      const res = await signUpWithPassword(email, password, name);
      if (!res.ok) {
        showToast('error', 'Sign up failed', res.error);
      } else {
        showToast('success', 'Account created', 'Check your email to confirm, then sign in.');
        mode = 'signin';
        renderMode();
      }
    } else {
      const res = await signInWithPassword(email, password);
      if (!res.ok) {
        showToast('error', 'Sign in failed', res.error);
      } else {
        showToast('success', 'Signed in', 'Redirecting…');
        const redirect = params.get('redirect') || 'dashboard.html';
        setTimeout(() => (window.location.href = redirect), 600);
      }
    }
  } catch (err) {
    showToast('error', 'Error', err.message || 'Something went wrong.');
  } finally {
    el.btnSubmitPw.disabled = false;
    el.btnSubmitPw.textContent = mode === 'signup' ? 'Create Account' : 'Sign In';
  }
});

/* Send OTP */
el.btnSendOtp.addEventListener('click', async () => {
  clearErrors();
  const email = el.emailOtp.value.trim();
  if (!isValidEmail(email)) { showError('email-otp', 'Enter a valid email address.'); return; }

  el.btnSendOtp.disabled = true;
  el.btnSendOtp.textContent = 'Sending…';

  const res = await sendMagicLink(email);
  el.btnSendOtp.disabled = false;
  el.btnSendOtp.textContent = 'Send Magic Link / OTP';

  if (!res.ok) {
    showToast('error', 'Could not send', res.error);
    return;
  }

  showToast('success', 'Sent', 'Check your email for the link or 6-digit code.');
  el.fieldOtpCode.style.display = '';
  el.btnVerifyOtp.style.display = '';
});

/* Verify OTP */
el.panelOtp.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const email = el.emailOtp.value.trim();
  const token = el.otpCode.value.trim();

  if (!/^\d{6}$/.test(token)) {
    showError('otp-code', 'Enter the 6-digit code from your email.');
    return;
  }

  el.btnVerifyOtp.disabled = true;
  el.btnVerifyOtp.textContent = 'Verifying…';

  const res = await verifyEmailOtp(email, token);
  el.btnVerifyOtp.disabled = false;
  el.btnVerifyOtp.textContent = 'Verify & Sign In';

  if (!res.ok) {
    showToast('error', 'Verification failed', res.error);
    return;
  }

  showToast('success', 'Signed in', 'Redirecting…');
  const redirect = params.get('redirect') || 'dashboard.html';
  setTimeout(() => (window.location.href = redirect), 600);
});

/* Forgot password */
el.btnForgot.addEventListener('click', async () => {
  const email = el.emailPw.value.trim();
  if (!isValidEmail(email)) {
    showError('email-pw', 'Enter your email first, then click Forgot password.');
    return;
  }
  const res = await sendPasswordReset(email);
  if (!res.ok) {
    showToast('error', 'Could not send reset', res.error);
  } else {
    showToast('success', 'Reset email sent', 'Check your inbox.');
  }
});

/* ---------- BOOT ---------- */
renderMode();
renderTab();

// If already logged in, redirect straight to dashboard
initAuth((user) => {
  if (user) {
    const redirect = params.get('redirect') || 'dashboard.html';
    window.location.href = redirect;
  }
});

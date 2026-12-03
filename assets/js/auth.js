// ============================================================
// EduVerify Pakistan — Auth Logic
// Email/Password + Magic Link/OTP + Logout.
// ============================================================

import { supabase } from './supabaseClient.js';
import { setState, clearAuth } from './state.js';

/**
 * Sign up with email + password.
 * @returns {{ok:boolean, data?:any, error?:string}}
 */
export async function signUpWithPassword(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName || '' } },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

/**
 * Sign in with email + password.
 */
export async function signInWithPassword(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  setState({ user: data.user, session: data.session });
  return { ok: true, data };
}

/**
 * Send a magic link / OTP to the email.
 */
export async function sendMagicLink(email) {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + '/dashboard.html' },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

/**
 * Verify an email OTP code (6-digit).
 */
export async function verifyEmailOtp(email, token) {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });
  if (error) return { ok: false, error: error.message };
  setState({ user: data.user, session: data.session });
  return { ok: true, data };
}

/**
 * Send a password reset email.
 */
export async function sendPasswordReset(email) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/auth.html?mode=reset',
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

/**
 * Logout.
 */
export async function logout() {
  await supabase.auth.signOut();
  clearAuth();
  window.location.href = 'index.html';
}

/**
 * Load the profile row for a user.
 */
export async function loadProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (data) setState({ profile: data });
  return { ok: true, data };
}

/**
 * Initialize auth: attach session listener.
 * Call this once on app boot.
 * @param {(user:any|null) => void} onChange
 */
export async function initAuth(onChange) {
  const { data: { session } } = await supabase.auth.getSession();
  setState({ user: session?.user ?? null, session });
  if (session?.user) {
    await loadProfile(session.user.id);
  }

  supabase.auth.onAuthStateChange(async (_event, newSession) => {
    setState({ user: newSession?.user ?? null, session: newSession });
    if (newSession?.user) {
      await loadProfile(newSession.user.id);
    } else {
      clearAuth();
    }
    if (typeof onChange === 'function') onChange(newSession?.user ?? null);
  });
}

/**
 * Redirect to login if not authenticated.
 * Returns the current user or redirects.
 */
export async function requireAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'auth.html?redirect=' + encodeURIComponent(window.location.pathname);
    return null;
  }
  setState({ user: session.user, session });
  return session.user;
}

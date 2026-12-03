// ============================================================
// EduVerify Pakistan — Route Guards
// ============================================================

import { supabase } from './supabaseClient.js';
import { getState, setState } from './state.js';

/**
 * Require a logged-in user. Redirects to auth if not.
 * @returns {Promise<object|null>} user or null (after redirect)
 */
export async function requireAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const redirect = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `auth.html?redirect=${redirect}`;
    return null;
  }
  setState({ user: session.user, session });
  return session.user;
}

/**
 * Require an admin user. Redirects if not admin.
 * @returns {Promise<{user:object|null, isAdmin:boolean}>}
 */
export async function requireAdmin() {
  const user = await requireAuth();
  if (!user) return { user: null, isAdmin: false };

  const { data, error } = await supabase
    .from('user_admin_roles')
    .select('role_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    window.location.href = 'dashboard.html';
    return { user, isAdmin: false };
  }

  return { user, isAdmin: true };
}

/**
 * Check if the current user is an admin (no redirect).
 */
export async function checkIsAdmin() {
  const { user } = getState();
  if (!user) return false;
  const { data } = await supabase
    .from('user_admin_roles')
    .select('role_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();
  return !!data;
}

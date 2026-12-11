// ============================================================
// EduVerify Pakistan — Route Guards (Admin Only)
// ============================================================

import { supabase } from './supabaseClient.js';
import { getState } from './state.js';

export async function requireAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'auth.html?redirect=' + encodeURIComponent(window.location.pathname);
    return null;
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (!user) return null;

  // Check 1: Hardcoded Email (Creator)
  if (user.email === 'salahuddinranu@gmail.com') return user;

  // Check 2: Database Role
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role === 'admin') return user;

  // Agar dono fail ho jayein
  window.location.href = 'dashboard.html';
  return null;
}

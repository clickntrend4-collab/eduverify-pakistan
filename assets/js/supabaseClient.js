// ============================================================
// EduVerify Pakistan — Supabase Client (Fixed Session)
// ============================================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG } from './config.js';

export const supabase = createClient(
  CONFIG.SUPABASE_URL,
  CONFIG.SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true, // Session yaad rakhega
      autoRefreshToken: true, // Token khud refresh karega
      detectSessionInUrl: true,
    },
    global: {
      headers: { 'x-application-name': 'eduverify' },
    }
  }
);

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}

export async function signOut() {
  await supabase.auth.signOut();
}

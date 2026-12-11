// ============================================================
// EduVerify Pakistan — Visitor Tracking
// ============================================================

import { supabase } from './supabaseClient.js';
import { getState } from './state.js';

export async function trackVisit() {
  try {
    const { user } = getState();
    let visitorId = localStorage.getItem('ev_visitor_id');
    
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('ev_visitor_id', visitorId);
    }

    // Basic device info
    const device = window.innerWidth < 768 ? 'Mobile' : 'Desktop';
    const browser = navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Firefox') ? 'Firefox' : 'Other';
    const os = navigator.userAgent.includes('Win') ? 'Windows' : navigator.userAgent.includes('Mac') ? 'Mac' : 'Other';

    const { error: visitorError } = await supabase.from('visitors').upsert({
      visitor_id: visitorId,
      user_id: user?.id || null,
      last_visit: new Date().toISOString(),
      pages_visited: 1,
      referrer: document.referrer || 'Direct',
      device,
      browser,
      os
    }, { onConflict: 'visitor_id' });

    if (!visitorError) {
      await supabase.from('page_views').insert({
        visitor_id: visitorId,
        page_path: window.location.pathname
      });
    }
  } catch (err) {
    console.error('Analytics error:', err);
  }
}

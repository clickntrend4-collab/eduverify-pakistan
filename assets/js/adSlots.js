// ============================================================
// EduVerify Pakistan — Ad Slot Manager (Pro Support)
// ============================================================

import { supabase } from './supabaseClient.js';
import { getState } from './state.js';

const DEFAULT_HEIGHTS = {
  'top-leaderboard': 90,
  'in-content': 120,
  'sidebar': 300,
  'footer': 90,
  'dashboard-bottom': 90,
};

const SLOT_CONTENT = {};

export async function initAdSlots() {
  const { user } = getState();
  
  // Check if user is Pro
  let isPro = false;
  if (user) {
    const { data } = await supabase.from('profiles').select('plan').eq('id', user.id).single();
    if (data?.plan === 'Pro' || user.email === 'salahuddinranu@gmail.com') {
      isPro = true;
    }
  }

  document.querySelectorAll('[data-ad-slot]').forEach((el) => {
    const slot = el.getAttribute('data-ad-slot');
    const height = DEFAULT_HEIGHTS[slot] || 90;

    // Agar Pro hai to ads hide kar dein
    if (isPro) {
      el.style.display = 'none';
      return;
    }

    el.style.minHeight = `${height}px`;
    el.style.height = `${height}px`;

    if (SLOT_CONTENT[slot]) {
      el.innerHTML = SLOT_CONTENT[slot];
      el.style.border = 'none';
    } else {
      el.classList.add('grid', 'place-items-center', 'text-xs', 'text-slate-400');
      el.classList.add('border', 'border-dashed', 'border-slate-300', 'dark:border-slate-700', 'rounded-lg');
      if (!el.textContent.trim()) {
        el.textContent = `Advertisement Slot — ${slot.replace(/-/g, ' ')}`;
      }
    }
  });
}

export function setSlotContent(slot, html) {
  SLOT_CONTENT[slot] = html;
  initAdSlots();
}

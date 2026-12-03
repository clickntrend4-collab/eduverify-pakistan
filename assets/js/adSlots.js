// ============================================================
// EduVerify Pakistan — Ad Slot Manager
// Manages ad containers with CLS protection + future injection.
// ============================================================

// Default heights (px) per slot type, for CLS protection.
const DEFAULT_HEIGHTS = {
  'top-leaderboard': 90,
  'in-content': 120,
  'sidebar': 300,
  'footer': 90,
  'dashboard-bottom': 90,
};

// Configurable: set this to false to hide all ads globally.
let ADS_ENABLED = true;

// Optional: map slot name -> HTML to inject (AdSense snippet, custom ad, etc.)
const SLOT_CONTENT = {
  // Example:
  // 'top-leaderboard': '<ins class="adsbygoogle" ...></ins>',
};

/**
 * Apply heights + labels to all ad slots on the page.
 * Call once on each page boot.
 */
export function initAdSlots() {
  document.querySelectorAll('[data-ad-slot]').forEach((el) => {
    const slot = el.getAttribute('data-ad-slot');
    const height = DEFAULT_HEIGHTS[slot] || 90;

    if (!ADS_ENABLED) {
      el.style.display = 'none';
      return;
    }

    // Ensure fixed height to prevent layout shift
    el.style.minHeight = `${height}px`;
    el.style.height = `${height}px`;

    // If content configured for this slot, inject it
    if (SLOT_CONTENT[slot]) {
      el.innerHTML = SLOT_CONTENT[slot];
      el.style.border = 'none';
      el.style.background = 'transparent';
    } else {
      // Placeholder state (no ads configured yet)
      el.classList.add('grid', 'place-items-center', 'text-xs', 'text-slate-400');
      el.classList.add('border', 'border-dashed', 'border-slate-300', 'dark:border-slate-700', 'rounded-lg');
      if (!el.textContent.trim()) {
        el.textContent = `Advertisement Slot — ${slot.replace(/-/g, ' ')}`;
      }
    }
  });
}

/**
 * Enable or disable all ad slots.
 * @param {boolean} enabled
 */
export function setAdsEnabled(enabled) {
  ADS_ENABLED = !!enabled;
  initAdSlots();
}

/**
 * Register content for a slot at runtime.
 * @param {string} slot
 * @param {string} html
 */
export function setSlotContent(slot, html) {
  SLOT_CONTENT[slot] = html;
  initAdSlots();
}

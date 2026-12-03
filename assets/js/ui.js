// ============================================================
// EduVerify Pakistan — UI Helpers
// Toasts, modals, skeletons, formatting, escaping.
// ============================================================

/* ---------- TOASTS ---------- */
function ensureToastContainer() {
  let el = document.getElementById('ev-toast-container');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ev-toast-container';
    document.body.appendChild(el);
  }
  return el;
}

const TOAST_ICONS = {
  success: '✓',
  error: '✕',
  info: 'i',
  warn: '!',
};

/**
 * Show a toast notification.
 * @param {'success'|'error'|'info'|'warn'} type
 * @param {string} title
 * @param {string} [message]
 * @param {number} [durationMs=4000]
 */
export function showToast(type, title, message = '', durationMs = 4000) {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `ev-toast ev-toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="ev-toast-icon">${TOAST_ICONS[type] || 'i'}</span>
    <div class="ev-toast-body">
      <div class="ev-toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="ev-toast-msg">${escapeHtml(message)}</div>` : ''}
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 180ms, transform 180ms';
    setTimeout(() => toast.remove(), 200);
  }, durationMs);
}

/* ---------- MODAL ---------- */
/**
 * Open a modal. Returns a close function.
 * @param {{title:string, body:string, confirmText?:string, cancelText?:string, onConfirm?:Function}} opts
 * @returns {() => void}
 */
export function openModal(opts) {
  const backdrop = document.createElement('div');
  backdrop.className = 'ev-modal-backdrop';
  backdrop.innerHTML = `
    <div class="ev-modal" role="dialog" aria-modal="true" aria-labelledby="ev-modal-title">
      <h2 id="ev-modal-title" class="ev-modal-title">${escapeHtml(opts.title || '')}</h2>
      <div class="ev-modal-body">${opts.body || ''}</div>
      <div class="ev-modal-actions">
        <button class="ev-btn ev-btn-secondary" data-role="cancel">${escapeHtml(opts.cancelText || 'Cancel')}</button>
        <button class="ev-btn ev-btn-primary" data-role="confirm">${escapeHtml(opts.confirmText || 'Confirm')}</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
  };

  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-role="cancel"]').addEventListener('click', close);
  backdrop.querySelector('[data-role="confirm"]').addEventListener('click', () => {
    if (typeof opts.onConfirm === 'function') opts.onConfirm();
    close();
  });

  return close;
}

/* ---------- SKELETON ---------- */
/**
 * Generate N skeleton lines.
 * @param {number} count
 * @param {string} [height='1rem']
 */
export function skeletonLines(count = 3, height = '1rem') {
  let html = '';
  for (let i = 0; i < count; i++) {
    html += `<div class="ev-skeleton" style="height:${height};margin-bottom:0.5rem;"></div>`;
  }
  return html;
}

/* ---------- HTML ESCAPE ---------- */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ---------- DATE FORMAT ---------- */
export function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/* ---------- STATUS BADGE ---------- */
/**
 * Render a verification status badge.
 * @param {'Verified'|'Needs Review'|'Outdated'|'Unverified'} status
 */
export function verificationBadge(status) {
  const map = {
    Verified: 'verified',
    'Needs Review': 'review',
    Outdated: 'outdated',
    Unverified: 'unverified',
  };
  const cls = map[status] || 'unverified';
  return `<span class="ev-badge ev-badge-${cls}">${escapeHtml(status || 'Unverified')}</span>`;
}

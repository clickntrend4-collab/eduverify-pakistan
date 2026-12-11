/* ---------- LOGOUT CONFIRMATION MODAL ---------- */
export function showLogoutConfirmation(onConfirm) {
  const backdrop = document.createElement('div');
  backdrop.className = 'fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in';
  backdrop.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 dark:border-slate-800 p-6 text-center">
      <div class="w-16 h-16 mx-auto bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mb-4">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
      </div>
      <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Sign Out?</h3>
      <p class="text-sm text-slate-500 dark:text-slate-400 mb-6">Are you sure you want to sign out of your account?</p>
      <div class="flex gap-3">
        <button id="cancel-logout" class="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">Cancel</button>
        <button id="confirm-logout" class="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-lg shadow-rose-500/30 transition">Sign Out</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  document.getElementById('cancel-logout').addEventListener('click', () => backdrop.remove());
  document.getElementById('confirm-logout').addEventListener('click', () => {
    backdrop.remove();
    if (typeof onConfirm === 'function') onConfirm();
  });
}

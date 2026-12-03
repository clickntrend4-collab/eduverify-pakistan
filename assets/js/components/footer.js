// ============================================================
// EduVerify Pakistan — Footer Component
// Renders into <div id="ev-footer"></div>
// ============================================================

import { CONFIG } from '../config.js';

const HTML = `
<footer class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-16">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">

      <div>
        <div class="flex items-center gap-2 font-bold">
          <span class="w-8 h-8 rounded-lg bg-blue-700 text-white grid place-items-center text-sm font-black">EV</span>
          <span>EduVerify <span class="text-blue-700 dark:text-blue-400">Pakistan</span></span>
        </div>
        <p class="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Independent guidance for academic verification, attestation, and equivalence.
        </p>
      </div>

      <div>
        <h4 class="text-sm font-semibold mb-3">Platform</h4>
        <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <li><a href="index.html" class="hover:text-blue-700 dark:hover:text-blue-400">Home</a></li>
          <li><a href="index.html#authorities" class="hover:text-blue-700 dark:hover:text-blue-400">Authorities</a></li>
          <li><a href="wizard.html" class="hover:text-blue-700 dark:hover:text-blue-400">Find My Process</a></li>
          <li><a href="dashboard.html" class="hover:text-blue-700 dark:hover:text-blue-400">Dashboard</a></li>
        </ul>
      </div>

      <div>
        <h4 class="text-sm font-semibold mb-3">Account</h4>
        <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <li><a href="auth.html" class="hover:text-blue-700 dark:hover:text-blue-400">Sign In</a></li>
          <li><a href="auth.html?mode=signup" class="hover:text-blue-700 dark:hover:text-blue-400">Sign Up</a></li>
        </ul>
      </div>

      <div>
        <h4 class="text-sm font-semibold mb-3">Legal</h4>
        <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <li><a href="index.html#legal" class="hover:text-blue-700 dark:hover:text-blue-400">Disclaimer</a></li>
          <li><a href="index.html#legal" class="hover:text-blue-700 dark:hover:text-blue-400">Privacy</a></li>
        </ul>
      </div>

    </div>

    <div class="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
      <p>© <span id="ev-footer-year"></span> ${CONFIG.APP_NAME}. Independent private platform.</p>
      <p class="text-center sm:text-right max-w-xl">
        We are NOT a government body. Final authority rests with HEC, IBCC, FBISE, BISE Mirpur AJK, or the respective institution.
      </p>
    </div>
  </div>
</footer>
`;

/**
 * Mount the footer into #ev-footer.
 */
export function mountFooter() {
  const mount = document.getElementById('ev-footer');
  if (!mount) return;
  mount.innerHTML = HTML;
  const yearEl = document.getElementById('ev-footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

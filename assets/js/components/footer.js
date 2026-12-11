// ============================================================
// EduVerify Pakistan — Footer Component (Full Links)
// ============================================================

const HTML = `
<footer class="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pt-16 pb-8 mt-auto">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
      
      <div class="col-span-2 md:col-span-1">
        <a href="index.html" class="flex items-center gap-2 font-bold text-xl mb-4">
          <span class="w-8 h-8 rounded-lg bg-blue-700 text-white grid place-items-center text-sm font-black">EV</span>
          <span>EduVerify Pakistan</span>
        </a>
        <p class="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">Independent guidance for academic verification in Pakistan.</p>
      </div>

      <div>
        <h4 class="font-bold text-slate-900 dark:text-white mb-4">Platform</h4>
        <ul class="space-y-3 text-sm text-slate-500 dark:text-slate-400">
          <li><a href="index.html" class="hover:text-blue-600 transition">Home</a></li>
          <li><a href="index.html#authorities" class="hover:text-blue-600 transition">Authorities</a></li>
          <li><a href="wizard.html" class="hover:text-blue-600 transition">Find My Process</a></li>
          <li><a href="checklist.html" class="hover:text-blue-600 transition">Checklist</a></li>
        </ul>
      </div>

      <div>
        <h4 class="font-bold text-slate-900 dark:text-white mb-4">Company</h4>
        <ul class="space-y-3 text-sm text-slate-500 dark:text-slate-400">
          <li><a href="about.html" class="hover:text-blue-600 transition">About Us</a></li>
          <li><a href="contact.html" class="hover:text-blue-600 transition">Contact Us</a></li>
          <li><a href="reviews.html" class="hover:text-blue-600 transition">Reviews</a></li>
        </ul>
      </div>

      <div>
        <h4 class="font-bold text-slate-900 dark:text-white mb-4">Legal & Help</h4>
        <ul class="space-y-3 text-sm text-slate-500 dark:text-slate-400">
          <li><a href="privacy.html" class="hover:text-blue-600 transition">Privacy Policy</a></li>
          <li><a href="terms.html" class="hover:text-blue-600 transition">Terms & Conditions</a></li>
          <li><a href="disclaimer.html" class="hover:text-blue-600 transition">Disclaimer</a></li>
          <li><a href="faq.html" class="hover:text-blue-600 transition">FAQs</a></li>
        </ul>
      </div>

    </div>
    
    <div class="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
      <p>© <span id="year"></span> EduVerify Pakistan. Created by Salahuddin Ranu.</p>
      <p class="text-xs text-center md:text-right">This is an independent platform. Not affiliated with any government body.</p>
    </div>
  </div>
</footer>
`;

export function mountFooter() {
  const mount = document.getElementById('ev-footer');
  if (!mount) return;
  mount.innerHTML = HTML;
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

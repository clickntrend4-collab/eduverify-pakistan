// ============================================================
// Tailwind Configuration (Forces Dark Mode)
// ============================================================

window.tailwind = window.tailwind || {};
window.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
    }
  }
};

// ============================================================
// EduVerify Pakistan — Chat Auto-Loader
// Loads and mounts the chat widget on every page.
// ============================================================

import { mountChat } from './components/chat.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => mountChat());
} else {
  mountChat();
}

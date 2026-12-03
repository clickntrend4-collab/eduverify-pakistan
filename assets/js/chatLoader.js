// ============================================================
// EduVerify Pakistan — Chat Auto-Loader
// Ek line se chat widget har page par mount ho jata hai.
// Khud hi <div id="ev-chat"> bana leta hai.
// ============================================================

import { mountChat } from './components/chat.js';

function ensureChatContainer() {
  if (document.getElementById('ev-chat')) return;
  const div = document.createElement('div');
  div.id = 'ev-chat';
  document.body.appendChild(div);
}

function boot() {
  ensureChatContainer();
  mountChat();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

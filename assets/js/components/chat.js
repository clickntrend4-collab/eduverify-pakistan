
// ============================================================
// EduVerify Pakistan — AI Chat Widget
// Complete frontend chat connection
// ============================================================

import { CONFIG } from '../config.js';
import { escapeHtml } from '../ui.js';

const STORAGE_KEY = 'ev_chat_history';

let messages = [];
let isOpen = false;
let isSending = false;

export function mountChat() {
  const mount = document.getElementById('ev-chat');
  if (!mount) return;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    messages = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(messages)) messages = [];
  } catch {
    messages = [];
  }

  mount.innerHTML = `
    <button id="ev-chat-fab"
      aria-label="Open AI assistant"
      class="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-lg grid place-items-center transition">

      <svg id="ev-chat-icon" class="w-6 h-6"
        fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round"
          stroke-width="2"
          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
      </svg>

      <svg id="ev-chat-close-icon" class="w-6 h-6 hidden"
        fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round"
          stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
      </svg>
    </button>

    <div id="ev-chat-panel"
      class="fixed bottom-24 right-5 z-50 w-[340px] sm:w-[380px] h-[500px] max-h-[80vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden hidden">

      <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">

        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-blue-700 text-white grid place-items-center text-xs font-bold">AI</div>

          <div>
            <div class="text-sm font-semibold">EduVerify Assistant</div>
            <div class="text-xs text-emerald-600 dark:text-emerald-400">
              ● AI Assistant · EN / Roman Urdu / اردو
            </div>
          </div>
        </div>

        <button id="ev-chat-clear"
          class="text-xs text-slate-500 hover:text-red-600 transition">
          Clear
        </button>
      </div>

      <div id="ev-chat-messages"
        class="flex-1 overflow-y-auto p-4 space-y-3"></div>

      <form id="ev-chat-form"
        class="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">

        <div class="flex items-end gap-2">
          <textarea id="ev-chat-input"
            rows="1"
            placeholder="Ask anything…"
            class="ev-input flex-1 resize-none text-sm"
            style="min-height:40px;max-height:120px;"></textarea>

          <button type="submit"
            id="ev-chat-send"
            class="w-10 h-10 rounded-lg bg-blue-700 hover:bg-blue-800 text-white grid place-items-center disabled:opacity-50 transition">

            <svg class="w-4 h-4" fill="none"
              stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round"
                stroke-width="2"
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </div>

        <p class="mt-2 text-[10px] text-slate-400 dark:text-slate-500 leading-tight">
          AI can make mistakes. Never share passwords, OTPs, or CNICs.
        </p>
      </form>
    </div>
  `;

  document.getElementById('ev-chat-fab')
    .addEventListener('click', toggleOpen);

  document.getElementById('ev-chat-form')
    .addEventListener('submit', handleSend);

  document.getElementById('ev-chat-clear')
    .addEventListener('click', clearChat);

  const input = document.getElementById('ev-chat-input');

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height =
      Math.min(input.scrollHeight, 120) + 'px';
  });

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend(event);
    }
  });

  renderMessages();

  if (messages.length === 0) {
    addMessage(
      'assistant',
      'Assalam-o-Alaikum! 👋 Main EduVerify assistant hoon. HEC, IBCC, FBISE, ya BISE Mirpur AJK ke baare mein kuch bhi poochein — English, Roman Urdu, ya Urdu mein.'
    );
  }
}

function toggleOpen() {
  isOpen = !isOpen;

  document.getElementById('ev-chat-panel')
    .classList.toggle('hidden', !isOpen);

  document.getElementById('ev-chat-icon')
    .classList.toggle('hidden', isOpen);

  document.getElementById('ev-chat-close-icon')
    .classList.toggle('hidden', !isOpen);

  if (isOpen) {
    document.getElementById('ev-chat-input')?.focus();
    scrollToBottom();
  }
}

function addMessage(role, content) {
  messages.push({
    role,
    content,
    ts: Date.now()
  });

  saveHistory();
  renderMessages();
}

function renderMessages() {
  const container =
    document.getElementById('ev-chat-messages');

  if (!container) return;

  container.innerHTML = messages.map(message => {
    const isUser = message.role === 'user';

    return `
      <div class="flex ${isUser ? 'justify-end' : 'justify-start'}">
        <div class="max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
          isUser
            ? 'bg-blue-700 text-white rounded-br-sm'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
        }">
          ${escapeHtml(message.content).replace(/\n/g, '<br>')}
        </div>
      </div>
    `;
  }).join('');

  scrollToBottom();
}

function scrollToBottom() {
  const container =
    document.getElementById('ev-chat-messages');

  if (container) {
    container.scrollTop = container.scrollHeight;
  }
}

function saveHistory() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(messages.slice(-50))
    );
  } catch (error) {
    console.warn('Chat history could not be saved:', error);
  }
}

function clearChat() {
  messages = [];
  saveHistory();
  renderMessages();

  addMessage(
    'assistant',
    'Chat cleared. Kaise madad kar sakta hoon?'
  );
}

async function handleSend(event) {
  event.preventDefault();

  if (isSending) return;

  const input = document.getElementById('ev-chat-input');
  const sendBtn = document.getElementById('ev-chat-send');
  const container =
    document.getElementById('ev-chat-messages');

  const content = input.value.trim();

  if (!content) return;

  input.value = '';
  input.style.height = 'auto';

  addMessage('user', content);

  isSending = true;
  sendBtn.disabled = true;

  const typingEl = document.createElement('div');

  typingEl.id = 'ev-chat-typing';
  typingEl.className = 'flex justify-start';

  typingEl.innerHTML = `
    <div class="px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 rounded-bl-sm">
      <div class="flex gap-1">
        <span class="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"></span>
        <span class="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style="animation-delay:0.15s"></span>
        <span class="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style="animation-delay:0.3s"></span>
      </div>
    </div>
  `;

  container.appendChild(typingEl);
  scrollToBottom();

  try {
    const response = await fetch(CONFIG.AI_WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: messages.slice(-10).map(message => ({
          role: message.role,
          content: message.content
        }))
      })
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('Worker returned an invalid response.');
    }

    if (!response.ok) {
      throw new Error(
        data.error || `Worker error: ${response.status}`
      );
    }

    if (!data.reply) {
      throw new Error('AI returned an empty response.');
    }

    addMessage('assistant', data.reply);

  } catch (error) {
    console.error('EduVerify AI Error:', error);

    let message = 'AI assistant se connection nahi ho saka. ';

    if (error.name === 'TypeError') {
      message += 'Network, CORS ya Worker URL check karein.';
    } else {
      message += error.message;
    }

    addMessage('assistant', message);

  } finally {
    typingEl.remove();
    isSending = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

export default { mountChat };

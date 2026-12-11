// ============================================================
// EduVerify Pakistan — Pricing & Upgrade Logic
// ============================================================

import { mountHeader } from '../components/header.js';
import { requireAuth } from '../auth.js';
import { supabase } from '../supabaseClient.js';
import { getState } from '../state.js';
import { showToast } from '../ui.js';

const $ = (sel) => document.querySelector(sel);

async function boot() {
  const user = await requireAuth();
  if (!user) return;
  
  mountHeader();
  
  // Check if already Pro
  const { data: profile } = await supabase.from('profiles').select('plan').eq('id', user.id).single();
  if (profile?.plan === 'Pro') {
    $('#btn-go-pro').textContent = 'You are already Pro ✓';
    $('#btn-go-pro').disabled = true;
    $('#btn-go-pro').className = 'w-full py-3.5 rounded-xl bg-emerald-100 text-emerald-700 font-bold cursor-not-allowed';
    return;
  }

  $('#btn-go-pro').addEventListener('click', () => {
    $('#payment-section').classList.remove('hidden');
    $('#btn-go-pro').textContent = 'Scroll down to pay ↓';
    $('#btn-go-pro').disabled = true;
    $('#payment-section').scrollIntoView({ behavior: 'smooth' });
  });

  $('#payment-form').addEventListener('submit', handlePaymentSubmit);
}

async function handlePaymentSubmit(e) {
  e.preventDefault();
  const { user } = getState();
  
  const method = $('#pay-method').value;
  const tid = $('#pay-tid').value.trim();
  const file = $('#pay-receipt').files[0];

  if (!method || !tid || !file) {
    showToast('error', 'Please fill all fields and upload receipt.');
    return;
  }

  const btn = $('#btn-submit-payment');
  btn.disabled = true;
  btn.textContent = 'Uploading...';

  try {
    // 1. Upload Receipt to Supabase Storage
    const fileExt = file.name.split('.').pop();
    const fileName = `pro-${user.id}-${Date.now()}.${fileExt}`;
    const { error: uploadError } = await supabase.storage.from('payment_proofs').upload(fileName, file);

    if (uploadError) throw uploadError;

    // 2. Get Public URL
    const { data: urlData } = supabase.storage.from('payment_proofs').getPublicUrl(fileName);
    const receiptUrl = urlData.publicUrl;

    // 3. Save to Database
    const { error: dbError } = await supabase.from('pro_payments').insert({
      user_id: user.id,
      amount_pkr: 1500,
      method: method,
      transaction_id: tid,
      receipt_url: receiptUrl,
      status: 'Pending'
    });

    if (dbError) throw dbError;

    showToast('success', 'Payment proof submitted!', 'Admin will review it within 24 hours.');
    $('#payment-form').reset();
    $('#payment-section').innerHTML = `
      <div class="text-center py-10">
        <div class="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">✓</div>
        <h3 class="text-xl font-bold mb-2">Proof Submitted!</h3>
        <p class="text-slate-500">Your payment is under review. You will be upgraded to Pro once approved.</p>
        <a href="dashboard.html" class="ev-btn ev-btn-primary mt-6 inline-block">Back to Dashboard</a>
      </div>
    `;
  } catch (err) {
    showToast('error', 'Failed to submit', err.message);
    btn.disabled = false;
    btn.textContent = 'Submit Proof';
  }
}

boot();

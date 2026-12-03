// ============================================================
// EduVerify Pakistan — Configuration
// ⚠️ Only anon public key is safe here. NEVER put service_role key.
// ============================================================

export const CONFIG = {
  // Supabase
  SUPABASE_URL: 'https://gyiqrkyhaamicginjdoq.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5aXFya3loYWFtaWNnaW5qZG9xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyOTc0MzYsImV4cCI6MjExMTg3MzQzNn0.lt9DdyjEt_4bCcslWJXQ3QC45D8kZ4X0gLoqeHbQMR0',

  // Cloudflare Worker (AI assistant)
  AI_WORKER_URL: 'https://eduverify-pakistan.clickntrend4.workers.dev',

  // App info
  APP_NAME: 'EduVerify Pakistan',
  APP_SHORT: 'EduVerify',
  DEFAULT_LANG: 'en',

  // Routes (relative to site root)
  ROUTES: {
    home: 'index.html',
    auth: 'auth.html',
    dashboard: 'dashboard.html',
    authority: 'authority.html',
    wizard: 'wizard.html',
  },

  // Legal notice (used across pages)
  LEGAL_NOTICE:
    'EduVerify Pakistan is an independent private guidance platform. It is NOT a government body, ministry, board, or official portal of HEC, IBCC, FBISE, or BISE Mirpur AJK. Final authority rests with the respective official institution. We never ask for portal passwords, OTPs, or bank PINs.',
};

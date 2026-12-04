export default {
  async fetch(request, env) {
    // 1. CORS Headers (Taake website connect ho sake)
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // 2. Browser ka preflight request handle karein
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // 3. Sirf POST request allow karein
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    try {
      // 4. Frontend se messages receive karein
      const { messages } = await request.json();
      
      if (!messages || !Array.isArray(messages)) {
        throw new Error("Invalid messages format");
      }

      // 5. Gemini API Call
      const apiKey = env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing in Cloudflare settings");
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: messages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }]
            })),
            systemInstruction: {
              parts: [{ text: 'You are the EduVerify Pakistan assistant. Answer in English, Roman Urdu, or Urdu as the user asks. NEVER ask for passwords, OTPs, or CNICs. Always mention that EduVerify is an independent private platform, not a government body.' }]
            }
          })
        }
      );

      const data = await response.json();

      // 6. Agar Gemini API error de
      if (!response.ok) {
        throw new Error(data.error?.message || 'Gemini API error');
      }

      // 7. Jawab extract karein
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, koi jawab nahi mila.';

      // 8. Frontend ko jawab wapas bhejein
      return new Response(JSON.stringify({ reply }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });

    } catch (err) {
      // 9. Error handle karein
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }
};

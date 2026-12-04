
const ALLOWED_ORIGIN = "https://eduverify-pakistan.pages.dev";
const MODEL = "gemini-3.8-flash";

function sendJSON(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");

    if (origin && origin !== ALLOWED_ORIGIN) {
      return new Response("Origin not allowed", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (request.method === "GET") {
      return sendJSON({
        ok: true,
        service: "EduVerify Pakistan AI",
        status: "online"
      });
    }

    if (request.method !== "POST") {
      return sendJSON({ error: "Method not allowed" }, 405);
    }

    try {
      if (!env.GEMINI_API_KEY) {
        return sendJSON({
          error: "GEMINI_API_KEY is missing in Worker secrets."
        }, 500);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return sendJSON({ error: "Invalid JSON request." }, 400);
      }

      if (!Array.isArray(body.messages)) {
        return sendJSON({ error: "Messages must be an array." }, 400);
      }

      const contents = [];

      for (const message of body.messages.slice(-10)) {
        if (
          !message ||
          typeof message.content !== "string" ||
          !message.content.trim()
        ) {
          continue;
        }

        const role =
          message.role === "assistant" ? "model" : "user";

        const text = message.content.trim();
        const previous = contents[contents.length - 1];

        if (previous && previous.role === role) {
          previous.parts[0].text += "\n" + text;
        } else {
          contents.push({
            role,
            parts: [{ text }]
          });
        }
      }

      while (contents.length && contents[0].role !== "user") {
        contents.shift();
      }

      if (!contents.length) {
        return sendJSON({ error: "No valid user message found." }, 400);
      }

      const apiURL =
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

      const geminiResponse = await fetch(apiURL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are EduVerify Pakistan's AI assistant.

Answer in English, Roman Urdu or Urdu according to the user's language.

Help with HEC, IBCC, FBISE and BISE Mirpur AJK processes.

Give simple, clear and useful answers.
Never claim to be a government official.
EduVerify Pakistan is an independent private guidance platform.
Never request passwords, OTPs, bank PINs or sensitive account credentials.
For uncertain official requirements, advise users to confirm with the relevant institution.`
            }]
          },
          contents,
          generationConfig: {
            maxOutputTokens: 2048
          }
        })
      });

      let result;

      try {
        result = await geminiResponse.json();
      } catch {
        return sendJSON({
          error: "Could not read Gemini API response."
        }, 502);
      }

      if (!geminiResponse.ok) {
        console.error(
          "Gemini API error:",
          geminiResponse.status,
          result.error?.message
        );

        return sendJSON({
          error: result.error?.message || "Gemini API request failed.",
          status: geminiResponse.status
        }, 502);
      }

      const reply = result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

      if (!reply) {
        return sendJSON({
          error: "Gemini returned an empty response."
        }, 502);
      }

      return sendJSON({ reply });

    } catch (error) {
      console.error("EduVerify Worker error:", error);

      return sendJSON({
        error: error.message || "Internal Worker error."
      }, 500);
    }
  }
};

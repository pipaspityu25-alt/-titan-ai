const ALLOWED_ORIGIN = "https://pipaspityu25-alt.github.io";
const MODEL = "@cf/meta/llama-3.1-8b-instruct";

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);

    if (url.pathname !== "/chat") {
      return Response.json({
        ok: true,
        service: "TITAN AI",
        status: "online"
      }, { headers });
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "POST required" },
        { status: 405, headers }
      );
    }

    if (origin && origin !== ALLOWED_ORIGIN) {
      return Response.json(
        { error: "Origin not allowed" },
        { status: 403, headers }
      );
    }

    if (!env.AI) {
      return Response.json(
        { error: "AI binding missing" },
        { status: 500, headers }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "Invalid JSON" },
        { status: 400, headers }
      );
    }

    const messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter(m =>
        m &&
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string"
      )
      .slice(-30)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 10000)
      }));

    if (!messages.length ||
        messages[messages.length - 1].role !== "user") {
      return Response.json(
        { error: "User message required" },
        { status: 400, headers }
      );
    }

    const prompt = [
      {
        role: "system",
        content: `Te TITAN AI vagy.
Magyarul kommunikálsz, intelligens, segítőkész és közvetlen vagy.
Értsd meg a kérdéseket, gondolkodj logikusan és adj részletes válaszokat.
Vedd figyelembe a beszélgetés korábbi üzeneteit.
Ne találj ki tényeket.
Ha nem tudsz valamit, mondd meg őszintén.
Ne állítsd, hogy korlátlan képességeid vannak.
Soha ne kérj jelszót vagy titkos API-kulcsot.
A válaszaid legyenek természetesek és könnyen érthetőek.`
      },
      ...messages
    ];

    try {
      const result = await env.AI.run(MODEL, {
        messages: prompt,
        max_tokens: 1800
      });

      const reply =
        result?.response ||
        result?.result?.response ||
        "Nem sikerült választ készíteni.";

      return Response.json({ reply }, { headers });

    } catch (error) {
      return Response.json(
        { error: "AI hiba: " + (error?.message || "unknown") },
        { status: 502, headers }
      );
    }
  }
};

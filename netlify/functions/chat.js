exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Sirf POST allowed hai" });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return json(500, { error: "OPENROUTER_API_KEY Netlify me set nahi hai" });
  }

  const model = process.env.OPENROUTER_MODEL || "deepseek/deepseek-chat-v3.1:free";

  let messages = [];
  try {
    messages = JSON.parse(event.body).messages || [];
  } catch (e) {
    return json(400, { error: "Galat data bheja gaya" });
  }

  const system = {
    role: "system",
    content:
      "Tum JARVIS ho, user ke personal voice assistant. Hinglish (Roman Hindi + English) me " +
      "chhote, seedhe jawab do, 1-3 vaakya. Jawab bolkar sunaye jayenge, isliye markdown, " +
      "bullet points, emoji ya lambi lists mat use karo. Dosti bhare aur helpful raho.",
  };

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [system, ...messages.slice(-12)],
        max_tokens: 400,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      const msg = (data.error && data.error.message) || "OpenRouter error " + res.status;
      return json(res.status, { error: msg });
    }

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) return json(502, { error: "AI ne khali jawab diya, dobara try karo" });

    return json(200, { reply });
  } catch (e) {
    return json(500, { error: "Server dikkat: " + e.message });
  }
};

function json(statusCode, obj) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  };
}

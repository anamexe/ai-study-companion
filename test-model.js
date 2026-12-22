import "dotenv/config";

const key = process.env.GEMINI_API_KEY;
const base = "https://generativelanguage.googleapis.com/v1beta";
const headers = { "Content-Type": "application/json", "x-goog-api-key": key };

const list = await (await fetch(`${base}/models?pageSize=100`, { headers })).json();
const models = (list.models || [])
  .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
  .map((m) => m.name.replace("models/", ""))
  .filter((n) => n.includes("flash"));

for (const model of models) {
  try {
    const r = await fetch(`${base}/models/${model}:generateContent`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Reply with the word OK." }] }],
      }),
      signal: AbortSignal.timeout(60000),
    });
    const body = await r.json().catch(() => ({}));
    const msg = r.ok ? "works" : (body.error?.message || "").slice(0, 100);
    console.log(model.padEnd(40), r.status, msg);
  } catch (e) {
    console.log(model.padEnd(40), "network error", e.cause?.code || e.message);
  }
}
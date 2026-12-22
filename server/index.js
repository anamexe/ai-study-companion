import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "30mb" }));

const PORT = process.env.PORT || 8787;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_CHARS = 60000;

// Structured-output schema: guarantees the JSON shape the UI expects.
const responseSchema = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    summary: { type: "STRING" },
    keyConcepts: { type: "ARRAY", items: { type: "STRING" } },
    flashcards: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { front: { type: "STRING" }, back: { type: "STRING" } },
        required: ["front", "back"],
      },
    },
    quiz: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          answerIndex: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "answerIndex", "explanation"],
      },
    },
  },
  required: ["title", "summary", "keyConcepts", "flashcards", "quiz"],
};

function buildPrompt(text, { cards, questions }) {
  return `You are an expert tutor. Analyse the study material below and produce:
- title: a short descriptive title
- summary: a clear 150-250 word summary in plain paragraphs (no markdown), written so it sounds natural when read aloud
- keyConcepts: 5-10 key terms or ideas
- flashcards: exactly ${cards} cards. "front" is a question or term, "back" a concise answer (max 2 sentences)
- quiz: exactly ${questions} multiple-choice questions, each with exactly 4 options, one correct answer (answerIndex is 0-3), and a one-sentence explanation. Spread correct answers across positions. Distractors must be plausible.

Only use facts from the material. Do not invent content.

--- MATERIAL START ---
${text}
--- MATERIAL END ---`;
}

app.post("/api/analyze", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set on the server." });
  }

  const raw = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (raw.length < 100) {
    return res.status(400).json({ error: "Not enough text to analyse. Try a longer document." });
  }
  const text = raw.slice(0, MAX_CHARS);
  const cards = Math.min(Math.max(Number(req.body.cards) || 10, 3), 20);
  const questions = Math.min(Math.max(Number(req.body.questions) || 8, 3), 15);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
    const r = await fetchWithRetry(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildPrompt(text, { cards, questions }) }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error("Gemini error:", r.status, detail);
      return res.status(502).json({ error: `LLM request failed (${r.status}).` });
    }

    const data = await r.json();
    const payload = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!payload) return res.status(502).json({ error: "LLM returned an empty response." });

    const parsed = JSON.parse(payload);

    // Defensive cleanup so a slightly-off model answer can't break the UI.
    parsed.quiz = (parsed.quiz || []).filter(
      (q) =>
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        Number.isInteger(q.answerIndex) &&
        q.answerIndex >= 0 &&
        q.answerIndex < q.options.length
    );
    parsed.flashcards = (parsed.flashcards || []).filter((c) => c.front && c.back);

    res.json({ ...parsed, truncated: raw.length > MAX_CHARS });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong while analysing your notes." });
  }
});
async function fetchWithRetry(url, options, tries = 3) {
    for (let attempt = 1; attempt <= tries; attempt++) {
      try {
        return await fetch(url, { ...options, signal: AbortSignal.timeout(90000) });
      } catch (err) {
        if (attempt === tries) throw err;
        console.warn(`Gemini request failed (attempt ${attempt}):`, err.cause?.code || err.message);
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }

app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
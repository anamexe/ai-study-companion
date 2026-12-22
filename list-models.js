import "dotenv/config";

const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {
  headers: { "x-goog-api-key": process.env.GEMINI_API_KEY },
});
const data = await r.json();
if (!r.ok) {
  console.error(r.status, JSON.stringify(data, null, 2));
} else {
  data.models
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .forEach((m) => console.log(m.name.replace("models/", "")));
}
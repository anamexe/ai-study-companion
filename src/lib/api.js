const MAX_CHARS = 60000; // keep in sync with the server

export async function analyzeText(text, options = {}) {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.slice(0, MAX_CHARS),
      truncated: text.length > MAX_CHARS,
      ...options,
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      data?.error || `Request failed (status ${res.status}). Check the server terminal.`
    );
  }
  return data;
}
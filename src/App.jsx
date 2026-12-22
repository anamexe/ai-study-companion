import { useState } from "react";
import Uploader from "./components/Uploader.jsx";
import Summary from "./components/Summary.jsx";
import Flashcards from "./components/Flashcards.jsx";
import Quiz from "./components/Quiz.jsx";
import { extractText } from "./lib/parseFile.js";
import { analyzeText } from "./lib/api.js";

const TABS = [
  { id: "summary", label: "Summary" },
  { id: "cards", label: "Flashcards" },
  { id: "quiz", label: "Quiz" },
];

export default function App() {
  const [phase, setPhase] = useState("idle"); // idle | parsing | analysing | ready
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("summary");
  const [docKey, setDocKey] = useState(0); // remount study views per document

  async function handleFile(file) {
    setError("");
    setFileName(file.name);
    try {
      setPhase("parsing");
      const text = await extractText(file);
      setPhase("analysing");
      const data = await analyzeText(text);
      setResult(data);
      setDocKey((k) => k + 1);
      setTab("summary");
      setPhase("ready");
    } catch (e) {
      setError(e.message || "Something went wrong.");
      setPhase(result ? "ready" : "idle");
    }
  }

  const busy = phase === "parsing" || phase === "analysing";

  return (
    <div className="app">
      <header className="hero">
        <h1>Smart Study Companion</h1>
        <p>Drop in lecture notes or a PDF. Get a summary you can listen to, flashcards, and a practice quiz.</p>
      </header>

      <main>
        {phase === "ready" && result ? (
          <>
            <div className="doc-bar">
              <span className="doc-name">📘 {fileName}</span>
              <button
                className="btn small"
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setResult(null);
                  setPhase("idle");
                }}
              >
                New document
              </button>
            </div>

            {result.truncated && (
              <p className="notice">This document was long, so only the first part was analysed.</p>
            )}

            <nav className="tabs" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`tab ${tab === t.id ? "active" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                  {t.id === "cards" && <span className="count">{result.flashcards.length}</span>}
                  {t.id === "quiz" && <span className="count">{result.quiz.length}</span>}
                </button>
              ))}
            </nav>

            <div key={docKey}>
              {tab === "summary" && (
                <Summary title={result.title} summary={result.summary} keyConcepts={result.keyConcepts} />
              )}
              {tab === "cards" && <Flashcards cards={result.flashcards} />}
              {tab === "quiz" && <Quiz questions={result.quiz} />}
            </div>
          </>
        ) : (
          <>
            <Uploader onFile={handleFile} disabled={busy} error={error} />
            {busy && (
              <div className="loading" role="status">
                <div className="spinner" />
                <p>
                  {phase === "parsing"
                    ? `Reading ${fileName}…`
                    : "Analysing with AI — building your summary, cards and quiz…"}
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
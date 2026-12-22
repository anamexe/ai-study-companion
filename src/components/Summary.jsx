import { useEffect, useRef, useState } from "react";

// Sentence-sized chunks: long utterances get cut off in Chrome, and chunking
// gives us pause/resume plus a progress indicator.
function chunkText(text) {
  return text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
}

export default function Summary({ title, summary, keyConcepts }) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [status, setStatus] = useState("idle"); // idle | playing | paused
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [progress, setProgress] = useState(0);
  const chunksRef = useRef([]);
  const indexRef = useRef(0);
  const rateRef = useRef(rate);
  const voiceRef = useRef(voiceURI);
  rateRef.current = rate;
  voiceRef.current = voiceURI;

  useEffect(() => {
    if (!supported) return;
    const load = () => {
      const list = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
      setVoices(list);
      setVoiceURI((cur) => cur || list.find((v) => v.default)?.voiceURI || list[0]?.voiceURI || "");
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  useEffect(() => () => window.speechSynthesis?.cancel(), [summary]);

  function speakFrom(i) {
    const chunks = chunksRef.current;
    if (i >= chunks.length) {
      setStatus("idle");
      setProgress(0);
      indexRef.current = 0;
      return;
    }
    indexRef.current = i;
    setProgress(Math.round((i / chunks.length) * 100));
    const u = new SpeechSynthesisUtterance(chunks[i]);
    u.rate = rateRef.current;
    const voice = window.speechSynthesis.getVoices().find((v) => v.voiceURI === voiceRef.current);
    if (voice) u.voice = voice;
    u.onend = () => {
      // onend also fires after cancel(); only continue while still "playing".
      if (chunksRef.current === chunks && window.__ttsActive) speakFrom(i + 1);
    };
    u.onerror = () => setStatus("idle");
    window.speechSynthesis.speak(u);
  }

  function play() {
    if (!supported) return;
    if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
      return;
    }
    window.speechSynthesis.cancel();
    const intro = `${title}. Summary. `;
    const concepts = keyConcepts.length ? ` Key concepts: ${keyConcepts.join(", ")}.` : "";
    chunksRef.current = chunkText(intro + summary + concepts);
    window.__ttsActive = true;
    setStatus("playing");
    speakFrom(0);
  }

  function pause() {
    window.speechSynthesis.pause();
    setStatus("paused");
  }

  function stop() {
    window.__ttsActive = false;
    window.speechSynthesis.cancel();
    setStatus("idle");
    setProgress(0);
  }

  // Restart the current sentence when speed/voice changes mid-playback.
  function restartCurrent() {
    if (status !== "playing") return;
    window.__ttsActive = false;
    window.speechSynthesis.cancel();
    setTimeout(() => {
      window.__ttsActive = true;
      speakFrom(indexRef.current);
    }, 50);
  }

  return (
    <section className="panel">
      <h2 className="panel-title">{title}</h2>

      {supported ? (
        <div className="player" role="group" aria-label="Listen to summary">
          {status === "playing" ? (
            <button className="btn primary" onClick={pause}>⏸ Pause</button>
          ) : (
            <button className="btn primary" onClick={play}>
              {status === "paused" ? "▶ Resume" : "🎧 Listen"}
            </button>
          )}
          {status !== "idle" && <button className="btn" onClick={stop}>■ Stop</button>}
          <label className="inline-field">
            Speed
            <select
              value={rate}
              onChange={(e) => {
                setRate(Number(e.target.value));
                rateRef.current = Number(e.target.value);
                restartCurrent();
              }}
            >
              {[0.8, 1, 1.25, 1.5, 1.75, 2].map((r) => (
                <option key={r} value={r}>{r}×</option>
              ))}
            </select>
          </label>
          {voices.length > 1 && (
            <label className="inline-field">
              Voice
              <select
                value={voiceURI}
                onChange={(e) => {
                  setVoiceURI(e.target.value);
                  voiceRef.current = e.target.value;
                  restartCurrent();
                }}
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>
                ))}
              </select>
            </label>
          )}
          <div className="progress" aria-hidden="true">
            <div style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : (
        <p className="muted">Text-to-speech isn't supported in this browser.</p>
      )}

      {summary.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="summary-text">{p}</p>
      ))}

      <h3 className="subhead">Key concepts</h3>
      <ul className="chips">
        {keyConcepts.map((k, i) => (
          <li key={i}>{k}</li>
        ))}
      </ul>
    </section>
  );
}
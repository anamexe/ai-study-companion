import { useEffect, useState, useCallback } from "react";

export default function Flashcards({ cards }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(() => new Set());
  const [order, setOrder] = useState(() => cards.map((_, i) => i));

  const card = cards[order[index]];

  const go = useCallback(
    (delta) => {
      setFlipped(false);
      setIndex((i) => (i + delta + order.length) % order.length);
    },
    [order.length]
  );

  const shuffle = () => {
    setFlipped(false);
    setIndex(0);
    setOrder((o) => [...o].sort(() => Math.random() - 0.5));
  };

  const toggleKnown = () => {
    const id = order[index];
    setKnown((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // Keyboard: space flips, arrows navigate.
  useEffect(() => {
    const onKey = (e) => {
      if (["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!cards.length) return <p className="muted">No flashcards were generated.</p>;

  const isKnown = known.has(order[index]);

  return (
    <section className="panel">
      <div className="fc-head">
        <span className="muted">
          Card {index + 1} of {cards.length} · {known.size} marked known
        </span>
        <button className="btn small" onClick={shuffle}>🔀 Shuffle</button>
      </div>

      <button
        className={`flip-scene ${flipped ? "is-flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Showing answer. Click to show question." : "Showing question. Click to reveal answer."}
      >
        <div className="flip-card">
          <div className="flip-face front">
            <span className="face-label">Question</span>
            <p>{card.front}</p>
            <span className="hint">Click or press space to flip</span>
          </div>
          <div className="flip-face back">
            <span className="face-label">Answer</span>
            <p>{card.back}</p>
          </div>
        </div>
      </button>

      <div className="fc-controls">
        <button className="btn" onClick={() => go(-1)}>← Prev</button>
        <button className={`btn ${isKnown ? "success" : ""}`} onClick={toggleKnown}>
          {isKnown ? "✓ Known" : "Mark as known"}
        </button>
        <button className="btn" onClick={() => go(1)}>Next →</button>
      </div>
    </section>
  );
}
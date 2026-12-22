import { useReducer } from "react";

const initial = (questions) => ({
  questions,
  current: 0,
  selected: null, // option index chosen for the current question
  score: 0,
  answers: [],
  done: false,
});

function reducer(state, action) {
  switch (action.type) {
    case "select": {
      if (state.selected !== null) return state; // lock after answering
      const q = state.questions[state.current];
      const correct = action.index === q.answerIndex;
      return {
        ...state,
        selected: action.index,
        score: state.score + (correct ? 1 : 0),
        answers: [...state.answers, { chosen: action.index, correct }],
      };
    }
    case "next": {
      const last = state.current === state.questions.length - 1;
      return last
        ? { ...state, done: true }
        : { ...state, current: state.current + 1, selected: null };
    }
    case "retry":
      return initial(action.questions);
    default:
      return state;
  }
}

export default function Quiz({ questions }) {
  const [state, dispatch] = useReducer(reducer, questions, initial);
  const { current, selected, score, done } = state;

  if (!questions.length) return <p className="muted">No quiz questions were generated.</p>;

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    const message =
      pct === 100 ? "Perfect score!" : pct >= 70 ? "Nice work." : pct >= 40 ? "Getting there." : "Worth another pass through the flashcards.";
    return (
      <section className="panel center">
        <div className="score-ring" style={{ "--pct": pct }}>
          <span>{pct}%</span>
        </div>
        <h2 className="panel-title">{score} / {questions.length} correct</h2>
        <p className="muted">{message}</p>
        <button
          className="btn primary"
          onClick={() =>
            dispatch({ type: "retry", questions: [...questions].sort(() => Math.random() - 0.5) })
          }
        >
          Retry (shuffled)
        </button>
      </section>
    );
  }

  const q = questions[current];
  const answered = selected !== null;

  return (
    <section className="panel">
      <div className="quiz-head">
        <span className="muted">Question {current + 1} of {questions.length}</span>
        <span className="score-pill">Score: {score}</span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${(current / questions.length) * 100}%` }} />
      </div>

      <h3 className="question">{q.question}</h3>

      <div className="options" role="radiogroup" aria-label="Answer options">
        {q.options.map((opt, i) => {
          let cls = "option";
          if (answered) {
            if (i === q.answerIndex) cls += " correct";
            else if (i === selected) cls += " wrong";
            else cls += " dim";
          }
          return (
            <button
              key={i}
              className={cls}
              role="radio"
              aria-checked={selected === i}
              disabled={answered}
              onClick={() => dispatch({ type: "select", index: i })}
            >
              <span className="letter">{String.fromCharCode(65 + i)}</span>
              {opt}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="explanation" role="status">
          <strong>{selected === q.answerIndex ? "Correct. " : "Not quite. "}</strong>
          {q.explanation}
        </div>
      )}

      <div className="quiz-foot">
        <button className="btn primary" disabled={!answered} onClick={() => dispatch({ type: "next" })}>
          {current === questions.length - 1 ? "See results" : "Next question →"}
        </button>
      </div>
    </section>
  );
}
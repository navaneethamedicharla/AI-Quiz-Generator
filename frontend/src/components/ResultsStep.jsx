import React from 'react';

export default function ResultsStep({ questions, userAnswers, onReset }) {
  const score = questions.reduce((acc, q, idx) => q.correct_answer === userAnswers[idx] ? acc + 1 : acc, 0);
  const total = questions.length;
  const pct = Math.round((score / total) * 100);

  const getGrade = () => {
    if (pct >= 90) return { label: "Excellent!", emoji: "🏆", color: "#10b981" };
    if (pct >= 70) return { label: "Good Job!", emoji: "👏", color: "#f59e0b" };
    if (pct >= 50) return { label: "Keep Practicing", emoji: "💪", color: "#f97316" };
    return { label: "Needs Improvement", emoji: "📚", color: "#ef4444" };
  };

  const grade = getGrade();

  return (
    <div className="card">
      <div className="results-hero text-center" style={{ borderBottom: `4px solid ${grade.color}` }}>
        <div className="grade-emoji">{grade.emoji}</div>
        <h1 className="score-display" style={{ color: grade.color }}>
          {score} / {total}
        </h1>
        <h2 className="grade-label">{grade.label}</h2>
        <div className="score-bar-container">
          <div className="score-bar" style={{ width: `${pct}%`, backgroundColor: grade.color }}></div>
        </div>
        <p className="score-pct">{pct}% Correct</p>
      </div>

      <div className="review-section">
        <h3>📝 Detailed Review</h3>
        {questions.map((q, idx) => {
          const isCorrect = q.correct_answer === userAnswers[idx];
          return (
            <div key={idx} className={`review-item ${isCorrect ? 'correct' : 'wrong'}`}>
              <div className="review-header">
                <span className="review-number">Q{idx + 1}</span>
                <span className={`review-badge ${isCorrect ? 'badge-correct' : 'badge-wrong'}`}>
                  {isCorrect ? "✅ Correct" : "❌ Incorrect"}
                </span>
              </div>
              <h4 className="review-question">{q.question}</h4>
              <div className="review-answers">
                <p>
                  <strong>Your answer:</strong> 
                  <span className={isCorrect ? 'text-correct' : 'text-wrong'}>
                    {" "}{userAnswers[idx] || "Not answered"}
                  </span>
                </p>
                {!isCorrect && (
                  <p>
                    <strong>Correct answer:</strong> 
                    <span className="text-correct"> {q.correct_answer}</span>
                  </p>
                )}
              </div>
              {q.explanation && (
                <div className="explanation-box">
                  <strong>💡 Explanation:</strong> {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="results-actions">
        <button onClick={onReset} className="btn-action">
          📂 Upload New Presentation
        </button>
      </div>
    </div>
  );
}
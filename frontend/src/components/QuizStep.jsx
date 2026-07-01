import React, { useState } from 'react';

export default function QuizStep({ questions, onComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState(new Array(questions.length).fill(null));

  const handleSelectOption = (selectedOption) => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentIndex] = selectedOption;
    setAnswers(updatedAnswers);
  };

  const currentQuestion = questions[currentIndex];
  const progressPct = ((currentIndex + 1) / questions.length) * 100;

  return (
    <div className="card">
      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progressPct}%` }}></div>
      </div>
      
      <div className="quiz-meta">
        Question {currentIndex + 1} of {questions.length}
        <span className="progress-text">{Math.round(progressPct)}% complete</span>
      </div>

      <h2 className="question-text">{currentQuestion.question}</h2>

      <div className="options-list">
        {currentQuestion.options.map((option, idx) => (
          <button 
            key={idx} 
            className={`option-btn ${answers[currentIndex] === option ? 'selected' : ''}`} 
            onClick={() => handleSelectOption(option)}
          >
            <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
            <span className="option-text">{option}</span>
            {answers[currentIndex] === option && <span className="check-mark">✓</span>}
          </button>
        ))}
      </div>

      <div className="nav-buttons">
        <button 
          disabled={currentIndex === 0} 
          onClick={() => setCurrentIndex(prev => prev - 1)} 
          className="btn-secondary"
        >
          ← Previous
        </button>

        {currentIndex < questions.length - 1 ? (
          <button 
            disabled={!answers[currentIndex]} 
            onClick={() => setCurrentIndex(prev => prev + 1)} 
            className="btn-primary"
          >
            Next →
          </button>
        ) : (
          <button 
            disabled={answers.includes(null)} 
            onClick={() => onComplete(answers)} 
            className="btn-action"
          >
            📊 Submit Quiz
          </button>
        )}
      </div>

      {answers.includes(null) && (
        <p className="hint-text">
          {answers[currentIndex] === null 
            ? "Please select an answer to continue" 
            : "Answer all questions to submit"}
        </p>
      )}
    </div>
  );
}
import React, { useState } from 'react';

export default function ConfigStep({ pptMeta, extractedText, onGenerated }) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("Medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const triggerGeneration = async () => {
    setLoading(true);
    setError("");
    
    const formData = new FormData();
    formData.append("text_content", extractedText);
    formData.append("num_questions", numQuestions);
    formData.append("difficulty", difficulty);

    try {
      const response = await fetch("http://127.0.0.1:8000/generate-quiz", {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || "Failed to generate quiz");
      }
      
      if (!data.questions || data.questions.length === 0) {
        throw new Error("AI returned no questions. Please try again.");
      }
      
      onGenerated(data.questions);
    } catch (err) {
      setError(err.message || "AI failed to compile questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h3>📁 Source file: <span className="highlight">{pptMeta.fileName}</span></h3>
      <p className="meta-info">
        {pptMeta.slideCount} slides · {pptMeta.wordCount} words extracted
      </p>
      
      <div className="input-group">
        <label>Number of questions: <strong>{numQuestions}</strong></label>
        <input 
          type="range" 
          min="3" 
          max="15" 
          value={numQuestions} 
          onChange={(e) => setNumQuestions(Number(e.target.value))} 
          className="slider"
        />
        <div className="range-labels">
          <span>3</span>
          <span>15</span>
        </div>
      </div>

      <div className="input-group">
        <label>Difficulty level</label>
        <div className="radio-toggle-group">
          {["Simple", "Medium", "Complex"].map(level => (
            <button 
              key={level} 
              type="button" 
              className={`toggle-btn ${difficulty === level ? 'active' : ''}`} 
              onClick={() => setDifficulty(level)}
            >
              {level === "Simple" ? "🟢" : level === "Medium" ? "🟡" : "🔴"} {level}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="error-box">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      <button 
        onClick={triggerGeneration} 
        disabled={loading} 
        className="btn-action"
        style={{ width: '100%', marginTop: '20px' }}
      >
        {loading ? (
          <span className="loading-spinner">⚡ AI is generating your quiz...</span>
        ) : (
          "⚡ Generate Quiz"
        )}
      </button>
    </div>
  );
}
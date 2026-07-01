import React, { useState } from 'react';
import UploadStep from './components/UploadStep';
import ConfigStep from './components/ConfigStep';
import QuizStep from './components/QuizStep';
import ResultsStep from './components/ResultsStep';
import './App.css';

function App() {
  const [step, setStep] = useState(1);
  const [extractedText, setExtractedText] = useState("");
  const [pptMeta, setPptMeta] = useState({ fileName: "", slideCount: 0, wordCount: 0 });
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);

  const handlePptParsed = (text, filename, slides, words) => {
    setExtractedText(text);
    setPptMeta({ fileName: filename, slideCount: slides, wordCount: words });
    setStep(2);
  };

  const handleQuizGenerated = (questions) => {
    setQuizQuestions(questions);
    setUserAnswers(new Array(questions.length).fill(null));
    setStep(3);
  };

  const handleQuizComplete = (finalAnswers) => {
    setUserAnswers(finalAnswers);
    setStep(4);
  };

  const handleReset = () => {
    setStep(1);
    setExtractedText("");
    setPptMeta({ fileName: "", slideCount: 0, wordCount: 0 });
    setQuizQuestions([]);
    setUserAnswers([]);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand">💡 AI Quiz Generator</div>
        <div className="step-indicator">Step {step === 4 ? "Complete" : `${step} of 3`}</div>
      </header>

      <main className="app-main">
        {step === 1 && <UploadStep onParsed={handlePptParsed} />}
        {step === 2 && <ConfigStep pptMeta={pptMeta} extractedText={extractedText} onGenerated={handleQuizGenerated} />}
        {step === 3 && <QuizStep questions={quizQuestions} onComplete={handleQuizComplete} />}
        {step === 4 && <ResultsStep questions={quizQuestions} userAnswers={userAnswers} onReset={handleReset} />}
      </main>
    </div>
  );
}

export default App;
import React, { useState } from 'react';

export default function UploadStep({ onParsed }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (selected.name.endsWith('.pptx')) {
        setFile(selected);
        setError("");
      } else {
        setError("Please upload a valid .pptx file.");
        setFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://127.0.0.1:8000/parse-ppt", {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || "Failed to parse presentation");
      }
      
      if (!data.extracted_text || data.extracted_text.trim() === "") {
        throw new Error("No text content could be extracted from this presentation. Please try a different file.");
      }
      
      onParsed(data.extracted_text, file.name, data.slide_count, data.word_count);
    } catch (err) {
      setError(err.message || "An error occurred while parsing the presentation file.");
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith('.pptx')) {
      setFile(droppedFile);
      setError("");
    } else if (droppedFile) {
      setError("Please upload a valid .pptx file.");
      setFile(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  return (
    <div className="card text-center">
      <div 
        className="drop-zone"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <div className="drop-icon">📂</div>
        <h2>Upload your PowerPoint presentation</h2>
        <p className="drop-hint">Drag & drop your .pptx file here</p>
        
        <input 
          type="file" 
          accept=".pptx" 
          onChange={handleFileChange} 
          className="file-input"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="btn-secondary file-label">
          Browse Files
        </label>
      </div>
      
      {file && <p className="file-info">📄 {file.name}</p>}
      
      {error && (
        <div className="error-box">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}
      
      <button 
        disabled={!file || loading} 
        onClick={handleUpload} 
        className="btn-primary"
        style={{ marginTop: '15px' }}
      >
        {loading ? (
          <span className="loading-spinner">⏳ Processing presentation...</span>
        ) : (
          "Upload & Continue"
        )}
      </button>
    </div>
  );
}
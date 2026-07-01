import os
import json
import traceback
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pptx import Presentation
from groq import Groq
from dotenv import load_dotenv

# Initialize configurations
load_dotenv()
app = FastAPI()

# Enable cross-origin calls so your frontend dashboard can safely send requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the reliable Groq client using your fresh .env token
groq_api_key = os.getenv("GROQ_API_KEY")
if not groq_api_key:
    raise RuntimeError("Missing GROQ_API_KEY inside your .env configuration file.")

client = Groq(api_key=groq_api_key)

# Global holder to securely store presentation content in memory across endpoint steps
extracted_slides_text = []


@app.post("/parse-ppt")
async def parse_ppt(file: UploadFile = File(...)):
    """
    Step 1: Accept the raw PPTX file upload, loop through the slides,
    extract all native text blocks, and cache them for the AI generator.
    Returns fields the frontend expects: extracted_text, slide_count, word_count.
    """
    global extracted_slides_text
    if not file.filename.endswith(".pptx"):
        raise HTTPException(status_code=400, detail="Invalid format. Please upload a .pptx file.")
    
    try:
        # Read file stream safely into memory via python-pptx
        prs = Presentation(file.file)
        slide_contents = []
        total_words = 0
        
        for slide_idx, slide in enumerate(prs.slides, 1):
            text_fragments = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    text_fragments.append(shape.text.strip())
            
            if text_fragments:
                slide_text = "\n".join(text_fragments)
                slide_contents.append(slide_text)
                total_words += len(slide_text.split())
            else:
                slide_contents.append(f"[Slide {slide_idx} - No extractable text]")
        
        extracted_slides_text = slide_contents
        combined_text = "\n\n".join(slide_contents)
        
        return {
            "extracted_text": combined_text,
            "slide_count": len(slide_contents),
            "word_count": total_words
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract presentation text: {str(e)}")


def extract_json_from_response(text: str) -> list:
    """Extract JSON array from AI response, handling various wrapper formats."""
    text = text.strip()
    
    # Try parsing as-is first
    if text.startswith("["):
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
    
    # Remove markdown code block fences
    if text.startswith("```"):
        # Remove opening ```json or ``` and closing ```
        lines = text.split("\n")
        cleaned_lines = []
        for line in lines:
            if line.startswith("```"):
                continue
            cleaned_lines.append(line)
        text = "\n".join(cleaned_lines).strip()
    
    # Try parsing again
    if text.startswith("["):
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
    
    # If still not valid, try to find a JSON array in the text
    import re
    match = re.search(r'\[\s*\{.*\}\s*\]', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    
    raise ValueError("Could not extract valid JSON from AI response")


@app.post("/generate-quiz")
async def generate_quiz(
    text_content: str = Form(...),
    num_questions: int = Form(10),
    difficulty: str = Form("Medium")
):
    """
    Step 2: Accept the extracted text, number of questions, and difficulty level.
    Ship the text over to Groq's LLM, enforce a strict JSON schema output format,
    and return it to the frontend.
    """
    if not text_content.strip():
        raise HTTPException(status_code=400, detail="No text content provided. Please upload a PowerPoint first.")
    
    # Setup structural layout instructions for the LLM
    system_instruction = (
        "You are an expert educational content generator. Your task is to analyze the user's "
        "provided slide data and compile a structured multiple-choice quiz based ONLY on the facts given. "
        f"Generate exactly {num_questions} multiple-choice questions at {difficulty.lower()} difficulty level. "
        "Each question must have exactly 4 options. "
        "You must return ONLY a raw, valid JSON array. "
        "Do not include markdown blocks, backticks, or conversational text.\n\n"
        "Strict JSON Template:\n"
        "[\n"
        "  {\n"
        "    \"question\": \"The query text here?\",\n"
        "    \"options\": [\"Option A\", \"Option B\", \"Option C\", \"Option D\"],\n"
        "    \"correct_answer\": \"The exact string matching the right option\",\n"
        "    \"explanation\": \"A brief explanation of why this answer is correct based on the slide content\"\n"
        "  }\n"
        "]"
    )
    
    try:
        # Truncate content if too long (keep first 10000 chars)
        truncated_content = text_content[:10000] if len(text_content) > 10000 else text_content
        
        # Request inference from Groq
        chat_completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": f"Generate a quiz from the following lecture content:\n\n{truncated_content}"}
            ],
            temperature=0.3,
            max_tokens=4096,
        )
        
        # Clean up text data returned by the LLM
        raw_response = chat_completion.choices[0].message.content.strip()
        
        # Extract and parse JSON from the response
        quiz_data = extract_json_from_response(raw_response)
        
        if not isinstance(quiz_data, list):
            raise ValueError("AI response is not a valid JSON array")
        
        # Validate quiz structure
        for i, q in enumerate(quiz_data):
            if not all(k in q for k in ("question", "options", "correct_answer")):
                raise ValueError(f"Question {i+1} missing required fields")
            if not isinstance(q["options"], list) or len(q["options"]) < 2:
                raise ValueError(f"Question {i+1} must have at least 2 options")
            if "explanation" not in q:
                q["explanation"] = "Based on the provided slide content."
        
        return {"questions": quiz_data}
        
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="AI returned irregular formatting data structures. Try clicking generate again!"
        )
    except ValueError as e:
        raise HTTPException(
            status_code=500,
            detail=f"Invalid quiz data: {str(e)}"
        )
    except Exception as e:
        error_msg = str(e)
        if "model_decommissioned" in error_msg or "decommissioned" in error_msg:
            raise HTTPException(
                status_code=500,
                detail="AI model is outdated. Contact support to update the model."
            )
        raise HTTPException(status_code=500, detail=f"Groq API connection issue: {error_msg}")


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler to return proper JSON errors."""
    if isinstance(exc, HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail}
        )
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"}
    )
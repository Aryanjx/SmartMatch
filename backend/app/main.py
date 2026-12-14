
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import fitz

app = FastAPI(
    title="SmartMatch API",
    description="Intelligent Resume and Job Matching System",
    version="1.0.0"
)

# Allow requests from our React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "SmartMatch API is running!"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):

    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    # Read uploaded file
    content = await file.read()

    # Limit file size to 10 MB
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must be below 10 MB"
        )

    try:
        # Open PDF from memory
        pdf = fitz.open(stream=content, filetype="pdf")

        # Extract text from every page
        extracted_text = ""

        for page in pdf:
            extracted_text += page.get_text() + "\n"

        pdf.close()

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read this PDF file"
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=422,
            detail="No text found. This may be a scanned PDF."
        )

    return {
        "filename": file.filename,
        "pages": len(fitz.open(stream=content, filetype="pdf")),
        "extracted_text": extracted_text,
        "message": "Resume uploaded and text extracted successfully"
    }

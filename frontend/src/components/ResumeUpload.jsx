
import { useState } from "react";
import axios from "axios";
import {
  FileText,
  Upload,
  Loader2,
  CheckCircle,
  XCircle,
  RefreshCw
} from "lucide-react";

export default function ResumeUpload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];

    setResult(null);
    setError("");
    setFile(null);

    if (!selectedFile) return;

    // Validate PDF extension and MIME type
    const isPDF =
      selectedFile.name.toLowerCase().endsWith(".pdf") &&
      selectedFile.type === "application/pdf";

    if (!isPDF) {
      setError("Please select a valid PDF file.");
      e.target.value = "";
      return;
    }

    // Validate file size (10 MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File size must be below 10 MB.");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  // Upload resume to FastAPI
  const handleUpload = async () => {
    if (!file) {
      setError("Please select a PDF first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await axios.post(
        "http://127.0.0.1:8000/upload-resume",
        formData
      );

      setResult(response.data);

    } catch (err) {
      console.error("Upload error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to upload resume. Please check your backend connection."
      );

    } finally {
      setLoading(false);
    }
  };

  // Reset upload
  const handleReset = () => {
    setFile(null);
    setResult(null);
    setError("");

    const input = document.getElementById("resume-input");
    if (input) input.value = "";
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">

      {/* Upload heading */}
      <div className="text-center">
        <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
          <FileText size={32} className="text-blue-600" />
        </div>

        <h3 className="font-semibold text-lg mt-4">
          Upload Resume
        </h3>

        <p className="text-sm text-slate-500 mt-2">
          Upload your resume in PDF format (Maximum 10 MB)
        </p>
      </div>

      {/* File input */}
      <input
        id="resume-input"
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        disabled={loading}
        className="mt-6 block w-full text-sm text-slate-600
        file:mr-4 file:py-2 file:px-4 file:rounded-lg
        file:border-0 file:bg-blue-50 file:text-blue-700
        hover:file:bg-blue-100"
      />

      {/* Selected file */}
      {file && (
        <div className="mt-4 bg-slate-50 p-3 rounded-lg flex items-center gap-3">
          <FileText className="text-blue-600" size={22} />

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {file.name}
            </p>

            <p className="text-xs text-slate-500">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
        </div>
      )}

      {/* Upload button */}
      <button
        onClick={handleUpload}
        disabled={loading || !file}
        className="w-full mt-5 bg-blue-600 text-white
        px-5 py-3 rounded-lg font-medium
        hover:bg-blue-700 disabled:opacity-50
        disabled:cursor-not-allowed transition"
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin inline mr-2" size={18} />
            Uploading Resume...
          </>
        ) : (
          <>
            <Upload className="inline mr-2" size={18} />
            Upload Resume
          </>
        )}
      </button>

      {/* Error message */}
      {error && (
        <div className="mt-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm">
          <XCircle className="inline mr-2" size={18} />
          {error}
        </div>
      )}

      {/* Successful upload */}
      {result && (
        <div className="mt-6 border border-green-200 bg-green-50 rounded-xl p-4">

          <p className="text-green-700 font-semibold">
            <CheckCircle className="inline mr-2" size={19} />
            Resume uploaded successfully!
          </p>

          <div className="mt-4 space-y-2 text-sm text-slate-700">
            <p>
              <strong>Filename:</strong> {result.filename}
            </p>

            <p>
              <strong>Pages:</strong> {result.pages}
            </p>

            <p>
              <strong>Status:</strong> {result.message}
            </p>
          </div>

          {/* Extracted text */}
          <h4 className="font-semibold mt-5 mb-2">
            Extracted Resume Text
          </h4>

          <pre className="p-4 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
            {result.extracted_text}
          </pre>

          <button
            onClick={handleReset}
            className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            <RefreshCw className="inline mr-2" size={16} />
            Upload Another Resume
          </button>
        </div>
      )}

    </div>
  );
}

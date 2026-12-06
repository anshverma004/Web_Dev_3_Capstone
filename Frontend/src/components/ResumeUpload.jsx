import { useState } from "react";
import { uploadResumeApi } from "../api/resumeApi";

function ResumeUpload({
  activeProfile,
  history = [],
  onSelectVersion,
  onUploadSuccess,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a PDF or DOCX file first.");
      return;
    }

    setUploading(true);
    setUploadMessage("");
    setUploadError("");

    try {
      const { ok, data } = await uploadResumeApi(selectedFile);

      if (!ok) {
        setUploadError(data.error || "Failed to upload resume.");
        return;
      }

      setUploadMessage(data.message || "Resume uploaded!");
      setSelectedFile(null);
      if (onUploadSuccess) {
        await onUploadSuccess();
      }
    } catch {
      setUploadError("Error connecting to server during file upload.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            1. Upload Resume &amp; Version History
          </h2>
          <p className="text-sm text-slate-500">
            Upload a new PDF/DOCX resume or switch between your previously uploaded versions.
          </p>
        </div>

        {activeProfile?.file_name && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-100 text-slate-700 px-3 py-1.5 rounded-full">
              Active: <strong>{activeProfile.file_name}</strong>
            </span>
            {activeProfile.file_url && (
              <a
                href={activeProfile.file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-full transition"
              >
                View Original File ↗
              </a>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleResumeUpload}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
      >
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => setSelectedFile(e.target.files[0] || null)}
          className="flex-1 text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 border border-slate-200 rounded-lg p-1.5 cursor-pointer"
        />
        <button
          type="submit"
          disabled={uploading}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-lg shadow-sm transition cursor-pointer"
        >
          {uploading ? "Uploading & Analyzing..." : "Upload & Analyze Resume"}
        </button>
      </form>

      {uploadMessage && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {uploadMessage}
        </div>
      )}
      {uploadError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {uploadError}
        </div>
      )}

      {/* Version History Bar */}
      {history.length > 1 && (
        <div className="pt-4 border-t border-slate-100">
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Your Uploaded Resume Versions ({history.length}) — Click to Switch
          </span>
          <div className="flex flex-wrap gap-2">
            {history.map((item) => {
              const isSelected = activeProfile?.document_id === item.document_id;
              return (
                <button
                  key={item.document_id}
                  type="button"
                  onClick={() => onSelectVersion(item.document_id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  <span className="font-bold">{item.version_label}</span>
                  <span>{item.file_name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                      isSelected
                        ? "bg-indigo-500 text-white"
                        : "bg-indigo-100 text-indigo-700"
                    }`}
                  >
                    ATS: {item.ats_score}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default ResumeUpload;

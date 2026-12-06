import { useState } from "react";
import { uploadResumeApi, STREAM_UPLOAD_URL } from "../api/resumeApi";

function VersionsTab({
  activeProfile,
  history = [],
  onSelectVersion,
  onUploadSuccess,
  onOpenStudio,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [streamStage, setStreamStage] = useState(null);

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a PDF or DOCX file first.");
      return;
    }

    setUploading(true);
    setUploadMessage("");
    setUploadError("");
    setStreamStage({
      stage: "QUEUED",
      percent: 10,
      detail: "Pushing document to Async AI Worker Queue...",
    });

    // Open live Server-Sent Events (SSE) connection for real-time progress
    let sse;
    try {
      sse = new EventSource(STREAM_UPLOAD_URL, { withCredentials: true });
      sse.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed && parsed.percent > 0) {
            setStreamStage(parsed);
          }
        } catch {
          // Ignore malformed event
        }
      };
    } catch {
      // Fallback if EventSource not available
    }

    try {
      const { ok, data } = await uploadResumeApi(selectedFile);

      if (!ok) {
        setUploadError(data.error || "Failed to upload resume.");
        return;
      }

      setUploadMessage(data.message || "Resume uploaded and analyzed!");
      setSelectedFile(null);
      if (onUploadSuccess) {
        await onUploadSuccess();
      }
    } catch {
      setUploadError("Error connecting to server during file upload.");
    } finally {
      if (sse) sse.close();
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Upload Card */}
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-md">
                Async AI Worker Queue + SSE Stream
              </span>
              <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                {activeProfile?.storage_provider || "R2 / Edge Storage Adapter"}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white font-display">
              Upload New Resume Revision (PDF or DOCX)
            </h2>
            <p className="text-xs text-slate-400">
              Streams live worker progress via Server-Sent Events (SSE), invalidates RAM cache, and archives to MySQL.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleResumeUpload}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
        >
          <input
            type="file"
            accept=".pdf,.docx"
            onChange={(e) => setSelectedFile(e.target.files[0] || null)}
            className="flex-1 text-sm text-slate-300 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30 bg-white/[0.03] border border-white/[0.1] rounded-xl p-1.5 cursor-pointer"
          />
          <button
            type="submit"
            disabled={uploading}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/25 transition cursor-pointer shrink-0"
          >
            {uploading
              ? "Streaming AI Worker Queue..."
              : "Upload & Analyze Revision"}
          </button>
        </form>

        {/* Live SSE Progress Bar */}
        {uploading && streamStage && (
          <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-indigo-300 font-bold">
                [{streamStage.stage}] {streamStage.detail}
              </span>
              <span className="text-white font-bold">{streamStage.percent}%</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-500 via-violet-400 to-emerald-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${streamStage.percent}%` }}
              />
            </div>
          </div>
        )}

        {uploadMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
            <span>✓ {uploadMessage}</span>
            <button
              type="button"
              onClick={onOpenStudio}
              className="font-bold underline cursor-pointer ml-4 text-white"
            >
              Inspect in Split-Screen Studio →
            </button>
          </div>
        )}
        {uploadError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
            {uploadError}
          </div>
        )}
      </div>

      {/* Version History Comparison Table */}
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] overflow-hidden">
        <div className="p-6 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white font-display">
              Archived Resume Revisions ({history.length})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Backed by MySQL Composite Index (`user_id, id DESC`) &amp; 1ms In-Memory Cache.
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No resume versions archived yet. Upload a PDF or DOCX above to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/[0.07] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Revision</th>
                  <th className="py-3.5 px-5">Stored File Name</th>
                  <th className="py-3.5 px-5">Storage Adapter</th>
                  <th className="py-3.5 px-5">ATS Readiness Score</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {history.map((item, idx) => {
                  const isActive =
                    activeProfile?.document_id === item.document_id;
                  const prevItem = history[idx + 1];
                  const delta = prevItem
                    ? Number(item.ats_score) - Number(prevItem.ats_score)
                    : null;

                  return (
                    <tr
                      key={item.document_id}
                      className={
                        isActive
                          ? "bg-indigo-600/10"
                          : "hover:bg-white/[0.02]"
                      }
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold">
                            {item.version_label}
                          </span>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Active
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5 font-mono text-slate-200 text-xs">
                        {item.file_name}
                      </td>

                      <td className="py-4 px-5">
                        <span className="px-2 py-0.5 rounded bg-white/[0.05] text-slate-300 text-[11px] font-mono">
                          {item.storage_provider || "Edge R2 Hybrid"}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-white/10 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full"
                              style={{
                                width: `${Math.min(100, item.ats_score || 0)}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono font-bold text-white text-xs">
                            {item.ats_score}/100
                          </span>
                          {delta !== null && delta !== 0 && (
                            <span
                              className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                delta > 0
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta} pts
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await onSelectVersion(item.document_id);
                            onOpenStudio();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
                        >
                          Open in Studio
                        </button>
                        {item.file_url && (
                          <a
                            href={item.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs font-semibold transition"
                          >
                            PDF ↗
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default VersionsTab;

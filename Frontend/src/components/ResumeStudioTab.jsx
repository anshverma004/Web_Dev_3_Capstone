import { useState } from "react";
import AtsScoreGauge from "./AtsScoreGauge";

const splitIntoItems = (text) => {
  if (!text || text.toLowerCase() === "not specified") return [];
  return text
    .split(/(?:;\s*|\.\s+(?=[A-Z0-9]))/)
    .map((item) => item.trim().replace(/\.$/, ""))
    .filter((item) => item.length > 3);
};

function ResumeStudioTab({
  profile,
  loadingProfile,
  history = [],
  onSelectVersion,
  onNavigateUpload,
}) {
  const [showPdfPane, setShowPdfPane] = useState(true);

  if (loadingProfile) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-5 h-[640px] bg-white/[0.04] rounded-2xl border border-white/[0.07]" />
        <div className="lg:col-span-7 space-y-4">
          <div className="h-40 bg-white/[0.04] rounded-2xl border border-white/[0.07]" />
          <div className="h-32 bg-white/[0.04] rounded-2xl border border-white/[0.07]" />
          <div className="h-64 bg-white/[0.04] rounded-2xl border border-white/[0.07]" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-12 text-center space-y-4">
        <h3 className="text-lg font-bold text-white font-display">
          No Document Loaded in Studio
        </h3>
        <p className="text-sm text-slate-400">
          Upload a PDF or DOCX resume to inspect it side-by-side with AI analysis.
        </p>
        <button
          type="button"
          onClick={onNavigateUpload}
          className="px-5 py-2.5 bg-indigo-600 text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          Open Version Vault →
        </button>
      </div>
    );
  }

  const educationItems = splitIntoItems(profile.education);
  const experienceItems = splitIntoItems(profile.experience);
  const projectItems = splitIntoItems(profile.projects);
  const certificationItems = splitIntoItems(profile.certifications);
  const isPdf =
    (profile.file_type || "").toLowerCase() === "pdf" ||
    (profile.file_name || "").toLowerCase().endsWith(".pdf");

  return (
    <div className="space-y-5">
      {/* Studio Control Bar */}
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
            Revision:
          </span>
          {history.map((item) => {
            const active = item.document_id === profile.document_id;
            return (
              <button
                key={item.document_id}
                type="button"
                onClick={() => onSelectVersion(item.document_id)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-500/30"
                    : "bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 border-white/[0.08]"
                }`}
              >
                {item.version_label} ({item.ats_score})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPdfPane(!showPdfPane)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 transition cursor-pointer"
          >
            {showPdfPane ? "Hide PDF Split-View" : "Show PDF Split-View"}
          </button>

          {profile.file_url && (
            <a
              href={profile.file_url}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition"
            >
              Full Screen PDF ↗
            </a>
          )}
        </div>
      </div>

      {/* Main Split-Screen Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Embedded PDF Document Viewer */}
        {showPdfPane && (
          <div className="lg:col-span-5 bg-[#090B12] rounded-2xl border border-white/[0.1] overflow-hidden shadow-2xl lg:sticky lg:top-20">
            <div className="px-4 py-3 bg-[#06080D] border-b border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-xs font-mono font-semibold text-slate-200 truncate">
                  {profile.file_name}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 uppercase font-mono">
                Live Document
              </span>
            </div>

            {isPdf && profile.file_url ? (
              <iframe
                src={profile.file_url}
                title="Uploaded Resume PDF Preview"
                className="w-full h-[700px] bg-slate-900"
              />
            ) : (
              <div className="p-10 text-center text-slate-300 space-y-3 h-[420px] flex flex-col items-center justify-center">
                <p className="text-sm font-semibold">
                  DOCX Document ({profile.file_name})
                </p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Download the original Word document below to view formatting.
                </p>
                {profile.file_url && (
                  <a
                    href={profile.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg"
                  >
                    Download DOCX ↗
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Right Pane: Deep AI Audit & Structured Cards */}
        <div
          className={`${
            showPdfPane ? "lg:col-span-7" : "lg:col-span-12"
          } space-y-6`}
        >
          {/* Card 1: Circular Gauge + Executive Summary */}
          <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <AtsScoreGauge score={profile.ats_score} size={128} />
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-400">
                  AI Recruiter Synthesis
                </span>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {profile.summary || "Not available"}
                </p>
              </div>
            </div>

            {/* Actionable ATS Fixes */}
            {Array.isArray(profile.ats_improvements) &&
              profile.ats_improvements.length > 0 && (
                <div className="mt-6 bg-amber-500/[0.07] border border-amber-500/25 rounded-xl p-4">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300 mb-2.5">
                    Why You Scored {profile.ats_score}/100 — Actionable Fixes to Reach 95+
                  </h3>
                  <ul className="space-y-2">
                    {profile.ats_improvements.map((tip, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-amber-100/90 flex items-start gap-2.5"
                      >
                        <span className="font-mono font-bold text-amber-400">
                          0{idx + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
          </div>

          {/* Card 2: Extracted Technical Skills */}
          <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-3">
              Extracted Technical Skills ({profile.skills?.length || 0})
            </h3>
            <div className="flex flex-wrap gap-2">
              {(profile.skills || []).map((skill, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 rounded-lg text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Card 3: Structured Projects, Certifications, Education, Experience */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Projects */}
            <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-indigo-400 mb-3">
                Key Projects ({projectItems.length})
              </h3>
              {projectItems.length > 0 ? (
                <ul className="space-y-2.5">
                  {projectItems.map((item, i) => {
                    const [titlePart, ...descParts] = item.split(":");
                    const hasTitle = descParts.length > 0;
                    return (
                      <li
                        key={i}
                        className="text-sm bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.07]"
                      >
                        {hasTitle ? (
                          <>
                            <strong className="text-white block mb-1 font-display">
                              {titlePart.trim()}
                            </strong>
                            <span className="text-slate-400 text-xs leading-relaxed">
                              {descParts.join(":").trim()}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-300 text-xs">{item}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Not specified</p>
              )}
            </div>

            {/* Certifications */}
            <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-3">
                Certifications ({certificationItems.length})
              </h3>
              {certificationItems.length > 0 ? (
                <ul className="space-y-2.5">
                  {certificationItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.07] flex items-start gap-2.5"
                    >
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Not specified</p>
              )}
            </div>

            {/* Education */}
            <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-violet-400 mb-3">
                Academic Background
              </h3>
              {educationItems.length > 0 ? (
                <ul className="space-y-2.5">
                  {educationItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.07] leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Not specified</p>
              )}
            </div>

            {/* Work Experience */}
            <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-sky-400 mb-3">
                Work Experience
              </h3>
              {experienceItems.length > 0 ? (
                <ul className="space-y-2.5">
                  {experienceItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.07] leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-xs text-slate-400 bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.07]">
                  No formal work history listed (Student / Fresher Track Active)
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeStudioTab;

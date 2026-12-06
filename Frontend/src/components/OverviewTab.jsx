import AtsScoreGauge from "./AtsScoreGauge";

function OverviewTab({
  profile,
  history = [],
  onNavigateTab,
  onSelectVersion,
}) {
  if (!profile) {
    return (
      <div className="rounded-3xl bg-[#0C0F19] border border-white/[0.08] p-12 text-center max-w-2xl mx-auto my-8 space-y-5 shadow-2xl">
        <div className="h-14 w-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white font-display">
          Initialize Your AI Career Workspace
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
          Upload your PDF or DOCX resume to run a deep semantic ATS audit, extract
          structured project cards, and match with real-time jobs.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab("versions")}
          className="px-7 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/25 transition cursor-pointer"
        >
          Upload First Resume →
        </button>
      </div>
    );
  }

  const skillCount = Array.isArray(profile.skills) ? profile.skills.length : 0;
  const fixCount = Array.isArray(profile.ats_improvements)
    ? profile.ats_improvements.length
    : 0;
  const bestAtsScore =
    history.length > 0
      ? Math.max(...history.map((h) => Number(h.ats_score) || 0))
      : profile.ats_score;

  return (
    <div className="space-y-6">
      {/* Top 4 Glass KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08] relative overflow-hidden">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            ATS Readiness Score
          </span>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white font-display">
              {profile.ats_score}
              <span className="text-sm font-normal text-slate-500"> / 100</span>
            </span>
            <span className="text-[11px] font-mono font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
              Peak: {bestAtsScore}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 truncate font-mono">
            {profile.file_name}
          </p>
        </div>

        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Extracted Skills
          </span>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-indigo-400 font-display">
              {skillCount}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab("studio")}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              Inspect →
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 truncate">
            {profile.skills?.slice(0, 3).join(" • ") || "Technical Stack"}
          </p>
        </div>

        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Score Boost Potential
          </span>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-amber-400 font-display">
              +{Math.max(5, 100 - (profile.ats_score || 85))}
              <span className="text-sm font-normal text-slate-500"> pts</span>
            </span>
            <span className="text-[11px] font-mono text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md">
              {fixCount} Fixes
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Actionable ATS optimizations
          </p>
        </div>

        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Version Vault
          </span>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white font-display">
              {history.length || 1}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab("versions")}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              History →
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Archived in MySQL database
          </p>
        </div>
      </div>

      {/* Main 2-Column Executive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: ATS Gauge, Summary & Priority Fixes */}
        <div className="lg:col-span-7 bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-white/[0.07]">
            <AtsScoreGauge score={profile.ats_score} size={136} />

            <div className="space-y-2.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-md">
                  Executive Summary
                </span>
                {profile.file_url && (
                  <a
                    href={profile.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-slate-400 hover:text-white underline"
                  >
                    Open Original PDF ↗
                  </a>
                )}
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {profile.summary || "No summary available."}
              </p>
            </div>
          </div>

          {/* Priority ATS Fixes */}
          {fixCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-amber-300 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Why You Scored {profile.ats_score}/100 — Priority Fixes
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("studio")}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  Open Split-Screen Studio →
                </button>
              </div>
              <div className="bg-amber-500/[0.07] border border-amber-500/25 rounded-xl p-4 space-y-2.5">
                {profile.ats_improvements.map((tip, i) => (
                  <div
                    key={i}
                    className="text-xs text-amber-100/90 flex items-start gap-2.5 leading-relaxed"
                  >
                    <span className="text-amber-400 font-mono font-bold">
                      0{i + 1}
                    </span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Core Technical Stack */}
          <div>
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-3">
              Verified Technical Stack ({skillCount})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(profile.skills || []).map((skill, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-white/[0.04] border border-white/[0.08] text-slate-200 rounded-lg text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Split-Screen Launcher & Version Vault */}
        <div className="lg:col-span-5 space-y-6">
          <div className="relative rounded-2xl bg-gradient-to-br from-indigo-950/80 via-[#0F1322] to-[#0C0F19] border border-indigo-500/30 p-6 space-y-4 overflow-hidden">
            <span className="inline-block text-[10px] font-mono uppercase tracking-widest bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 px-2.5 py-0.5 rounded-md">
              Interactive Workspace
            </span>
            <h3 className="text-lg font-bold text-white font-display">
              Split-Screen PDF &amp; AI Resume Studio
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Inspect your physical uploaded PDF document on the left while
              auditing extracted projects, certifications, and ATS deductions on
              the right.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab("studio")}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/25 transition cursor-pointer"
              >
                Launch Split-Screen Studio →
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("jobs")}
                className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Match Live Jobs ↗
              </button>
            </div>
          </div>

          {/* Version Progression */}
          <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Version Score Progression
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("versions")}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                + Upload Version
              </button>
            </div>

            <div className="space-y-2">
              {history.slice(0, 4).map((item) => {
                const isCurrent = item.document_id === profile.document_id;
                return (
                  <div
                    key={item.document_id}
                    onClick={() => onSelectVersion(item.document_id)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      isCurrent
                        ? "bg-indigo-600/15 border-indigo-500/40"
                        : "bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.07]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold">
                        {item.version_label}
                      </span>
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {item.file_name}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                      {item.ats_score} / 100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OverviewTab;

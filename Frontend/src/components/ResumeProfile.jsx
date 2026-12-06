// Helper to split paragraph walls of text into structured individual items
const splitIntoItems = (text) => {
  if (!text || text.toLowerCase() === "not specified") return [];
  return text
    .split(/(?:;\s*|\.\s+(?=[A-Z0-9]))/)
    .map((item) => item.trim().replace(/\.$/, ""))
    .filter((item) => item.length > 3);
};

function ResumeProfile({ profile, loadingProfile }) {
  const educationItems = splitIntoItems(profile?.education);
  const experienceItems = splitIntoItems(profile?.experience);
  const projectItems = splitIntoItems(profile?.projects);
  const certificationItems = splitIntoItems(profile?.certifications);

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h2 className="text-lg font-bold text-slate-900 mb-4">
        2. Your AI Resume Analysis
      </h2>

      {loadingProfile ? (
        <p className="text-sm text-slate-500 animate-pulse">
          Loading your saved profile...
        </p>
      ) : !profile ? (
        <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <p className="text-slate-600 text-sm">
            No resume uploaded yet. Upload a PDF or DOCX above to begin.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Row: ATS Score + Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5 flex flex-col justify-center items-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                ATS Score
              </span>
              <div className="text-4xl font-extrabold text-indigo-700 my-1">
                {profile.ats_score}
                <span className="text-lg font-medium text-indigo-400">/100</span>
              </div>
              <div className="w-full bg-indigo-200 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full"
                  style={{ width: `${Math.min(100, profile.ats_score || 0)}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-indigo-600 mt-2">
                {profile.ats_score >= 80
                  ? "Strong ATS Readiness"
                  : "Room for Optimization"}
              </span>
            </div>

            <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-xl p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Professional Summary
              </h3>
              <p className="text-slate-800 text-sm leading-relaxed">
                {profile.summary || "Not available"}
              </p>
            </div>
          </div>

          {/* ATS Score Breakdown & Actionable Improvements */}
          {Array.isArray(profile.ats_improvements) &&
            profile.ats_improvements.length > 0 && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
                  ⚡ Why You Got {profile.ats_score}/100 — Actionable Fixes to Reach 95+
                </h3>
                <ul className="space-y-1.5">
                  {profile.ats_improvements.map((tip, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-amber-900 flex items-start gap-2"
                    >
                      <span className="font-bold text-amber-600">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          {/* Technical Skills Pills */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Extracted Technical Skills ({profile.skills?.length || 0})
            </h3>
            {Array.isArray(profile.skills) && profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-xs font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No skills listed.</p>
            )}
          </div>

          {/* Structured Bullet Cards for Education, Experience, Projects, Certifications */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Education */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                🎓 Education
              </h3>
              {educationItems.length > 0 ? (
                <ul className="space-y-2">
                  {educationItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200/80 shadow-2xs"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Not specified</p>
              )}
            </div>

            {/* Work Experience */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                💼 Work Experience
              </h3>
              {experienceItems.length > 0 ? (
                <ul className="space-y-2">
                  {experienceItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200/80 shadow-2xs"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-slate-500 bg-white p-3 rounded-lg border border-slate-200/80">
                  No formal work experience listed (Fresher / Student Profile)
                </div>
              )}
            </div>

            {/* Projects */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                🚀 Key Projects ({projectItems.length})
              </h3>
              {projectItems.length > 0 ? (
                <ul className="space-y-2">
                  {projectItems.map((item, i) => {
                    const [titlePart, ...descParts] = item.split(":");
                    const hasTitle = descParts.length > 0;
                    return (
                      <li
                        key={i}
                        className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200/80 shadow-2xs"
                      >
                        {hasTitle ? (
                          <>
                            <strong className="text-indigo-700 block mb-0.5">
                              {titlePart.trim()}
                            </strong>
                            <span className="text-slate-600 text-xs leading-relaxed">
                              {descParts.join(":").trim()}
                            </span>
                          </>
                        ) : (
                          item
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Not specified</p>
              )}
            </div>

            {/* Certifications */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                📜 Certifications &amp; Achievements ({certificationItems.length})
              </h3>
              {certificationItems.length > 0 ? (
                <ul className="space-y-2">
                  {certificationItems.map((item, i) => (
                    <li
                      key={i}
                      className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200/80 shadow-2xs flex items-start gap-2"
                    >
                      <span className="text-indigo-600 font-bold">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Not specified</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ResumeProfile;

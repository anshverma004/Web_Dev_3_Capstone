import { useState, useEffect } from "react";
import {
  fetchPortalJobsApi,
  applyToPortalJobApi,
  reportPortalJobApi,
} from "../api/resumeApi";

const JOB_TYPES = ["All", "Internship", "Full-Time", "Part-Time", "Contract"];
const WORK_MODES = ["All", "Remote", "Hybrid", "On-site"];

function PortalJobsTab({
  user = null,
  history = [],
  onRequireLogin,
  onApplicationSubmitted,
}) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Search & Filter states
  const [keyword, setKeyword] = useState("");
  const [jobType, setJobType] = useState("All");
  const [workMode, setWorkMode] = useState("All");
  const [location, setLocation] = useState("");
  const [skill, setSkill] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selected Job Detail & Apply Modal state
  const [selectedJob, setSelectedJob] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [selectedDocId, setSelectedDocId] = useState("");
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");

  // Report listing modal state
  const [reportJobId, setReportJobId] = useState(null);
  const [reportReason, setReportReason] = useState("");

  const loadJobs = async (targetPage = page) => {
    setLoading(true);
    setError("");
    try {
      const { ok, data } = await fetchPortalJobsApi({
        keyword,
        jobType,
        workMode,
        location,
        skill,
        page: targetPage,
        limit: 8,
      });
      if (!ok) {
        setError(data.error || "Failed to load portal jobs.");
        return;
      }
      setJobs(data.jobs || []);
      setTotalPages(data.total_pages || 1);
      setTotalCount(data.total || 0);
    } catch {
      setError("Could not connect to server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(1);
  }, [jobType, workMode]);

  useEffect(() => {
    if (history.length > 0 && !selectedDocId) {
      setSelectedDocId(String(history[0].document_id));
    }
  }, [history]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadJobs(1);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    setApplying(true);
    setApplyError("");
    try {
      const { ok, data } = await applyToPortalJobApi({
        jobId: selectedJob.id,
        coverLetter,
        documentId: selectedDocId ? Number(selectedDocId) : null,
      });
      if (!ok) {
        setApplyError(data.error || "Could not submit application.");
        return;
      }
      setToast(data.message || "Application submitted!");
      setSelectedJob(null);
      setCoverLetter("");
      await loadJobs(page);
      if (onApplicationSubmitted) onApplicationSubmitted();
    } catch {
      setApplyError("Network error while applying.");
    } finally {
      setApplying(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    try {
      const { ok, data } = await reportPortalJobApi(reportJobId, reportReason);
      if (ok) {
        setToast(data.message || "Listing reported to admin.");
        setReportJobId(null);
        setReportReason("");
      } else {
        setError(data.error || "Failed to report listing.");
      }
    } catch {
      setError("Network error while reporting.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Multi-Filter Bar */}
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-md">
              Verified Employer Portal
            </span>
            <h2 className="text-lg font-bold text-white mt-2 font-display">
              Jobs &amp; Internships Discovery ({totalCount})
            </h2>
            <p className="text-xs text-slate-400">
              Search verified recruiter openings, attach your AI-scored resume, and track your application status in real time.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search role, company, or keywords..."
            className="md:col-span-4 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 text-white placeholder-slate-500"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Bengaluru, Remote)"
            className="md:col-span-3 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 text-white placeholder-slate-500"
          />
          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Skill (e.g. React, Python)"
            className="md:col-span-3 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 text-white placeholder-slate-500"
          />
          <button
            type="submit"
            className="md:col-span-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer"
          >
            Search Jobs
          </button>
        </form>

        {/* Job Type & Work Mode Pills */}
        <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono uppercase text-slate-500 mr-1">
              Type:
            </span>
            {JOB_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setJobType(t);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  jobType === t
                    ? "bg-indigo-600 text-white border-indigo-500"
                    : "bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 border-white/[0.08]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono uppercase text-slate-500 mr-1">
              Mode:
            </span>
            {WORK_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setWorkMode(m);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  workMode === m
                    ? "bg-emerald-600 text-white border-emerald-500"
                    : "bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 border-white/[0.08]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback Notifications */}
      {toast && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <span>✓ {toast}</span>
          <button type="button" onClick={() => setToast("")} className="text-emerald-200 underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Job Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-52 rounded-2xl bg-[#0C0F19] border border-white/[0.08] animate-pulse p-6" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-[#0C0F19] rounded-2xl border border-dashed border-white/[0.12] p-12 text-center space-y-2">
          <h3 className="text-base font-bold text-white font-display">
            No matching portal jobs found
          </h3>
          <p className="text-xs text-slate-400">
            Try clearing your filters or searching a different keyword.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] hover:border-indigo-500/40 p-6 flex flex-col justify-between gap-4 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {job.job_type}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {job.work_mode}
                    </span>
                    {job.company_verified === "verified" && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                    {job.stipend_salary}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white font-display">
                    {job.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {job.company_name} • {job.location} • {job.experience_required}
                  </p>
                </div>

                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(job.skills_array || []).slice(0, 6).map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11px] text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-2">
                <div className="text-[11px] font-mono text-slate-500">
                  {job.applicant_count || 0} applicants
                  {job.deadline && ` • Due ${String(job.deadline).split("T")[0]}`}
                </div>

                <div className="flex items-center gap-2">
                  {user && user.role === "candidate" && (
                    <button
                      type="button"
                      onClick={() => setReportJobId(job.id)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-rose-300 bg-white/[0.03] hover:bg-rose-500/10 border border-white/[0.07] transition cursor-pointer"
                    >
                      Report
                    </button>
                  )}

                  {job.has_applied ? (
                    <span className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                      ✓ Applied
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJob(job);
                        setApplyError("");
                      }}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                    >
                      View &amp; Apply →
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              const next = page - 1;
              setPage(next);
              loadJobs(next);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-white/[0.05] disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            ← Previous
          </button>
          <span className="text-xs font-mono text-slate-400">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              const next = page + 1;
              setPage(next);
              loadJobs(next);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-white/[0.05] disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Next →
          </button>
        </div>
      )}

      {/* Job Details & Apply Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0C0F19] border border-white/[0.12] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {selectedJob.job_type}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {selectedJob.work_mode}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white font-display">
                  {selectedJob.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedJob.company_name} • {selectedJob.location} •{" "}
                  <strong className="text-emerald-400">{selectedJob.stipend_salary}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 text-xs font-bold cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 bg-white/[0.03] p-4 rounded-2xl border border-white/[0.07]">
              <div>
                <strong className="text-white block mb-1">Role Description</strong>
                <p className="leading-relaxed">{selectedJob.description}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.07] text-xs">
                <div>
                  <strong className="text-slate-400">Eligibility:</strong>{" "}
                  <span className="text-slate-200">{selectedJob.eligibility || "Open"}</span>
                </div>
                <div>
                  <strong className="text-slate-400">Experience:</strong>{" "}
                  <span className="text-slate-200">{selectedJob.experience_required}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-white/[0.07]">
                <strong className="text-slate-400 text-xs block mb-1.5">Required Skills:</strong>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedJob.skills_array || []).map((sk, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {!user ? (
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-indigo-200">
                  Sign in as a Candidate to apply with your resume and track application status.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedJob(null);
                    if (onRequireLogin) onRequireLogin();
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
                >
                  Sign In to Apply →
                </button>
              </div>
            ) : user.role !== "candidate" ? (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-xl">
                Only Candidate accounts can submit job applications. You are logged in as <strong>{user.role}</strong>.
              </p>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                {history.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Attach Saved Resume Version (Includes AI ATS Score)
                    </label>
                    <select
                      value={selectedDocId}
                      onChange={(e) => setSelectedDocId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/[0.1] text-xs sm:text-sm text-white"
                    >
                      {history.map((doc) => (
                        <option key={doc.document_id} value={doc.document_id}>
                          {doc.version_label} — {doc.file_name} (ATS Score: {doc.ats_score}/100)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Cover Note / Why You Are a Great Fit
                  </label>
                  <textarea
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly highlight your relevant projects, skills, and availability..."
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 text-white placeholder-slate-500 text-xs sm:text-sm"
                  />
                </div>

                {applyError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                    {applyError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.05] text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applying}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {applying ? "Submitting..." : "Submit Application →"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Job Modal */}
      {reportJobId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="bg-[#0C0F19] border border-white/[0.12] rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white font-display">
              Report Job Listing
            </h3>
            <p className="text-xs text-slate-400">
              Explain why this listing should be reviewed by platform administrators.
            </p>
            <textarea
              rows={3}
              required
              minLength={5}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g. Misleading stipend details or expired posting..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportJobId(null);
                  setReportReason("");
                }}
                className="px-4 py-2 rounded-lg bg-white/[0.05] text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default PortalJobsTab;

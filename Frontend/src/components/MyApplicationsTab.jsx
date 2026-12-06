import { useState, useEffect } from "react";
import { fetchMyApplicationsApi, withdrawApplicationApi } from "../api/resumeApi";

const STATUS_STYLES = {
  applied: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  shortlisted: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  interview: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

function MyApplicationsTab({ onBrowseJobs }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadApplications = async () => {
    setLoading(true);
    setError("");
    try {
      const { ok, data } = await fetchMyApplicationsApi();
      if (!ok) {
        setError(data.error || "Failed to load applications.");
        return;
      }
      setApplications(data.applications || []);
    } catch {
      setError("Error connecting to server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleWithdraw = async (appId, jobTitle) => {
    const confirmed = window.confirm(
      `Are you sure you want to withdraw your application for "${jobTitle}"?`
    );
    if (!confirmed) return;

    try {
      const { ok, data } = await withdrawApplicationApi(appId);
      if (ok) {
        setMessage(data.message || "Application withdrawn.");
        loadApplications();
      } else {
        setError(data.error || "Could not withdraw application.");
      }
    } catch {
      setError("Network error while withdrawing application.");
    }
  };

  const counts = {
    total: applications.length,
    shortlisted: applications.filter((a) => a.status === "shortlisted").length,
    interview: applications.filter((a) => a.status === "interview").length,
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase text-slate-400">
            Total Submitted
          </span>
          <div className="text-3xl font-extrabold text-white mt-1.5 font-display">
            {counts.total}
          </div>
        </div>
        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase text-slate-400">
            Shortlisted
          </span>
          <div className="text-3xl font-extrabold text-indigo-400 mt-1.5 font-display">
            {counts.shortlisted}
          </div>
        </div>
        <div className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
          <span className="text-[11px] font-mono uppercase text-slate-400">
            Interviews Scheduled
          </span>
          <div className="text-3xl font-extrabold text-emerald-400 mt-1.5 font-display">
            {counts.interview}
          </div>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          ✓ {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl bg-[#0C0F19] border border-white/[0.08] animate-pulse" />
      ) : applications.length === 0 ? (
        <div className="bg-[#0C0F19] rounded-2xl border border-dashed border-white/[0.12] p-12 text-center space-y-4">
          <h3 className="text-base font-bold text-white font-display">
            You haven&apos;t applied to any portal jobs yet
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Browse verified recruiter openings in the Portal Jobs tab and apply with your AI-scored resume.
          </p>
          <button
            type="button"
            onClick={onBrowseJobs}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Browse Portal Jobs →
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase border ${
                        STATUS_STYLES[app.status] || STATUS_STYLES.applied
                      }`}
                    >
                      {app.status}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/[0.05] text-[11px] text-slate-300">
                      {app.job_type} • {app.work_mode}
                    </span>
                    {app.ats_score_snapshot > 0 && (
                      <span className="text-[11px] font-mono text-emerald-300">
                        Resume ATS: {app.ats_score_snapshot}/100
                      </span>
                    )}
                  </div>
                  <h4 className="text-base font-bold text-white font-display">
                    {app.job_title}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {app.company_name} • {app.location} • {app.stipend_salary}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {app.resume_url && (
                    <a
                      href={app.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-200"
                    >
                      Attached PDF ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleWithdraw(app.id, app.job_title)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    Withdraw
                  </button>
                </div>
              </div>

              {app.cover_letter && (
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs text-slate-300">
                  <strong className="text-slate-400 block mb-1">Your Cover Note:</strong>
                  {app.cover_letter}
                </div>
              )}

              {app.recruiter_notes && (
                <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200">
                  <strong className="text-indigo-300 block mb-1">Recruiter Feedback / Notes:</strong>
                  {app.recruiter_notes}
                </div>
              )}

              <div className="text-[11px] font-mono text-slate-500">
                Applied on {new Date(app.applied_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyApplicationsTab;

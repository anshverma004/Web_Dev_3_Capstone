import { useState, useEffect } from "react";
import {
  fetchRecruiterCompanyApi,
  saveRecruiterCompanyApi,
  fetchRecruiterJobsApi,
  createRecruiterJobApi,
  updateRecruiterJobApi,
  deleteRecruiterJobApi,
  fetchRecruiterApplicantsApi,
  updateApplicantStatusApi,
  fetchNotificationsApi,
} from "../api/resumeApi";
import ProfileSettingsTab from "../components/ProfileSettingsTab";

const EMPTY_JOB_FORM = {
  title: "",
  description: "",
  job_type: "Internship",
  work_mode: "Remote",
  location: "",
  stipend_salary: "",
  skills_required: "",
  experience_required: "0-1 years",
  eligibility: "Open to students and recent graduates",
  deadline: "",
  status: "published",
};

function RecruiterDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("jobs");
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Company Form
  const [companyForm, setCompanyForm] = useState({
    name: "",
    industry: "Software & Technology",
    description: "",
    website: "",
    location: "",
    logo_url: "",
  });

  // Job Create / Edit Form
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);

  // Applicant Filter & Inline Status/Notes Editor
  const [filterJobId, setFilterJobId] = useState("");
  const [notesDraft, setNotesDraft] = useState({});
  const [statusDraft, setStatusDraft] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [compRes, jobsRes, appsRes, notifRes] = await Promise.all([
        fetchRecruiterCompanyApi(),
        fetchRecruiterJobsApi(),
        fetchRecruiterApplicantsApi(),
        fetchNotificationsApi(),
      ]);

      if (compRes.ok && compRes.data.company) {
        const c = compRes.data.company;
        setCompany(c);
        setCompanyForm({
          name: c.name || "",
          industry: c.industry || "Software & Technology",
          description: c.description || "",
          website: c.website || "",
          location: c.location || "",
          logo_url: c.logo_url || "",
        });
      }
      if (jobsRes.ok) setJobs(jobsRes.data.jobs || []);
      if (appsRes.ok) {
        const list = appsRes.data.applicants || [];
        setApplicants(list);
        const sMap = {};
        const nMap = {};
        list.forEach((a) => {
          sMap[a.id] = a.status;
          nMap[a.id] = a.recruiter_notes || "";
        });
        setStatusDraft(sMap);
        setNotesDraft(nMap);
      }
      if (notifRes.ok) setUnreadNotifs(notifRes.data.unread_count || 0);
    } catch {
      setError("Failed to load recruiter workspace.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setToast("");
    setError("");
    const { ok, data } = await saveRecruiterCompanyApi(companyForm);
    if (!ok) {
      setError(data.error || "Could not save company profile.");
      return;
    }
    setCompany(data.company);
    setToast(data.message || "Company profile saved!");
  };

  const openCreateJob = () => {
    setEditingJobId(null);
    setJobForm(EMPTY_JOB_FORM);
    setShowJobForm(true);
  };

  const openEditJob = (job) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title || "",
      description: job.description || "",
      job_type: job.job_type || "Internship",
      work_mode: job.work_mode || "Remote",
      location: job.location || "",
      stipend_salary: job.stipend_salary || "",
      skills_required: job.skills_required || "",
      experience_required: job.experience_required || "",
      eligibility: job.eligibility || "",
      deadline: job.deadline ? String(job.deadline).split("T")[0] : "",
      status: job.status || "published",
    });
    setShowJobForm(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    setToast("");
    setError("");
    const res = editingJobId
      ? await updateRecruiterJobApi(editingJobId, jobForm)
      : await createRecruiterJobApi(jobForm);

    if (!res.ok) {
      setError(res.data.error || "Failed to save job posting.");
      return;
    }
    setToast(res.data.message || "Job saved!");
    setShowJobForm(false);
    setEditingJobId(null);
    await loadAll();
  };

  const handleDeleteJob = async (jobId, title) => {
    if (!window.confirm(`Delete job posting "${title}"? This will also remove its applications.`)) {
      return;
    }
    const { ok, data } = await deleteRecruiterJobApi(jobId);
    if (!ok) {
      setError(data.error || "Could not delete job.");
      return;
    }
    setToast(data.message || "Job deleted.");
    await loadAll();
  };

  const handleUpdateApplicant = async (appId) => {
    setToast("");
    setError("");
    const { ok, data } = await updateApplicantStatusApi(
      appId,
      statusDraft[appId] || "applied",
      notesDraft[appId] || ""
    );
    if (!ok) {
      setError(data.error || "Failed to update applicant.");
      return;
    }
    setToast(data.message || "Applicant status updated & candidate notified!");
    await loadAll();
  };

  const visibleApplicants = filterJobId
    ? applicants.filter((a) => String(a.job_id) === String(filterJobId))
    : applicants;

  const navItems = [
    { id: "jobs", label: "Job Postings (CRUD)", badge: jobs.length },
    { id: "applicants", label: "Applicant Pipeline", badge: applicants.length },
    { id: "company", label: "Company Profile", badge: company ? company.verification_status : "Setup" },
    { id: "settings", label: "Notifications & Account", badge: unreadNotifs > 0 ? `${unreadNotifs} new` : null },
  ];

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col lg:flex-row bg-grid-pattern">
      {/* Recruiter Sidebar */}
      <aside className="w-full lg:w-72 bg-[#090B12] text-slate-300 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.07] shrink-0 lg:min-h-screen lg:sticky lg:top-0">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-extrabold text-sm">
              HR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold text-base font-display">ResumeIQ</span>
                <span className="text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                  Recruiter
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Employer Hiring Console</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1.5">
            <span className="text-[10px] font-mono uppercase text-slate-500">Organization</span>
            <p className="text-xs font-bold text-white truncate">
              {company ? company.name : "No company profile yet"}
            </p>
            <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              {company ? `Status: ${company.verification_status}` : "Action Required"}
            </span>
          </div>

          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between transition cursor-pointer border ${
                    active
                      ? "bg-emerald-600/20 text-white border-emerald-500/40"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white border-transparent"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge !== null && item.badge !== undefined && (
                    <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.07] text-slate-200 shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/[0.07] bg-[#06080D] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user.name}</p>
            <p className="text-[10px] font-mono text-emerald-400">Recruiter Role</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.05] hover:bg-rose-500/20 border border-white/[0.08] rounded-lg cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-[#090B12]/85 backdrop-blur-xl border-b border-white/[0.07] px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-extrabold text-white font-display">
              Employer &amp; Recruiter Console
            </h1>
            <p className="text-xs text-slate-400">
              Publish openings, inspect candidate AI ATS scores &amp; resumes, and notify applicants.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!company) {
                setActiveTab("company");
                setError("Please save your Company Profile first before posting a job.");
                return;
              }
              setActiveTab("jobs");
              openCreateJob();
            }}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            + Post New Job / Internship
          </button>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {toast && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex justify-between">
              <span>✓ {toast}</span>
              <button type="button" onClick={() => setToast("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="h-52 rounded-2xl bg-[#0C0F19] border border-white/[0.08] animate-pulse" />
          ) : (
            <>
              {/* TAB 1: JOB POSTINGS CRUD */}
              {activeTab === "jobs" && (
                <div className="space-y-6">
                  {!company && (
                    <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <p className="text-xs text-amber-200">
                        Complete your <strong>Company Profile</strong> first to unlock job posting.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("company")}
                        className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl cursor-pointer"
                      >
                        Setup Company Profile →
                      </button>
                    </div>
                  )}

                  {showJobForm && (
                    <form
                      onSubmit={handleSaveJob}
                      className="bg-[#0C0F19] rounded-2xl border border-indigo-500/30 p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white font-display">
                          {editingJobId ? "Edit Job / Internship Listing" : "Publish New Job / Internship"}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setShowJobForm(false)}
                          className="text-xs text-slate-400 hover:text-white cursor-pointer"
                        >
                          ✕ Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          required
                          placeholder="Job Title (e.g. React Developer Intern)"
                          value={jobForm.title}
                          onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Location (e.g. Bengaluru / Remote)"
                          value={jobForm.location}
                          onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <select
                          value={jobForm.job_type}
                          onChange={(e) => setJobForm({ ...jobForm, job_type: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/[0.1] text-sm text-white"
                        >
                          <option value="Internship">Internship</option>
                          <option value="Full-Time">Full-Time</option>
                          <option value="Part-Time">Part-Time</option>
                          <option value="Contract">Contract</option>
                        </select>
                        <select
                          value={jobForm.work_mode}
                          onChange={(e) => setJobForm({ ...jobForm, work_mode: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/[0.1] text-sm text-white"
                        >
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="On-site">On-site</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Stipend / Salary (e.g. ₹25,000 / month or ₹10 LPA)"
                          value={jobForm.stipend_salary}
                          onChange={(e) => setJobForm({ ...jobForm, stipend_salary: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Required Skills (comma separated: React, Node.js, SQL)"
                          value={jobForm.skills_required}
                          onChange={(e) => setJobForm({ ...jobForm, skills_required: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <input
                          type="text"
                          placeholder="Experience Required (e.g. 0-1 years)"
                          value={jobForm.experience_required}
                          onChange={(e) => setJobForm({ ...jobForm, experience_required: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <input
                          type="text"
                          placeholder="Eligibility (e.g. B.Tech / BCA students)"
                          value={jobForm.eligibility}
                          onChange={(e) => setJobForm({ ...jobForm, eligibility: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <input
                          type="date"
                          value={jobForm.deadline}
                          onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                        />
                        <select
                          value={jobForm.status}
                          onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                          className="px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/[0.1] text-sm text-white"
                        >
                          <option value="published">Published (Visible to Candidates)</option>
                          <option value="draft">Draft (Hidden)</option>
                          <option value="closed">Closed (No New Applications)</option>
                        </select>
                      </div>

                      <textarea
                        rows={4}
                        required
                        placeholder="Detailed role description, responsibilities, and perks..."
                        value={jobForm.description}
                        onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                      />

                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setShowJobForm(false)}
                          className="px-4 py-2 rounded-xl bg-white/[0.05] text-xs font-semibold text-slate-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
                        >
                          {editingJobId ? "Update Listing" : "Publish Listing"}
                        </button>
                      </div>
                    </form>
                  )}

                  {jobs.length === 0 ? (
                    <div className="bg-[#0C0F19] rounded-2xl border border-dashed border-white/[0.12] p-12 text-center space-y-3">
                      <h3 className="text-base font-bold text-white">No Job Postings Yet</h3>
                      <p className="text-xs text-slate-400">
                        Click &ldquo;+ Post New Job / Internship&rdquo; above to publish your first opening.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {jobs.map((job) => (
                        <div
                          key={job.id}
                          className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                  job.status === "published"
                                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                    : "bg-slate-500/15 text-slate-300 border border-slate-500/30"
                                }`}
                              >
                                {job.status}
                              </span>
                              <span className="text-xs font-mono text-indigo-300">
                                {job.job_type} • {job.work_mode}
                              </span>
                              <span className="text-xs text-slate-400">
                                • {job.applicant_count} applicants ({job.shortlisted_count} shortlisted)
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-white font-display">{job.title}</h3>
                            <p className="text-xs text-slate-400">
                              {job.location} • {job.stipend_salary} • Skills: {job.skills_required}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setFilterJobId(String(job.id));
                                setActiveTab("applicants");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer"
                            >
                              Applicants ({job.applicant_count})
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditJob(job)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-300 text-xs font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job.id, job.title)}
                              className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: APPLICANT PIPELINE */}
              {activeTab === "applicants" && (
                <div className="space-y-5">
                  <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-300">
                      Showing {visibleApplicants.length} Applicant(s)
                    </span>
                    <select
                      value={filterJobId}
                      onChange={(e) => setFilterJobId(e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-[#07090F] border border-white/[0.1] text-xs text-white"
                    >
                      <option value="">All Job Postings</option>
                      {jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title} ({j.applicant_count})
                        </option>
                      ))}
                    </select>
                  </div>

                  {visibleApplicants.length === 0 ? (
                    <div className="bg-[#0C0F19] rounded-2xl border border-dashed border-white/[0.12] p-12 text-center text-sm text-slate-400">
                      No applicants found for this selection yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {visibleApplicants.map((app) => (
                        <div
                          key={app.id}
                          className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-white font-display">
                                  {app.candidate_name}
                                </h3>
                                <span className="text-xs text-slate-400">({app.candidate_email})</span>
                                {app.ats_score_snapshot > 0 && (
                                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold">
                                    AI ATS: {app.ats_score_snapshot}/100
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-indigo-300 font-semibold">
                                Applied for: {app.job_title} ({app.job_type})
                              </p>
                              {app.candidate_headline && (
                                <p className="text-xs text-slate-400">{app.candidate_headline}</p>
                              )}
                              {app.candidate_education && (
                                <p className="text-xs text-slate-400">Education: {app.candidate_education}</p>
                              )}
                              {app.candidate_skills && (
                                <p className="text-xs text-slate-300">Skills: {app.candidate_skills}</p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {app.resume_url && (
                                <a
                                  href={app.resume_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                                >
                                  View Resume PDF ↗
                                </a>
                              )}
                              {app.github_url && (
                                <a
                                  href={app.github_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3 py-2 rounded-xl bg-white/[0.05] text-slate-200 text-xs font-semibold"
                                >
                                  GitHub ↗
                                </a>
                              )}
                              {app.linkedin_url && (
                                <a
                                  href={app.linkedin_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3 py-2 rounded-xl bg-white/[0.05] text-slate-200 text-xs font-semibold"
                                >
                                  LinkedIn ↗
                                </a>
                              )}
                            </div>
                          </div>

                          {app.cover_letter && (
                            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-slate-300">
                              <strong className="text-slate-400 block mb-1">Candidate Cover Note:</strong>
                              {app.cover_letter}
                            </div>
                          )}

                          {/* Status Decision & Notes Bar */}
                          <div className="pt-3 border-t border-white/[0.07] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            <select
                              value={statusDraft[app.id] || app.status}
                              onChange={(e) =>
                                setStatusDraft({ ...statusDraft, [app.id]: e.target.value })
                              }
                              className="md:col-span-3 px-3 py-2 rounded-xl bg-[#07090F] border border-white/[0.1] text-xs font-semibold text-white"
                            >
                              <option value="applied">Status: Applied</option>
                              <option value="shortlisted">Status: Shortlisted</option>
                              <option value="interview">Status: Interview</option>
                              <option value="rejected">Status: Rejected</option>
                            </select>

                            <input
                              type="text"
                              value={notesDraft[app.id] ?? ""}
                              onChange={(e) =>
                                setNotesDraft({ ...notesDraft, [app.id]: e.target.value })
                              }
                              placeholder="Add recruiter feedback or interview schedule notes..."
                              className="md:col-span-6 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
                            />

                            <button
                              type="button"
                              onClick={() => handleUpdateApplicant(app.id)}
                              className="md:col-span-3 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                            >
                              Save &amp; Notify Candidate
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: COMPANY PROFILE */}
              {activeTab === "company" && (
                <form
                  onSubmit={handleSaveCompany}
                  className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 max-w-3xl space-y-4"
                >
                  <div>
                    <h2 className="text-lg font-bold text-white font-display">
                      Employer / Company Profile
                    </h2>
                    <p className="text-xs text-slate-400">
                      This organization profile appears on all your published jobs and internships.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={companyForm.name}
                        onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Industry
                      </label>
                      <input
                        type="text"
                        value={companyForm.industry}
                        onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Website URL
                      </label>
                      <input
                        type="url"
                        value={companyForm.website}
                        onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                        placeholder="https://company.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Headquarters / Location
                      </label>
                      <input
                        type="text"
                        value={companyForm.location}
                        onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })}
                        placeholder="Bengaluru, India"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Company Description
                    </label>
                    <textarea
                      rows={4}
                      value={companyForm.description}
                      onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                      placeholder="Describe your company mission, tech stack, and engineering culture..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
                  >
                    Save Company Profile
                  </button>
                </form>
              )}

              {/* TAB 4: NOTIFICATIONS & ACCOUNT SETTINGS */}
              {activeTab === "settings" && (
                <ProfileSettingsTab
                  user={user}
                  onNotificationsChange={(count) => setUnreadNotifs(count)}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default RecruiterDashboard;

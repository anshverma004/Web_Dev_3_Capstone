import { useState, useEffect } from "react";
import {
  fetchAdminOverviewApi,
  fetchAdminUsersApi,
  updateAdminUserApi,
  fetchAdminCompaniesApi,
  verifyAdminCompanyApi,
  fetchAdminJobsApi,
  deleteAdminJobApi,
  clearAdminJobReportApi,
} from "../api/resumeApi";
import ProfileSettingsTab from "../components/ProfileSettingsTab";

function AdminDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, uRes, cRes, jRes] = await Promise.all([
        fetchAdminOverviewApi(),
        fetchAdminUsersApi(),
        fetchAdminCompaniesApi(),
        fetchAdminJobsApi(),
      ]);
      if (sRes.ok) setStats(sRes.data.stats);
      if (uRes.ok) setUsers(uRes.data.users || []);
      if (cRes.ok) setCompanies(cRes.data.companies || []);
      if (jRes.ok) setJobs(jRes.data.jobs || []);
    } catch {
      setError("Failed to load admin control panel.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleUser = async (target) => {
    const nextActive = target.is_active ? 0 : 1;
    const actionLabel = nextActive ? "reactivate" : "suspend";
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${target.email}?`)) {
      return;
    }
    const { ok, data } = await updateAdminUserApi(target.id, { is_active: nextActive });
    if (!ok) {
      setError(data.error || "Action failed.");
      return;
    }
    setToast(data.message || "User updated.");
    loadAll();
  };

  const handleChangeRole = async (target, newRole) => {
    const { ok, data } = await updateAdminUserApi(target.id, { role: newRole });
    if (!ok) {
      setError(data.error || "Failed to update role.");
      return;
    }
    setToast(`Updated ${target.name}'s role to ${newRole}.`);
    loadAll();
  };

  const handleVerifyCompany = async (companyId, status) => {
    const { ok, data } = await verifyAdminCompanyApi(companyId, status);
    if (!ok) {
      setError(data.error || "Verification update failed.");
      return;
    }
    setToast(data.message || "Company status updated.");
    loadAll();
  };

  const handleDeleteJob = async (jobId, title) => {
    if (!window.confirm(`Permanently remove job listing "${title}"?`)) return;
    const { ok, data } = await deleteAdminJobApi(jobId);
    if (!ok) {
      setError(data.error || "Could not delete job.");
      return;
    }
    setToast(data.message || "Job removed.");
    loadAll();
  };

  const handleClearReport = async (jobId) => {
    const { ok, data } = await clearAdminJobReportApi(jobId);
    if (ok) {
      setToast(data.message || "Report cleared.");
      loadAll();
    }
  };

  const navItems = [
    { id: "overview", label: "Platform Metrics", badge: null },
    { id: "users", label: "Manage Users", badge: users.length },
    { id: "companies", label: "Verify Companies", badge: companies.length },
    {
      id: "jobs",
      label: "Moderate Listings",
      badge: stats?.reported_jobs > 0 ? `${stats.reported_jobs} flagged` : jobs.length,
    },
    { id: "settings", label: "Admin Account", badge: null },
  ];

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col lg:flex-row bg-grid-pattern">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-72 bg-[#090B12] text-slate-300 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.07] shrink-0 lg:min-h-screen lg:sticky lg:top-0">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center text-white font-extrabold text-sm">
              AD
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold text-base font-display">ResumeIQ</span>
                <span className="text-[10px] font-mono uppercase bg-rose-500/15 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Governance &amp; Moderation</p>
            </div>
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
                      ? "bg-rose-600/20 text-white border-rose-500/40"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white border-transparent"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge !== null && (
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
            <p className="text-[10px] font-mono text-rose-400">Administrator</p>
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
        <header className="bg-[#090B12]/85 backdrop-blur-xl border-b border-white/[0.07] px-6 py-4 sticky top-0 z-20">
          <h1 className="text-lg font-extrabold text-white font-display">
            Platform Administration &amp; Moderation
          </h1>
          <p className="text-xs text-slate-400">
            Manage user roles, verify employer organizations, and moderate reported listings.
          </p>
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
              {/* TAB 1: METRICS OVERVIEW */}
              {activeTab === "overview" && stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    ["Total Users", stats.total_users, "text-white"],
                    ["Candidates", stats.candidates, "text-indigo-400"],
                    ["Recruiters", stats.recruiters, "text-emerald-400"],
                    ["Companies", stats.companies, "text-sky-400"],
                    ["Portal Job Listings", stats.portal_jobs, "text-white"],
                    ["Reported Listings", stats.reported_jobs, "text-rose-400"],
                    ["Total Applications", stats.applications, "text-violet-400"],
                    ["AI Resumes Analyzed", stats.resumes_analyzed, "text-amber-400"],
                  ].map(([label, val, color]) => (
                    <div key={label} className="bg-[#0C0F19] p-5 rounded-2xl border border-white/[0.08]">
                      <span className="text-[11px] font-mono uppercase text-slate-400">{label}</span>
                      <div className={`text-3xl font-extrabold mt-2 font-display ${color}`}>{val}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 2: USERS MANAGEMENT */}
              {activeTab === "users" && (
                <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.03] border-b border-white/[0.07] font-mono uppercase text-slate-400">
                        <th className="py-3.5 px-4">ID</th>
                        <th className="py-3.5 px-4">Name</th>
                        <th className="py-3.5 px-4">Email</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 px-4 font-mono text-slate-400">#{u.id}</td>
                          <td className="py-3.5 px-4 font-semibold text-white">{u.name}</td>
                          <td className="py-3.5 px-4 text-slate-300">{u.email}</td>
                          <td className="py-3.5 px-4">
                            <select
                              value={u.role}
                              disabled={u.id === user.id}
                              onChange={(e) => handleChangeRole(u, e.target.value)}
                              className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-white/[0.1] text-xs text-white"
                            >
                              <option value="candidate">candidate</option>
                              <option value="recruiter">recruiter</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                                u.is_active
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {u.is_active ? "Active" : "Suspended"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() => handleToggleUser(u)}
                                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                  u.is_active
                                    ? "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                                    : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                }`}
                              >
                                {u.is_active ? "Suspend" : "Activate"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 3: COMPANY VERIFICATION */}
              {activeTab === "companies" && (
                <div className="space-y-4">
                  {companies.length === 0 ? (
                    <p className="text-sm text-slate-400">No companies registered yet.</p>
                  ) : (
                    companies.map((c) => (
                      <div
                        key={c.id}
                        className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-white">{c.name}</h3>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-500/15 text-indigo-300">
                              {c.verification_status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            Owner: {c.owner_name} ({c.owner_email}) • {c.industry} • {c.jobs_count} job(s)
                          </p>
                          <p className="text-xs text-slate-300">{c.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleVerifyCompany(c.id, "verified")}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyCompany(c.id, "rejected")}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: MODERATE JOB LISTINGS */}
              {activeTab === "jobs" && (
                <div className="space-y-4">
                  {jobs.map((j) => (
                    <div
                      key={j.id}
                      className={`bg-[#0C0F19] rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        j.is_reported ? "border-rose-500/50 bg-rose-500/[0.04]" : "border-white/[0.08]"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {j.is_reported === 1 && (
                            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-mono font-bold uppercase">
                              FLAGGED REPORT
                            </span>
                          )}
                          <span className="text-xs font-mono text-indigo-300">
                            {j.job_type} • {j.status}
                          </span>
                          <span className="text-xs text-slate-400">
                            • {j.company_name} (by {j.recruiter_name})
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white">{j.title}</h3>
                        {j.is_reported === 1 && j.report_reason && (
                          <p className="text-xs text-rose-300">
                            Report Reason: &ldquo;{j.report_reason}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {j.is_reported === 1 && (
                          <button
                            type="button"
                            onClick={() => handleClearReport(j.id)}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-slate-200 cursor-pointer"
                          >
                            Dismiss Flag
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(j.id, j.title)}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Remove Listing
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 5: ADMIN ACCOUNT */}
              {activeTab === "settings" && <ProfileSettingsTab user={user} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;

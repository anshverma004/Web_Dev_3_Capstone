const NAV_ITEMS = [
  {
    id: "overview",
    label: "Command Overview",
    subtitle: "KPIs & ATS Readiness",
    badge: null,
    icon: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
  },
  {
    id: "portal-jobs",
    label: "Portal Jobs & Internships",
    subtitle: "Apply to Verified Employers",
    badge: "Apply",
    icon: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  },
  {
    id: "applications",
    label: "My Applications",
    subtitle: "Status & Recruiter Feedback",
    badge: null,
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  },
  {
    id: "studio",
    label: "AI Resume Studio",
    subtitle: "Split-Screen PDF & ATS Audit",
    badge: "AI",
    icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    id: "jobs",
    label: "Live 24h External Jobs",
    subtitle: "LinkedIn & Internshala Feed",
    badge: "24h",
    icon: "M13 10V3L4 14h7v7l9-11h-7z",
  },
  {
    id: "versions",
    label: "Resume Version Vault",
    subtitle: "Upload & History",
    badge: null,
    icon: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12",
  },
  {
    id: "profile",
    label: "Profile & Notifications",
    subtitle: "Portfolio Links & Alerts",
    badge: "notifs",
    icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
];

function Sidebar({
  activeTab,
  onSelectTab,
  user,
  activeProfile,
  historyCount = 0,
  unreadNotifications = 0,
  onLogout,
}) {
  const userInitial = (user?.name || "U").charAt(0).toUpperCase();

  return (
    <aside className="w-full lg:w-72 bg-[#090B12] text-slate-300 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.07] shrink-0 lg:min-h-screen lg:sticky lg:top-0">
      <div className="p-5 space-y-5">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 p-[1px] shadow-lg shadow-indigo-500/20">
            <div className="h-full w-full bg-[#090B12] rounded-[11px] flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold tracking-tight text-base font-display">
                ResumeIQ
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded">
                Candidate
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Job Portal &amp; AI Career Suite
            </p>
          </div>
        </div>

        {/* Active Document Glass Card */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-b from-white/[0.05] to-white/[0.02] border border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Active Resume
            </span>
            {activeProfile ? (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {activeProfile.ats_score} / 100
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-amber-500/15 text-amber-300">
                Upload Needed
              </span>
            )}
          </div>

          {activeProfile ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-white truncate">
                {activeProfile.file_name}
              </p>
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, activeProfile.ats_score || 0)}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-400 flex justify-between">
                <span>{activeProfile.skills?.length || 0} skills</span>
                <span>{historyCount} ver.</span>
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Upload a PDF or DOCX resume to unlock AI ATS scoring.
            </p>
          )}
        </div>

        {/* Navigation Menu */}
        <div className="space-y-1">
          <span className="px-3 text-[10px] font-mono uppercase tracking-widest text-slate-500">
            Workspaces
          </span>
          <nav className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const badgeText =
                item.badge === "notifs"
                  ? unreadNotifications > 0
                    ? `${unreadNotifications} new`
                    : null
                  : item.badge;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl transition flex items-center justify-between gap-2 cursor-pointer border ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600/25 to-violet-600/15 text-white border-indigo-500/40"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-indigo-500 text-white"
                          : "bg-white/[0.04] text-slate-400"
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {item.label}
                      </div>
                      <div className="hidden lg:block text-[10px] text-slate-500 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  {badgeText && (
                    <span
                      className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded shrink-0 ${
                        item.badge === "notifs"
                          ? "bg-rose-500 text-white"
                          : isActive
                          ? "bg-indigo-500/30 text-indigo-200"
                          : "bg-white/[0.05] text-slate-400"
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom User Bar */}
      <div className="p-4 border-t border-white/[0.07] bg-[#06080D] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500/30 to-violet-500/30 border border-indigo-400/30 text-indigo-200 font-bold text-xs flex items-center justify-center shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {user?.name || "Candidate"}
            </p>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Candidate Role
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.04] hover:bg-rose-500/20 border border-white/[0.08] hover:border-rose-500/40 rounded-lg transition cursor-pointer shrink-0"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

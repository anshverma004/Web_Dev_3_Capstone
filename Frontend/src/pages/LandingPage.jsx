function LandingPage({ onSignIn, onGetStarted, onBrowseJobs }) {
  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 relative overflow-hidden bg-grid-pattern">
      {/* Ambient Radial Aura Lights */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[450px] bg-gradient-to-tr from-indigo-600/25 via-violet-600/15 to-emerald-500/10 blur-[130px] rounded-full" />
      <div className="pointer-events-none absolute top-[650px] -left-40 w-[500px] h-[500px] bg-indigo-600/10 blur-[140px] rounded-full" />
      <div className="pointer-events-none absolute top-[450px] -right-40 w-[500px] h-[500px] bg-emerald-500/10 blur-[140px] rounded-full" />

      {/* Floating Glassmorphic Navbar */}
      <div className="sticky top-4 z-50 px-4 sm:px-6 lg:px-8">
        <header className="max-w-7xl mx-auto h-16 px-5 rounded-2xl bg-[#0D1017]/80 backdrop-blur-xl border border-white/[0.08] shadow-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 p-[1px] shadow-lg shadow-indigo-500/25">
              <div className="h-full w-full bg-[#090B10] rounded-[11px] flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-white tracking-tight text-lg font-display">
                ResumeIQ
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 px-2.5 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Gemini 3.8 Engine
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <button
              type="button"
              onClick={onBrowseJobs}
              className="hover:text-emerald-400 text-emerald-300 transition cursor-pointer uppercase"
            >
              Browse Jobs
            </button>
            <a href="#features" className="hover:text-white transition">
              Architecture
            </a>
            <a href="#workflow" className="hover:text-white transition">
              Workflow
            </a>
            <a href="#comparison" className="hover:text-white transition">
              Benchmark
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-lg shadow-indigo-600/25 border border-white/10 transition cursor-pointer"
            >
              Launch Studio →
            </button>
          </div>
        </header>
      </div>

      {/* Hero Section */}
      <section className="relative pt-14 pb-24 lg:pt-20 lg:pb-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-4xl mx-auto space-y-7">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.1] backdrop-blur-md text-xs font-medium text-slate-300 shadow-inner">
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-semibold uppercase">
              New
            </span>
            <span>Split-Screen PDF Studio + Live LinkedIn &amp; Internshala Job Matcher</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.06] font-display">
            Precision AI for{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-400 bg-clip-text text-transparent">
              ATS Resumes &amp; Live Jobs
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
            Engineered for ambitious developers and students. Parse complex PDF &amp; DOCX
            resumes in seconds, uncover exact ATS score deductions, and auto-match with
            live openings sorted strictly by freshest posting timestamp.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={onGetStarted}
              className="w-full sm:w-auto px-8 py-4 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-2xl shadow-xl shadow-indigo-600/30 border border-white/15 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Analyze My Resume Free</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onBrowseJobs}
              className="w-full sm:w-auto px-7 py-4 text-sm font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-2xl backdrop-blur-md transition cursor-pointer"
            >
              Explore Open Jobs &amp; Internships
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="w-full sm:w-auto px-7 py-4 text-sm font-semibold text-slate-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-2xl backdrop-blur-md transition cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Centerpiece 3D Glass Product Showcase Window */}
        <div className="mt-16 relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/30 via-violet-500/25 to-emerald-500/30 rounded-3xl blur-2xl opacity-70" />

          <div className="relative rounded-3xl bg-[#0B0E17]/95 border border-white/[0.12] shadow-2xl overflow-hidden backdrop-blur-2xl">
            {/* Window Title Bar */}
            <div className="px-5 py-3.5 bg-[#07090F] border-b border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                <span className="ml-3 text-xs font-mono text-slate-400">
                  resumeiq://studio/split-audit
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  ● Live Feed Connected
                </span>
              </div>
            </div>

            {/* Inside Mockup Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
              {/* Left Mockup Sidebar */}
              <div className="lg:col-span-3 p-5 bg-[#080A11] space-y-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                  Workspace Modules
                </div>
                <div className="space-y-1.5">
                  {[
                    { name: "Executive Overview", active: false, tag: "KPIs" },
                    { name: "Split-Screen Studio", active: true, tag: "PDF + AI" },
                    { name: "Live Job Intelligence", active: false, tag: "8 Matches" },
                    { name: "Version Vault", active: false, tag: "v1 → v3" },
                  ].map((m) => (
                    <div
                      key={m.name}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                        m.active
                          ? "bg-indigo-600/20 text-white border border-indigo-500/40"
                          : "text-slate-400 bg-white/[0.02]"
                      }`}
                    >
                      <span>{m.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
                        {m.tag}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900/80 border border-indigo-500/25 space-y-2">
                  <div className="text-[10px] font-mono uppercase text-indigo-300">
                    Active Document
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    Aarav_Mehta_x8j2p.pdf
                  </div>
                  <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-400 to-emerald-400 h-full w-[85%]" />
                  </div>
                  <div className="text-[11px] text-slate-400 flex justify-between">
                    <span>ATS Score</span>
                    <span className="text-emerald-400 font-bold">85 / 100</span>
                  </div>
                </div>
              </div>

              {/* Center Mockup: ATS Breakdown & Skills */}
              <div className="lg:col-span-5 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-400">
                      Semantic Document Audit
                    </span>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      Full-Stack Software Engineer Profile
                    </h3>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-bold">
                    85 / 100 ATS
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200/90 space-y-1">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" />
                    </svg>
                    <span>Actionable Score Boost (+7 pts to reach 92)</span>
                  </div>
                  <p className="text-amber-200/75 leading-relaxed">
                    Add quantifiable impact metrics to Cloud Task Manager &amp; E-Commerce Analytics Dashboard.
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2.5">
                    Extracted Technical Stack (16)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Python",
                      "React JS",
                      "SQL",
                      "JavaScript",
                      "Tailwind CSS",
                      "MySQL",
                      "Node.js",
                      "Docker",
                      "Git & GitHub",
                    ].map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.09] text-slate-200 text-xs font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Mockup: Live Chronological Job Match */}
              <div className="lg:col-span-4 p-6 bg-[#080A11]/60 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    Real-Time Job Intelligence
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Sorted: Newest
                  </span>
                </div>

                {[
                  {
                    role: "Full-Stack React & Node.js Intern",
                    company: "NovaTech Cloud • Bengaluru",
                    platform: "LinkedIn India",
                    score: "94%",
                    time: "2h ago",
                  },
                  {
                    role: "Frontend React.js Intern",
                    company: "CloudScale • Delhi NCR",
                    platform: "Internshala",
                    score: "89%",
                    time: "5h ago",
                  },
                ].map((job, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {job.platform}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        {job.score} Match
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        {job.role}
                      </div>
                      <div className="text-xs text-slate-400">
                        {job.company} • {job.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Architecture Section */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/[0.07]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-indigo-400">
            Enterprise Architecture
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2 font-display">
            Built Like a Silicon Valley Career Platform
          </h2>
          <p className="text-slate-400 mt-3 text-sm sm:text-base">
            Every workspace is purpose-built to eliminate guesswork between your PDF
            resume and real-time technical hiring boards.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Split-Screen PDF & AI Studio",
              desc: "View your original uploaded PDF side-by-side with your circular ATS readiness gauge, extracted project cards, and line-by-line deduction checklist.",
              accent: "from-indigo-500/20 to-violet-500/5",
              iconPath: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
            },
            {
              title: "Multi-Platform Live Job Engine",
              desc: "Simultaneously queries LinkedIn India, Internshala, and global remote job feeds, deduplicates URLs, and sorts strictly by freshest posting timestamp.",
              accent: "from-emerald-500/20 to-teal-500/5",
              iconPath: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
            },
            {
              title: "MySQL Version Vault (v1 → v3)",
              desc: "Never lose an older draft. Every resume upload is archived in MySQL so you can track ATS score improvements (+pts) across versions.",
              accent: "from-violet-500/20 to-fuchsia-500/5",
              iconPath: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
            },
          ].map((card, i) => (
            <div
              key={i}
              className="group relative rounded-2xl bg-[#0C0F19] border border-white/[0.08] hover:border-indigo-500/40 p-7 transition overflow-hidden"
            >
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accent} opacity-0 group-hover:opacity-100 transition duration-500`}
              />
              <div className="relative space-y-4">
                <div className="h-11 w-11 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-indigo-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={card.iconPath} />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-white font-display">
                  {card.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-20 bg-[#090C14] border-y border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: "01 // INGEST",
                title: "Drop Your PDF or DOCX",
                desc: "Our binary parser extracts raw text while Multer sanitizes and versions your document in MySQL.",
              },
              {
                step: "02 // AUDIT",
                title: "Inspect Split-Screen ATS Fixes",
                desc: "Gemini 3.8 Flash grades your resume from 0–100 and generates project-specific improvements.",
              },
              {
                step: "03 // MATCH",
                title: "Apply to Fresh Matched Roles",
                desc: "Filter live jobs by India, Gurugram, Delhi NCR, Bangalore, or Remote with instant match percentages.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.07] space-y-2.5"
              >
                <span className="text-xs font-mono font-bold text-indigo-400">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white font-display">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section id="comparison" className="py-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-white font-display">
            Why Developers Switch to ResumeIQ
          </h2>
        </div>

        <div className="rounded-2xl bg-[#0B0E17] border border-white/[0.1] overflow-hidden shadow-2xl">
          <div className="grid grid-cols-3 bg-white/[0.04] border-b border-white/[0.08] p-4 text-xs sm:text-sm font-bold text-slate-200">
            <div>Capability</div>
            <div className="text-center text-indigo-400">ResumeIQ Studio</div>
            <div className="text-center text-slate-500">Legacy Portals</div>
          </div>
          {[
            ["Split-Screen PDF + AI ATS Breakdown", "Included Free", "Not Available"],
            ["Live LinkedIn + Internshala + Remote Sync", "Unified Feed", "Single Site Only"],
            ["Project-Specific Tailoring Advice per Job", "Gemini 3.8 AI", "Generic Tags"],
            ["Multi-Version ATS Score Vault (v1 → v3)", "Unlimited", "Overwrites File"],
          ].map(([cap, ours, theirs], i) => (
            <div
              key={i}
              className="grid grid-cols-3 p-4 text-xs sm:text-sm border-b border-white/[0.05] items-center"
            >
              <div className="font-medium text-slate-200">{cap}</div>
              <div className="text-center font-bold text-emerald-400">✓ {ours}</div>
              <div className="text-center text-slate-500">✕ {theirs}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] py-8 bg-[#05060A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span className="font-semibold text-slate-300">
            ResumeIQ — AI Resume &amp; Real-Time Job Intelligence
          </span>
          <span>Engineered with React, Tailwind CSS, Node.js, MySQL &amp; Gemini AI</span>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;

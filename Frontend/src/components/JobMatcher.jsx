import { useState, useEffect } from "react";
import { fetchMatchingJobsApi } from "../api/resumeApi";

const QUICK_LOCATIONS = ["India", "Gurugram", "Delhi NCR", "Bangalore", "Remote"];
const PLATFORMS = ["All", "LinkedIn", "Internshala", "Remotive"];

function JobMatcher({ hasProfile, documentId }) {
  const [location, setLocation] = useState("India");
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobsError, setJobsError] = useState("");
  const [candidateLevel, setCandidateLevel] = useState("");
  const [searchQueries, setSearchQueries] = useState([]);
  const [engineMetrics, setEngineMetrics] = useState(null);

  const [selectedPlatform, setSelectedPlatform] = useState("All");
  const [minScore, setMinScore] = useState(0);

  const handleFetchJobs = async (customLoc, forceRefresh = false) => {
    const locToUse = typeof customLoc === "string" ? customLoc : location;
    setLoadingJobs(true);
    setJobsError("");
    try {
      const { ok, data } = await fetchMatchingJobsApi(
        locToUse,
        documentId,
        forceRefresh
      );

      if (!ok) {
        setJobsError(data.error || "Failed to fetch matching jobs.");
        return;
      }

      const fetchedJobs = data.jobs || [];
      const detected = data.candidate_level_detected || "";
      const queries = data.search_queries_used || [];
      const metrics = data.engine_metrics || null;

      setJobs(fetchedJobs);
      setCandidateLevel(detected);
      setSearchQueries(queries);
      setEngineMetrics(metrics);

      if (documentId) {
        localStorage.setItem(
          `matched_jobs_24h_doc_${documentId}`,
          JSON.stringify({
            jobs: fetchedJobs,
            candidateLevel: detected,
            searchQueries: queries,
            location: locToUse,
            engineMetrics: metrics,
          })
        );
      }
    } catch {
      setJobsError("Error connecting to server while querying job index.");
    } finally {
      setLoadingJobs(false);
    }
  };

  // Automatically load from MySQL 24h Indexed Cache or localStorage on mount
  useEffect(() => {
    if (!documentId || !hasProfile) {
      setJobs([]);
      return;
    }
    const cacheKey = `matched_jobs_24h_doc_${documentId}`;
    const saved = localStorage.getItem(cacheKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const cutoff24hMs = Date.now() - 24 * 3600 * 1000;
        const valid24hJobs = (parsed.jobs || []).filter(
          (j) => new Date(j.posted_date || Date.now()).getTime() >= cutoff24hMs
        );
        if (valid24hJobs.length >= 4) {
          setJobs(valid24hJobs);
          setCandidateLevel(parsed.candidateLevel || "");
          setSearchQueries(parsed.searchQueries || []);
          setEngineMetrics(parsed.engineMetrics || null);
          if (parsed.location) setLocation(parsed.location);
          return;
        }
      } catch {
        // Proceed to fetch fresh <24h jobs from Backend MySQL index
      }
    }
    handleFetchJobs("India", true);
  }, [documentId, hasProfile]);

  const filteredJobs = jobs.filter((job) => {
    const matchesPlatform =
      selectedPlatform === "All" ||
      (job.platform || "").toLowerCase() === selectedPlatform.toLowerCase();
    const matchesScore = (Number(job.match_score) || 0) >= minScore;
    return matchesPlatform && matchesScore;
  });

  return (
    <div className="space-y-6">
      {/* Top Search & Indexer Command Bar */}
      <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                Background Cron Indexer Active
              </span>
              {engineMetrics && (
                <span className="text-[11px] font-mono text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-md">
                  {engineMetrics.mode} • {engineMetrics.response_time_ms}ms •{" "}
                  {engineMetrics.total_indexed_in_db || jobs.length} Indexed in MySQL
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-white mt-2 font-display">
              Pre-Indexed Multi-Platform Job Engine (MySQL + Vector Pre-Filter)
            </h2>
            <p className="text-xs text-slate-400">
              Background cron worker indexes LinkedIn India, Internshala &amp; Remote feeds every 15 mins into MySQL for instant matching.
            </p>
          </div>

          {hasProfile && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or Country (e.g. Gurugram)"
                className="px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-emerald-500 text-white placeholder-slate-500"
              />
              <button
                type="button"
                onClick={() => handleFetchJobs(location, false)}
                disabled={loadingJobs}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-emerald-600/20 transition cursor-pointer shrink-0"
              >
                {loadingJobs ? "Querying Index..." : "Instant Match"}
              </button>
              <button
                type="button"
                onClick={() => handleFetchJobs(location, true)}
                disabled={loadingJobs}
                title="Force background crawler to pull fresh jobs from LinkedIn & Internshala into MySQL"
                className="px-3.5 py-2.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 text-xs font-semibold rounded-xl transition cursor-pointer shrink-0"
              >
                Sync Live Feed ↻
              </button>
            </div>
          )}
        </div>

        {/* Location Chips + Platform & Match Score Filters */}
        {hasProfile && (
          <div className="pt-4 border-t border-white/[0.07] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono uppercase text-slate-500 mr-1">
                Region:
              </span>
              {QUICK_LOCATIONS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => {
                    setLocation(loc);
                    handleFetchJobs(loc, false);
                  }}
                  disabled={loadingJobs}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    location.toLowerCase() === loc.toLowerCase()
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 border-white/[0.08]"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {jobs.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-white/[0.03] border border-white/[0.07] p-1 rounded-xl">
                  {PLATFORMS.map((plat) => (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => setSelectedPlatform(plat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        selectedPlatform === plat
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {plat}
                    </button>
                  ))}
                </div>

                <select
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-white/[0.1] bg-[#090B12] text-xs font-semibold text-slate-200"
                >
                  <option value={0}>All Match Scores</option>
                  <option value={70}>70%+ Match Only</option>
                  <option value={80}>80%+ Top Match</option>
                </select>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Obsidian Shimmer Skeleton Loaders */}
      {loadingJobs && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-[#0C0F19] p-6 rounded-2xl border border-white/[0.08] animate-pulse space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2 w-2/3">
                  <div className="h-4 bg-white/[0.06] rounded w-1/3" />
                  <div className="h-5 bg-white/[0.08] rounded w-3/4" />
                </div>
                <div className="h-10 w-28 bg-white/[0.07] rounded-xl" />
              </div>
              <div className="h-12 bg-white/[0.04] rounded-xl" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-8 bg-white/[0.04] rounded-lg" />
                <div className="h-8 bg-white/[0.04] rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Results List */}
      {!loadingJobs && hasProfile && (
        <div className="space-y-4">
          {jobsError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
              {jobsError}
            </div>
          )}

          {candidateLevel && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0C0F19] border border-white/[0.08] text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <strong className="text-slate-200">Track:</strong>{" "}
                  {candidateLevel}
                </span>
                <span>
                  • <strong className="text-slate-200">Region:</strong>{" "}
                  {location}
                </span>
                {searchQueries.length > 0 && (
                  <span>
                    • <strong className="text-slate-200">Queries:</strong>{" "}
                    {searchQueries.join(" | ")}
                  </span>
                )}
              </div>
              <span className="font-mono font-bold text-emerald-400">
                {filteredJobs.length} / {jobs.length} Roles
              </span>
            </div>
          )}

          {jobs.length === 0 ? (
            <div className="bg-[#0C0F19] rounded-2xl border border-dashed border-white/[0.12] p-12 text-center space-y-3">
              <h3 className="text-base font-bold text-white font-display">
                Ready to Query MySQL Job Index
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click &ldquo;Instant Match&rdquo; above or select a region chip to match against the pre-indexed job pool in MySQL.
              </p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-8 text-center text-sm text-slate-400">
              No roles match your current platform or score filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredJobs.map((job, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl border border-white/[0.08] hover:border-indigo-500/40 bg-[#0C0F19] transition space-y-4"
                >
                  {/* Job Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-xs font-mono font-bold text-slate-500">
                          #{idx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {job.platform}
                        </span>
                        <span className="px-2.5 py-0.5 text-xs font-medium rounded-md bg-white/[0.05] text-slate-300">
                          {job.seniority_level || "Entry Level"}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          • Posted {job.posted_ago} (
                          {job.posted_date ? job.posted_date.split("T")[0] : ""})
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-white font-display">
                        {job.job_title}{" "}
                        <span className="font-normal text-slate-400">
                          at {job.company_name}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Location: {job.location}
                      </p>
                    </div>

                    {/* Match Score Badge & Apply Button */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                          AI Match
                        </span>
                        <span className="text-lg font-extrabold text-emerald-400 font-display leading-none">
                          {job.match_score}%
                        </span>
                      </div>
                      <a
                        href={job.job_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition"
                      >
                        Apply on {job.platform} ↗
                      </a>
                    </div>
                  </div>

                  {job.job_summary && (
                    <p className="text-xs sm:text-sm text-slate-300 bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.06]">
                      <strong className="text-white">Role Summary:</strong>{" "}
                      {job.job_summary}
                    </p>
                  )}

                  {/* Matching & Missing Skills */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="block text-xs font-mono font-bold text-emerald-400 mb-1.5">
                        ✓ Matching Skills (In Your Resume)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(job.matching_skills) &&
                        job.matching_skills.length > 0 ? (
                          job.matching_skills.map((skill, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 rounded-md text-xs font-medium"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">
                            None specified
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-mono font-bold text-amber-400 mb-1.5">
                        + Missing Skills (To Learn / Add)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(job.missing_skills) &&
                        job.missing_skills.length > 0 ? (
                          job.missing_skills.map((skill, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 bg-amber-500/10 text-amber-300 border border-amber-500/25 rounded-md text-xs font-medium"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">None</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Why You Match & Tailoring Tip */}
                  <div className="pt-3 border-t border-white/[0.07] text-xs text-slate-400 space-y-2">
                    <p>
                      <strong className="text-slate-200">Why You Match:</strong>{" "}
                      {job.match_reason}
                    </p>
                    {job.tailoring_tip && (
                      <p className="text-indigo-200 bg-indigo-500/10 px-3.5 py-2.5 rounded-xl border border-indigo-500/25">
                        <strong className="text-indigo-300">
                          Tailoring Recommendation:
                        </strong>{" "}
                        {job.tailoring_tip}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default JobMatcher;

function AtsScoreGauge({ score = 0, size = 136 }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safeScore / 100) * circumference;

  let badgeClass =
    "bg-indigo-500/15 text-indigo-300 border-indigo-500/30 shadow-indigo-500/10";
  let gradeLabel = "Competitive Profile";
  let gradStart = "#6366f1";
  let gradEnd = "#a855f7";

  if (safeScore >= 80) {
    badgeClass =
      "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-emerald-500/10";
    gradeLabel = "Elite ATS Readiness";
    gradStart = "#10b981";
    gradEnd = "#38bdf8";
  } else if (safeScore < 65) {
    badgeClass =
      "bg-amber-500/15 text-amber-300 border-amber-500/30 shadow-amber-500/10";
    gradeLabel = "Optimization Needed";
    gradStart = "#f59e0b";
    gradEnd = "#ef4444";
  }

  const gradId = `atsGrad_${safeScore}_${size}`;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradStart} />
              <stop offset="100%" stopColor={gradEnd} />
            </linearGradient>
          </defs>
          {/* Dark Glass Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={strokeWidth}
          />
          {/* Neon Gradient Value Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out drop-shadow-[0_0_10px_rgba(99,102,241,0.45)]"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold text-white tracking-tight leading-none font-display">
            {safeScore}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mt-1">
            ATS / 100
          </span>
        </div>
      </div>

      <span
        className={`mt-3 px-3 py-1 rounded-full text-[11px] font-semibold border shadow-sm ${badgeClass}`}
      >
        {gradeLabel}
      </span>
    </div>
  );
}

export default AtsScoreGauge;

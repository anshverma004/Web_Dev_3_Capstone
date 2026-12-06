import { useState } from "react";
import { authSubmitApi, oauthLoginApi } from "../api/resumeApi";

const DEMO_ACCOUNTS = [
  {
    label: "Candidate Demo",
    email: "candidate@resumeiq.demo",
    password: "Candidate@123",
    badge: "Student",
  },
  {
    label: "Recruiter Demo",
    email: "recruiter@resumeiq.demo",
    password: "Recruiter@123",
    badge: "Employer",
  },
  {
    label: "Admin Demo",
    email: "admin@resumeiq.demo",
    password: "Admin@123",
    badge: "Admin",
  },
];

function AuthForm({ initialRegisterMode = false, onBackToHome, onLoginSuccess }) {
  const [isRegisterMode, setIsRegisterMode] = useState(initialRegisterMode);
  const [role, setRole] = useState("candidate");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMessage("");
    setAuthError("");

    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    const payload = isRegisterMode
      ? { name, email, password, role }
      : { email, password };

    try {
      const { ok, data } = await authSubmitApi(isRegisterMode, payload);

      if (!ok) {
        setAuthError(data.error || "Authentication failed");
        return;
      }

      if (isRegisterMode) {
        setAuthMessage(
          data.message || "Account created! Sign in below to enter your workspace."
        );
        setIsRegisterMode(false);
        setPassword("");
      } else {
        onLoginSuccess(data.user);
      }
    } catch {
      setAuthError("Could not connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthClick = async (provider) => {
    setAuthError("");
    setAuthMessage("");
    setSubmitting(true);
    try {
      const { ok, data } = await oauthLoginApi(provider);
      if (!ok) {
        setAuthError(data.error || `${provider} sign-in failed`);
        return;
      }
      onLoginSuccess(data.user);
    } catch {
      setAuthError("Could not connect to OAuth gateway.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demo) => {
    setIsRegisterMode(false);
    setEmail(demo.email);
    setPassword(demo.password);
    setAuthError("");
    setAuthMessage(`Loaded ${demo.label} credentials. Click "Sign In" to continue.`);
  };

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden bg-grid-pattern">
      {/* Ambient Radial Glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[650px] h-[380px] bg-gradient-to-tr from-indigo-600/25 via-violet-600/15 to-emerald-500/10 blur-[120px] rounded-full" />

      <div className="w-full max-w-md mb-4 relative z-10">
        {onBackToHome && (
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Home</span>
          </button>
        )}
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-[#0C0F19]/90 backdrop-blur-2xl border border-white/[0.1] shadow-2xl p-8">
        <div className="text-center mb-6">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 p-[1px] mx-auto mb-3 shadow-lg shadow-indigo-500/25">
            <div className="h-full w-full bg-[#090B10] rounded-[15px] flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          <h1 className="text-2xl font-extrabold text-white tracking-tight font-display">
            {isRegisterMode ? "Create Your Account" : "Sign In to ResumeIQ"}
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Role-Based Job &amp; Internship Portal + AI Resume Studio
          </p>
        </div>

        {/* 1-Click OAuth 2.0 Providers */}
        {!isRegisterMode && (
          <>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {["Google", "GitHub", "LinkedIn"].map((provider) => (
                <button
                  key={provider}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleOAuthClick(provider)}
                  className="py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-xs font-semibold text-slate-200 transition cursor-pointer"
                >
                  {provider}
                </button>
              ))}
            </div>

            {/* Quick Role Demo Accounts for Evaluators */}
            <div className="mb-5 p-3 rounded-2xl bg-white/[0.02] border border-white/[0.07] space-y-2">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 text-center">
                Quick Demo Accounts (Click to Autofill)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => fillDemoAccount(demo)}
                    className="py-1.5 px-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-[11px] font-semibold text-indigo-200 transition cursor-pointer"
                  >
                    {demo.badge}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {authMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            {authMessage}
          </div>
        )}
        {authError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
            {authError}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {isRegisterMode && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Select Your Role
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("candidate")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      role === "candidate"
                        ? "bg-indigo-600/25 text-white border-indigo-500"
                        : "bg-white/[0.03] text-slate-400 border-white/[0.1]"
                    }`}
                  >
                    Candidate / Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("recruiter")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      role === "recruiter"
                        ? "bg-emerald-600/25 text-white border-emerald-500"
                        : "bg-white/[0.03] text-slate-400 border-white/[0.1]"
                    }`}
                  >
                    Employer / Recruiter
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Mehta"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-slate-500 text-sm transition"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-slate-500 text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-slate-500 text-sm transition"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/25 border border-white/10 transition cursor-pointer mt-2"
          >
            {submitting
              ? "Authenticating..."
              : isRegisterMode
              ? `Create ${role === "recruiter" ? "Recruiter" : "Candidate"} Account →`
              : "Sign In to Workspace →"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/[0.08] text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(!isRegisterMode);
              setAuthError("");
              setAuthMessage("");
            }}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
          >
            {isRegisterMode
              ? "Already have an account? Sign In"
              : "Don't have an account? Create one free"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AuthForm;

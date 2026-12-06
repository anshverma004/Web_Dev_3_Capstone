import { useState, useEffect } from "react";
import { checkSessionApi, logoutApi } from "./api/resumeApi";
import LandingPage from "./pages/LandingPage";
import AuthForm from "./components/AuthForm";
import Dashboard from "./pages/Dashboard";
import RecruiterDashboard from "./pages/RecruiterDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import PortalJobsTab from "./components/PortalJobsTab";

const KNOWN_PATHS = new Set(["/", "/jobs", "/login", "/register", "/dashboard"]);

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentPath, setCurrentPath] = useState(window.location.pathname || "/");

  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setCurrentPath(path);
  };

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname || "/");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { ok, data } = await checkSessionApi();
        if (ok && data.user) {
          setUser(data.user);
        }
      } catch (err) {
        console.error("Session check error:", err);
      } finally {
        setCheckingAuth(false);
      }
    };
    checkSession();
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi();
      setUser(null);
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#06070B] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400 text-sm font-mono">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-500 animate-ping" />
          <span>Initializing ResumeIQ Portal...</span>
        </div>
      </div>
    );
  }

  // 404 Not Found Page for unrecognized URLs
  if (!KNOWN_PATHS.has(currentPath)) {
    return (
      <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-grid-pattern">
        <span className="text-xs font-mono uppercase tracking-widest text-rose-400 bg-rose-500/15 border border-rose-500/30 px-3 py-1 rounded-full">
          Error 404
        </span>
        <h1 className="text-4xl font-extrabold text-white font-display">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-400 max-w-md">
          The route <code className="text-indigo-300">{currentPath}</code> does not exist in ResumeIQ.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          ← Return to Home
        </button>
      </div>
    );
  }

  // Logged-In Role-Based Dashboards (Candidate / Recruiter / Admin)
  if (user) {
    if (user.role === "admin") {
      return <AdminDashboard user={user} onLogout={handleLogout} />;
    }
    if (user.role === "recruiter") {
      return <RecruiterDashboard user={user} onLogout={handleLogout} />;
    }
    return (
      <Dashboard
        user={user}
        onLogout={handleLogout}
        onUserNameChange={(newName) => setUser((prev) => ({ ...prev, name: newName }))}
      />
    );
  }

  // Public Guest Routes
  if (currentPath === "/login" || currentPath === "/register") {
    return (
      <AuthForm
        initialRegisterMode={currentPath === "/register"}
        onBackToHome={() => navigate("/")}
        onLoginSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          navigate("/dashboard");
        }}
      />
    );
  }

  if (currentPath === "/jobs") {
    return (
      <div className="min-h-screen bg-[#06070B] text-slate-100 bg-grid-pattern">
        <header className="sticky top-0 z-30 bg-[#090B12]/90 backdrop-blur-xl border-b border-white/[0.08] px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="text-sm font-bold text-white hover:text-indigo-300 transition cursor-pointer font-display"
            >
              ← ResumeIQ Home
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.05] rounded-xl cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Register Free →
              </button>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <PortalJobsTab
            user={null}
            onRequireLogin={() => navigate("/login")}
          />
        </main>
      </div>
    );
  }

  return (
    <LandingPage
      onSignIn={() => navigate("/login")}
      onGetStarted={() => navigate("/register")}
      onBrowseJobs={() => navigate("/jobs")}
    />
  );
}

export default App;

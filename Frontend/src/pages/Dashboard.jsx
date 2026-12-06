import { useState, useEffect } from "react";
import {
  fetchProfileApi,
  fetchHistoryApi,
  fetchNotificationsApi,
} from "../api/resumeApi";
import Sidebar from "../components/Sidebar";
import OverviewTab from "../components/OverviewTab";
import PortalJobsTab from "../components/PortalJobsTab";
import MyApplicationsTab from "../components/MyApplicationsTab";
import ResumeStudioTab from "../components/ResumeStudioTab";
import JobMatcher from "../components/JobMatcher";
import VersionsTab from "../components/VersionsTab";
import ProfileSettingsTab from "../components/ProfileSettingsTab";

const TAB_TITLES = {
  overview: {
    title: "Dashboard",
    subtitle: "Overview of your latest resume score, skills, and saved versions",
  },
  "portal-jobs": {
    title: "Job Board",
    subtitle: "Browse open internships and full-time roles posted by employers",
  },
  applications: {
    title: "My Applications",
    subtitle: "Track your application status and feedback from recruiters",
  },
  studio: {
    title: "Resume Analyzer",
    subtitle: "View your uploaded resume alongside your ATS score and improvement tips",
  },
  jobs: {
    title: "External Job Matches",
    subtitle: "Recent listings from LinkedIn, Internshala, and Remotive posted within 24 hours",
  },
  versions: {
    title: "My Resumes",
    subtitle: "Upload a new PDF or DOCX resume and compare earlier versions",
  },
  profile: {
    title: "Profile & Alerts",
    subtitle: "Update your contact links, view status notifications, or change password",
  },
};

function Dashboard({ user, onLogout, onUserNameChange }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const loadDashboardData = async (docId = null) => {
    setLoadingProfile(true);
    try {
      const [profileRes, historyRes, notifRes] = await Promise.all([
        fetchProfileApi(docId),
        fetchHistoryApi(),
        fetchNotificationsApi(),
      ]);

      if (profileRes.ok) {
        setProfile(profileRes.data.profile);
      } else {
        setProfile(null);
      }

      if (historyRes.ok) {
        setHistory(historyRes.data.history || []);
      }

      if (notifRes.ok) {
        setUnreadNotifications(notifRes.data.unread_count || 0);
      }
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const headerMeta = TAB_TITLES[activeTab] || TAB_TITLES.overview;

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col lg:flex-row bg-grid-pattern">
      {/* Left App Shell Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        activeProfile={profile}
        historyCount={history.length}
        unreadNotifications={unreadNotifications}
        onLogout={onLogout}
      />

      {/* Right Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Frosted Glass Workspace Header */}
        <header className="bg-[#090B12]/85 backdrop-blur-xl border-b border-white/[0.07] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-extrabold text-white tracking-tight font-display">
              {headerMeta.title}
            </h1>
            <p className="text-xs text-slate-400">{headerMeta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab !== "portal-jobs" && (
              <button
                type="button"
                onClick={() => setActiveTab("portal-jobs")}
                className="px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Browse Portal Jobs →
              </button>
            )}
            {activeTab !== "versions" && (
              <button
                type="button"
                onClick={() => setActiveTab("versions")}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/20 border border-white/10 transition cursor-pointer"
              >
                + Upload Resume
              </button>
            )}
          </div>
        </header>

        {/* Active Workspace Content */}
        <main className="p-6 max-w-7xl w-full mx-auto flex-1">
          {activeTab === "overview" && (
            <OverviewTab
              profile={profile}
              history={history}
              onNavigateTab={setActiveTab}
              onSelectVersion={(docId) => loadDashboardData(docId)}
            />
          )}

          {activeTab === "portal-jobs" && (
            <PortalJobsTab
              user={user}
              history={history}
              onApplicationSubmitted={() => loadDashboardData()}
            />
          )}

          {activeTab === "applications" && (
            <MyApplicationsTab onBrowseJobs={() => setActiveTab("portal-jobs")} />
          )}

          {activeTab === "studio" && (
            <ResumeStudioTab
              profile={profile}
              loadingProfile={loadingProfile}
              history={history}
              onSelectVersion={(docId) => loadDashboardData(docId)}
              onNavigateUpload={() => setActiveTab("versions")}
            />
          )}

          {activeTab === "jobs" && (
            <JobMatcher
              hasProfile={Boolean(profile)}
              documentId={profile?.document_id}
            />
          )}

          {activeTab === "versions" && (
            <VersionsTab
              activeProfile={profile}
              history={history}
              onSelectVersion={(docId) => loadDashboardData(docId)}
              onUploadSuccess={() => loadDashboardData()}
              onOpenStudio={() => setActiveTab("studio")}
            />
          )}

          {activeTab === "profile" && (
            <ProfileSettingsTab
              user={user}
              onProfileUpdated={onUserNameChange}
              onNotificationsChange={(count) => setUnreadNotifications(count)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;

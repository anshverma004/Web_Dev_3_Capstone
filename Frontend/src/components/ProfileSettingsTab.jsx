import { useState, useEffect } from "react";
import {
  fetchCandidateProfileApi,
  updateCandidateProfileApi,
  changePasswordApi,
  fetchNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from "../api/resumeApi";

function ProfileSettingsTab({ user, onProfileUpdated, onNotificationsChange }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    headline: "",
    phone: "",
    location: "",
    bio: "",
    education: "",
    experience_level: "Student / Fresher",
    skills_text: "",
    github_url: "",
    linkedin_url: "",
    portfolio_url: "",
  });
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [passErr, setPassErr] = useState("");

  // Notifications state
  const [notifications, setNotifications] = useState([]);

  const loadData = async () => {
    try {
      const [profRes, notifRes] = await Promise.all([
        fetchCandidateProfileApi(),
        fetchNotificationsApi(),
      ]);
      if (profRes.ok) {
        const p = profRes.data.profile || {};
        setForm({
          name: profRes.data.user?.name || user?.name || "",
          headline: p.headline || "",
          phone: p.phone || "",
          location: p.location || "",
          bio: p.bio || "",
          education: p.education || "",
          experience_level: p.experience_level || "Student / Fresher",
          skills_text: p.skills_text || "",
          github_url: p.github_url || "",
          linkedin_url: p.linkedin_url || "",
          portfolio_url: p.portfolio_url || "",
        });
      }
      if (notifRes.ok) {
        setNotifications(notifRes.data.notifications || []);
        if (onNotificationsChange) {
          onNotificationsChange(notifRes.data.unread_count || 0);
        }
      }
    } catch {
      // Ignore initial load issue
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setProfileMsg("");
    setProfileErr("");
    try {
      const { ok, data } = await updateCandidateProfileApi(form);
      if (!ok) {
        setProfileErr(data.error || "Could not update profile.");
        return;
      }
      setProfileMsg(data.message || "Profile saved!");
      if (onProfileUpdated) onProfileUpdated(form.name);
    } catch {
      setProfileErr("Server connection failed.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMsg("");
    setPassErr("");
    if (newPassword.length < 6) {
      setPassErr("New password must be at least 6 characters.");
      return;
    }
    try {
      const { ok, data } = await changePasswordApi(currentPassword, newPassword);
      if (!ok) {
        setPassErr(data.error || "Failed to change password.");
        return;
      }
      setPassMsg(data.message || "Password updated!");
      setCurrentPassword("");
      setNewPassword("");
    } catch {
      setPassErr("Network error.");
    }
  };

  const handleMarkRead = async (id) => {
    await markNotificationReadApi(id);
    loadData();
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsReadApi();
    loadData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Profile Editor */}
      <div className="lg:col-span-7 bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-5">
        <div>
          <span className="text-[11px] font-mono uppercase text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-md">
            Account &amp; Portfolio Details
          </span>
          <h2 className="text-lg font-bold text-white mt-2 font-display">
            Edit Profile &amp; Social Links
          </h2>
          <p className="text-xs text-slate-400">
            Recruiters view these details alongside your uploaded resume when reviewing your applications.
          </p>
        </div>

        {profileMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            ✓ {profileMsg}
          </div>
        )}
        {profileErr && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
            {profileErr}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Headline
              </label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                placeholder="CS Student | Full-Stack Developer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
              />
            </div>
          </div>

          {user?.role === "candidate" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Bengaluru, India"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Experience Level
                  </label>
                  <select
                    value={form.experience_level}
                    onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/[0.1] text-sm text-white"
                  >
                    <option value="Student / Fresher">Student / Fresher</option>
                    <option value="0-2 Years (Junior)">0-2 Years (Junior)</option>
                    <option value="2-5 Years (Mid-Level)">2-5 Years (Mid-Level)</option>
                    <option value="5+ Years (Senior)">5+ Years (Senior)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Bio / About
                </label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Education
                </label>
                <input
                  type="text"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                  placeholder="B.Tech CSE, Class of 2027"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Skills (Comma Separated)
                </label>
                <input
                  type="text"
                  value={form.skills_text}
                  onChange={(e) => setForm({ ...form, skills_text: e.target.value })}
                  placeholder="React, Node.js, MySQL, Python, Tailwind CSS"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    GitHub URL
                  </label>
                  <input
                    type="url"
                    value={form.github_url}
                    onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={form.linkedin_url}
                    onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={form.portfolio_url}
                    onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                    placeholder="https://your-portfolio.dev"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
          >
            {saving ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      </div>

      {/* Right 5 cols: Notifications Inbox + Security / Change Password */}
      <div className="lg:col-span-5 space-y-6">
        {/* Notifications Card */}
        <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white font-display">
              Notifications ({notifications.filter((n) => !n.is_read).length} unread)
            </h3>
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`p-3.5 rounded-xl border transition cursor-pointer ${
                    n.is_read
                      ? "bg-white/[0.02] border-white/[0.06] opacity-70"
                      : "bg-indigo-500/10 border-indigo-500/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs text-white">{n.title}</strong>
                    {!n.is_read && (
                      <span className="h-2 w-2 rounded-full bg-indigo-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {n.message}
                  </p>
                  <span className="block text-[10px] font-mono text-slate-500 mt-1.5">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Change Password Card */}
        <div className="bg-[#0C0F19] rounded-2xl border border-white/[0.08] p-6 space-y-4">
          <h3 className="text-sm font-bold text-white font-display">
            Account Security — Change Password
          </h3>

          {passMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
              ✓ {passMsg}
            </div>
          )}
          {passErr && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {passErr}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (min 6 chars)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-white text-xs font-bold cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ProfileSettingsTab;

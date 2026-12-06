const LIVE_RENDER_API = "https://resumeiq-backend-xopd.onrender.com/api";
const TOKEN_KEY = "resumeiq_auth_token";

const resolveApiBase = () => {
  const isLocalHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  let raw = (import.meta.env.VITE_API_BASE || "").trim();

  if (!raw) {
    return isLocalHost ? "http://localhost:4000/api" : LIVE_RENDER_API;
  }

  // Auto-fix missing protocol or misconfigured Render/Vercel URLs
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }
  raw = raw.replace(/\/+$/, "").replace(/\/test$/i, "");

  if (
    !isLocalHost &&
    (raw.includes("vercel.app") || raw.includes("resumeiq-backend.onrender.com"))
  ) {
    return LIVE_RENDER_API;
  }

  return raw.endsWith("/api") ? raw : `${raw}/api`;
};

const API_BASE = resolveApiBase();
export const STREAM_UPLOAD_URL = `${API_BASE}/resume/stream`;

const request = async (path, options = {}) => {
  const token = typeof window !== "undefined" ? sessionStorage.getItem(TOKEN_KEY) : null;
  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...options,
    headers,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok && !data.error) {
    data.error = `Request failed (HTTP ${res.status})`;
  }
  return { ok: res.ok, status: res.status, data };
};

// ==========================================
// 1. AUTH & ACCOUNT APIS
// ==========================================
export const checkSessionApi = () => request("/me", { method: "GET" });

export const authSubmitApi = async (isRegisterMode, payload) => {
  const result = await request(isRegisterMode ? "/register" : "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (result.ok && result.data?.token && typeof window !== "undefined") {
    sessionStorage.setItem(TOKEN_KEY, result.data.token);
  }
  return result;
};

export const oauthLoginApi = async (provider) => {
  const result = await request("/oauth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider }),
  });
  if (result.ok && result.data?.token && typeof window !== "undefined") {
    sessionStorage.setItem(TOKEN_KEY, result.data.token);
  }
  return result;
};

export const logoutApi = async () => {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(TOKEN_KEY);
  }
  const { ok } = await request("/logout", { method: "POST" });
  return ok;
};

export const changePasswordApi = (currentPassword, newPassword) =>
  request("/auth/password", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

// ==========================================
// 2. AI RESUME & EXTERNAL 24H JOB MATCHER APIS
// ==========================================
export const fetchProfileApi = (documentId = null) => {
  const query = documentId ? `?documentId=${encodeURIComponent(documentId)}` : "";
  return request(`/resume/profile${query}`, { method: "GET" });
};

export const fetchHistoryApi = () => request("/resume/history", { method: "GET" });

export const uploadResumeApi = (file) => {
  const formData = new FormData();
  formData.append("resume", file);
  return request("/resume/upload", {
    method: "POST",
    body: formData,
  });
};

export const fetchMatchingJobsApi = (
  location = "India",
  documentId = null,
  forceRefresh = false
) => {
  const params = new URLSearchParams();
  if (location) params.set("location", location);
  if (documentId) params.set("documentId", String(documentId));
  if (forceRefresh) params.set("refresh", "true");
  return request(`/resume/jobs?${params.toString()}`, { method: "GET" });
};

// ==========================================
// 3. CANDIDATE PROFILE, PORTAL JOBS, APPLICATIONS & NOTIFICATIONS
// ==========================================
export const fetchCandidateProfileApi = () => request("/profile", { method: "GET" });

export const updateCandidateProfileApi = (payload) =>
  request("/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchPortalJobsApi = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "" && v !== "All") {
      params.set(k, String(v).trim());
    }
  });
  const qs = params.toString();
  return request(`/portal/jobs${qs ? `?${qs}` : ""}`, { method: "GET" });
};

export const fetchPortalJobDetailApi = (jobId) =>
  request(`/portal/jobs/${jobId}`, { method: "GET" });

export const reportPortalJobApi = (jobId, reason) =>
  request(`/portal/jobs/${jobId}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });

export const applyToPortalJobApi = (payload) =>
  request("/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchMyApplicationsApi = () =>
  request("/applications/me", { method: "GET" });

export const withdrawApplicationApi = (appId) =>
  request(`/applications/${appId}`, { method: "DELETE" });

export const fetchNotificationsApi = () =>
  request("/notifications", { method: "GET" });

export const markNotificationReadApi = (id) =>
  request(`/notifications/${id}/read`, { method: "PATCH" });

export const markAllNotificationsReadApi = () =>
  request("/notifications/read-all", { method: "PATCH" });

// ==========================================
// 4. RECRUITER / EMPLOYER APIS
// ==========================================
export const fetchRecruiterCompanyApi = () =>
  request("/recruiter/company", { method: "GET" });

export const saveRecruiterCompanyApi = (payload) =>
  request("/recruiter/company", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchRecruiterJobsApi = () =>
  request("/recruiter/jobs", { method: "GET" });

export const createRecruiterJobApi = (payload) =>
  request("/recruiter/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const updateRecruiterJobApi = (jobId, payload) =>
  request(`/recruiter/jobs/${jobId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const deleteRecruiterJobApi = (jobId) =>
  request(`/recruiter/jobs/${jobId}`, { method: "DELETE" });

export const fetchRecruiterApplicantsApi = (jobId = null) => {
  const qs = jobId ? `?jobId=${jobId}` : "";
  return request(`/recruiter/applicants${qs}`, { method: "GET" });
};

export const updateApplicantStatusApi = (appId, status, recruiter_notes) =>
  request(`/recruiter/applications/${appId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, recruiter_notes }),
  });

// ==========================================
// 5. ADMIN APIS
// ==========================================
export const fetchAdminOverviewApi = () =>
  request("/admin/overview", { method: "GET" });

export const fetchAdminUsersApi = () =>
  request("/admin/users", { method: "GET" });

export const updateAdminUserApi = (userId, payload) =>
  request(`/admin/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchAdminCompaniesApi = () =>
  request("/admin/companies", { method: "GET" });

export const verifyAdminCompanyApi = (companyId, verification_status) =>
  request(`/admin/companies/${companyId}/verify`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verification_status }),
  });

export const fetchAdminJobsApi = () =>
  request("/admin/jobs", { method: "GET" });

export const deleteAdminJobApi = (jobId) =>
  request(`/admin/jobs/${jobId}`, { method: "DELETE" });

export const clearAdminJobReportApi = (jobId) =>
  request(`/admin/jobs/${jobId}/clear-report`, { method: "PATCH" });

function Navbar({ user, onLogout }) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
            AI
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              AI Resume &amp; CV Analyzer
            </h1>
            <p className="text-xs text-slate-500">
              ATS Scoring &amp; Real-Time Multi-Platform Job Matcher
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">
            Logged in as <strong className="text-slate-900">{user.name}</strong>
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;

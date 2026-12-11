const DEPARTMENTS = ["CS", "IT", "AI"];
const YEARS = [1, 2, 3, 4];

function LayoutShell({
  role,
  activeTab,
  onSelectTab,
  onLogout,
  department,
  year,
  onChangeDepartment,
  onChangeYear,
  sidebarOpen,
  onToggleSidebar,
  children,
}) {
  const isTeacher = role === "teacher";

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-block">
          {isTeacher && (
            <button
              type="button"
              className="hamburger-btn"
              aria-label="Toggle sidebar"
              onClick={onToggleSidebar}
            >
              &#9776;
            </button>
          )}
          <h1 className="brand-title">EduStat</h1>
          <span className="role-badge">
            {isTeacher
              ? "Teacher Workspace"
              : role === "student"
              ? "Student Portal"
              : "Sign In"}
          </span>
        </div>

        <div className="header-right">
          {isTeacher && (
            <span className="active-cohort-pill">
              {department} • Year {year}
            </span>
          )}
          {role && (
            <button className="btn-secondary" onClick={onLogout}>
              Logout
            </button>
          )}
        </div>
      </header>

      <div className="workspace-body">
        {isTeacher && sidebarOpen && (
          <aside className="sidebar">
            <div className="sidebar-cohort">
              <div className="form-group sidebar-field">
                <label htmlFor="sidebar-dept">Department</label>
                <select
                  id="sidebar-dept"
                  value={department}
                  onChange={(e) => onChangeDepartment(e.target.value)}
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group sidebar-field">
                <label htmlFor="sidebar-year">Year</label>
                <select
                  id="sidebar-year"
                  value={year}
                  onChange={(e) => onChangeYear(Number(e.target.value))}
                >
                  {YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      Year {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <nav className="sidebar-nav">
              <button
                type="button"
                className={
                  activeTab === "dashboard" ? "sidebar-btn active" : "sidebar-btn"
                }
                onClick={() => onSelectTab("dashboard")}
              >
                Dashboard
              </button>
              <button
                type="button"
                className={
                  activeTab === "students" ? "sidebar-btn active" : "sidebar-btn"
                }
                onClick={() => onSelectTab("students")}
              >
                Students
              </button>
              <button
                type="button"
                className={
                  activeTab === "attendance" ? "sidebar-btn active" : "sidebar-btn"
                }
                onClick={() => onSelectTab("attendance")}
              >
                Attendance
              </button>
              <button
                type="button"
                className={
                  activeTab === "questions" ? "sidebar-btn active" : "sidebar-btn"
                }
                onClick={() => onSelectTab("questions")}
              >
                Exam Bank
              </button>
              <button
                type="button"
                className={
                  activeTab === "exam-history"
                    ? "sidebar-btn active"
                    : "sidebar-btn"
                }
                onClick={() => onSelectTab("exam-history")}
              >
                Exam History
              </button>
            </nav>
          </aside>
        )}

        <main className="main-body">{children}</main>
      </div>

      <footer className="app-footer">
        <span>EduStat Academic Portal</span>
        <span>
          {isTeacher
            ? `${department} — Year ${year}`
            : role === "student"
            ? "Signed in as STUDENT"
            : "Separate Teacher & Student Access"}
        </span>
      </footer>
    </div>
  );
}

export default LayoutShell;
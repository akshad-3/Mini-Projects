import { useEffect, useState } from "react";
import { API_BASE } from "../config/api";

function DashboardPage({ department, year }) {
  const [students, setStudents] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [stuRes, qRes, resRes] = await Promise.all([
          fetch(`${API_BASE}/students`),
          fetch(`${API_BASE}/questions`),
          fetch(`${API_BASE}/exam-results`),
        ]);

        if (!stuRes.ok || !qRes.ok || !resRes.ok) {
          throw new Error("Failed to load dashboard data");
        }

        const [stuData, qData, resData] = await Promise.all([
          stuRes.json(),
          qRes.json(),
          resRes.json(),
        ]);

        setStudents(stuData);
        setQuestions(qData);
        setResults(resData);
      } catch (err) {
        setError(err.message || "Error loading dashboard");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const cohortStudents = students.filter(
    (s) => s.department === department && Number(s.year) === Number(year)
  );
  const presentCount = cohortStudents.filter(
    (s) => s.status === "Present"
  ).length;
  const cohortIds = new Set(cohortStudents.map((s) => s.id));
  const cohortResults = results.filter((r) => cohortIds.has(r.studentId));

  if (loading) {
    return (
      <div className="panel">
        <p>
          Loading {department} Year {year} dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="dashboard-view">
      {error && <p className="status-banner">{error}</p>}

      <div className="panel">
        <span className="pill-tag">Teacher Overview</span>
        <h2>
          {department} — Year {year}
        </h2>
        <p className="muted-text">
          Showing class metrics and recent exam activity for {department} Year{" "}
          {year}.
        </p>
      </div>

      <div className="stats-grid">
        <div className="panel stat-card">
          <span className="stat-label">Class Strength</span>
          <strong className="stat-value">{cohortStudents.length}</strong>
          <span className="stat-meta">
            {department} • Year {year}
          </span>
        </div>

        <div className="panel stat-card">
          <span className="stat-label">Present Today</span>
          <strong className="stat-value">{presentCount}</strong>
          <span className="stat-meta">
            Absent: {cohortStudents.length - presentCount}
          </span>
        </div>

        <div className="panel stat-card">
          <span className="stat-label">Exam Bank</span>
          <strong className="stat-value">{questions.length}</strong>
          <span className="stat-meta">Active MCQs</span>
        </div>

        <div className="panel stat-card">
          <span className="stat-label">Batch Submissions</span>
          <strong className="stat-value">{cohortResults.length}</strong>
          <span className="stat-meta">Completed tests</span>
        </div>
      </div>

      <div className="panel">
        <h3>
          Recent Submissions ({department} • Year {year})
        </h3>
        {cohortResults.length === 0 ? (
          <p className="muted-text">
            No exam submissions yet for this department and year.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Student</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {cohortResults.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>{item.rollNumber || "—"}</td>
                    <td>{item.studentName}</td>
                    <td>
                      {item.score} / {item.totalQuestions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;
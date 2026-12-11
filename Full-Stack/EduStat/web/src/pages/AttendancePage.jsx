import { useEffect, useState } from "react";
import { API_BASE } from "../config/api";

function AttendancePage({ department, year }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStudents() {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`${API_BASE}/students`);
      if (!res.ok) throw new Error("Failed to fetch students");
      const data = await res.json();
      setStudents(Array.isArray(data) ? data : data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, [department, year]);

  const cohortStudents = students.filter((s) => {
    const stuDept = String(s.department || "CS").trim().toUpperCase();
    const stuYear = Number(s.year || 1);
    return (
      stuDept === String(department).trim().toUpperCase() &&
      stuYear === Number(year)
    );
  });

  async function handleToggleStatus(student) {
    const nextStatus = student.status === "Present" ? "Absent" : "Present";
    try {
      setError("");
      const res = await fetch(`${API_BASE}/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Could not update attendance");
      const updated = await res.json();
      setStudents((prev) =>
        prev.map((item) => (item.id === student.id ? updated : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResetCohort() {
    try {
      setError("");
      await Promise.all(
        cohortStudents.map((stu) =>
          fetch(`${API_BASE}/students/${stu.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "Absent" }),
          })
        )
      );
      await loadStudents();
    } catch (err) {
      setError(err.message || "Failed to reset attendance");
    }
  }

  function downloadCsvFile(filename, headers, list) {
    const today = new Date().toISOString().split("T")[0];
    const rows = list.map((s) =>
      [
        `"${today}"`,
        `"${s.department || department}"`,
        `"${s.year || year}"`,
        `"${(s.rollNumber || "").replace(/"/g, '""')}"`,
        `"${(s.name || "").replace(/"/g, '""')}"`,
        `"${s.status || "Absent"}"`,
      ].join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    if (cohortStudents.length === 0) return;
    const today = new Date().toISOString().split("T")[0];
    downloadCsvFile(
      `attendance-${department}-Y${year}-${today}.csv`,
      ["Date", "Department", "Year", "Roll Number", "Student Name", "Status"],
      cohortStudents
    );
  }

  function handleExportAbsentCsv() {
    const absentStudents = cohortStudents.filter(
      (s) => (s.status || "Absent") === "Absent"
    );
    if (absentStudents.length === 0) return;
    const today = new Date().toISOString().split("T")[0];
    downloadCsvFile(
      `absent-${department}-Y${year}-${today}.csv`,
      ["Date", "Department", "Year", "Roll Number", "Student Name", "Status"],
      absentStudents
    );
  }

  if (loading) {
    return (
      <div className="panel">
        <p>
          Loading attendance for {department} Year {year}...
        </p>
      </div>
    );
  }

  const absentCount = cohortStudents.filter(
    (s) => (s.status || "Absent") === "Absent"
  ).length;

  return (
    <div className="panel">
      <div className="section-header-row">
        <div>
          <h2>
            Attendance — {department} (Year {year})
          </h2>
          <p className="muted-text">
            Present: {cohortStudents.filter((s) => s.status === "Present").length} /{" "}
            {cohortStudents.length}
          </p>
        </div>

        <div className="button-group">
          <button
            className="btn-primary"
            onClick={handleExportCsv}
            disabled={cohortStudents.length === 0}
          >
            Export Attendance CSV
          </button>
          <button
            className="btn-secondary"
            onClick={handleExportAbsentCsv}
            disabled={absentCount === 0}
          >
            Export Absent CSV
          </button>
          <button
            className="btn-secondary"
            onClick={handleResetCohort}
            disabled={cohortStudents.length === 0}
          >
            Reset All to Absent
          </button>
        </div>
      </div>

      {error && <p className="status-banner">{error}</p>}

      {cohortStudents.length === 0 ? (
        <p className="muted-text">
          No students in {department} Year {year} yet. Use <strong>Students</strong>{" "}
          to add them.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Name</th>
                <th>Status</th>
                <th>Toggle</th>
              </tr>
            </thead>
            <tbody>
              {cohortStudents.map((stu) => (
                <tr key={stu.id}>
                  <td>{stu.rollNumber}</td>
                  <td>{stu.name}</td>
                  <td>
                    <span
                      className={
                        stu.status === "Present"
                          ? "badge-present"
                          : "badge-absent"
                      }
                    >
                      {stu.status || "Absent"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn-secondary"
                      onClick={() => handleToggleStatus(stu)}
                    >
                      Mark {stu.status === "Present" ? "Absent" : "Present"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AttendancePage;
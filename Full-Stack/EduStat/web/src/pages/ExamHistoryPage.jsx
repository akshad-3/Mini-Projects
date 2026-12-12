import { useEffect, useState } from "react";
import { API_BASE } from "../config/api";

function formatDateTime(value) {
  if (!value) return "Not recorded";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString([], {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStartSchedule(exam) {
  const dateStr = exam.publishDate || "";
  const timeStr = exam.publishTime || "";
  if (!dateStr && !timeStr) {
    return "Flexible";
  }
  const combined = new Date(`${dateStr || "2026-01-01"}T${timeStr || "00:00"}`);
  if (!Number.isNaN(combined.getTime()) && dateStr && timeStr) {
    return combined.toLocaleString([], {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return `${dateStr} ${timeStr}`.trim();
}

function formatTimeTaken(record) {
  const raw =
    record.timeTaken ??
    record.durationTaken ??
    record.timeSpent ??
    record.elapsedTime;
  if (raw === undefined || raw === null || raw === "") return "—";
  if (typeof raw === "number") return `${raw} min`;
  return String(raw);
}

function formatScore(record) {
  if (record.score !== undefined && record.totalQuestions !== undefined) {
    return `${record.score} / ${record.totalQuestions}`;
  }
  if (record.score !== undefined) {
    return String(record.score);
  }
  return "—";
}

function isStudentPresent(record) {
  if (!record) return false;
  if (
    record.status === "Absent" ||
    record.present === false ||
    record.attended === false
  ) {
    return false;
  }
  return Boolean(
    record.status === "Present" ||
      record.present === true ||
      record.attended === true ||
      record.submittedAt ||
      record.createdAt
  );
}

function downloadCsv(filename, headers, rows) {
  const lines = [headers, ...rows];
  const csvContent = lines
    .map((cols) =>
      cols.map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ExamHistoryPage({
  exams: propExams,
  examResults: propResults,
  students: propStudents,
  department,
  year,
}) {
  const [exams, setExams] = useState(() => {
    if (Array.isArray(propExams) && propExams.length > 0) return propExams;
    try {
      const saved = localStorage.getItem("edustat_exam_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [examResults, setExamResults] = useState(() => {
    if (Array.isArray(propResults) && propResults.length > 0) return propResults;
    try {
      const saved = localStorage.getItem("edustat_exam_results");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [students, setStudents] = useState(
    Array.isArray(propStudents) ? propStudents : []
  );
  const [expandedExamId, setExpandedExamId] = useState(null);

  useEffect(() => {
    if (Array.isArray(propExams)) setExams(propExams);
  }, [propExams]);

  useEffect(() => {
    if (Array.isArray(propResults)) setExamResults(propResults);
  }, [propResults]);

  useEffect(() => {
    if (Array.isArray(propStudents)) setStudents(propStudents);
  }, [propStudents]);

  useEffect(() => {
    async function fetchFallbackData() {
      try {
        if (!Array.isArray(propResults)) {
          const res = await fetch(`${API_BASE}/exam-results`);
          if (res.ok) {
            const data = await res.json();
            const list = Array.isArray(data) ? data : [];
            setExamResults((prev) => (list.length > 0 ? list : prev));
          }
        }
        if (!Array.isArray(propStudents)) {
          const res = await fetch(`${API_BASE}/students`);
          if (res.ok) {
            const data = await res.json();
            setStudents(Array.isArray(data) ? data : []);
          }
        }
      } catch {
        // ignore network errors if props/localStorage already supplied data
      }
    }
    fetchFallbackData();
  }, [propResults, propStudents]);

  function getScopedStudents() {
    return students.filter((s) => {
      const deptMatch =
        !department ||
        !s.department ||
        String(s.department).trim().toLowerCase() ===
          String(department).trim().toLowerCase();
      const yearMatch =
        !year ||
        !s.year ||
        String(s.year).trim().toLowerCase() ===
          String(year).trim().toLowerCase();
      return deptMatch && yearMatch;
    });
  }

  function getRowsForExam(exam) {
    const targetExamId = String(exam?.id ?? exam?._id ?? "").trim();
    const targetExamTitle = String(exam?.title ?? "").trim().toLowerCase();

    const matchingResults = examResults.filter((r) => {
      const resExamId = String(r?.examId ?? r?.exam_id ?? "").trim();
      const resExamTitle = String(r?.examTitle ?? r?.title ?? "")
        .trim()
        .toLowerCase();

      if (targetExamId && resExamId && targetExamId === resExamId) {
        return true;
      }
      if (targetExamTitle && resExamTitle && targetExamTitle === resExamTitle) {
        return true;
      }
      return false;
    });

    const scopedStudents = getScopedStudents();

    const presentRows = matchingResults
      .filter((r) => isStudentPresent(r))
      .map((r, idx) => ({
        key: r._id || r.id || `present-${idx}`,
        roll: r.rollNumber ?? r.roll ?? r.rollNo ?? "—",
        name: r.studentName || r.name || "Unknown Student",
        status: "Present",
        timeTaken: formatTimeTaken(r),
        score: formatScore(r),
      }));

    const presentRolls = new Set(
      presentRows
        .map((p) => String(p.roll).trim().toLowerCase())
        .filter((val) => val && val !== "—")
    );
    const presentNames = new Set(
      presentRows
        .map((p) => String(p.name).trim().toLowerCase())
        .filter((val) => val && val !== "unknown student")
    );

    const absentRows = scopedStudents
      .filter((s) => {
        const sRoll = String(s.rollNumber ?? s.roll ?? s.rollNo ?? "")
          .trim()
          .toLowerCase();
        const sName = String(s.name || s.studentName || "")
          .trim()
          .toLowerCase();
        const alreadyPresent =
          (sRoll && presentRolls.has(sRoll)) ||
          (sName && presentNames.has(sName));
        return !alreadyPresent;
      })
      .map((s, idx) => ({
        key: s._id || s.id || `absent-${idx}`,
        roll: s.rollNumber ?? s.roll ?? s.rollNo ?? "—",
        name: s.name || s.studentName || "Unknown Student",
        status: "Absent",
        timeTaken: "—",
        score: "—",
      }));

    return [...presentRows, ...absentRows];
  }

  function handleExportSingleExamCsv(exam, rows) {
    const safeTitle = (exam.title || "exam")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    downloadCsv(
      `edustat-${safeTitle || "exam"}-results.csv`,
      [
        "Exam Title",
        "Published At",
        "Exam Start",
        "Roll",
        "Name",
        "Status",
        "Time Taken",
        "Score",
      ],
      rows.map((row) => [
        exam.title || "Untitled Exam",
        formatDateTime(exam.publishedAt),
        formatStartSchedule(exam),
        row.roll,
        row.name,
        row.status,
        row.timeTaken,
        row.score,
      ])
    );
  }

  function handleDeleteExam(examId) {
    if (
      !window.confirm(
        "Delete this published exam from Exam History? This cannot be undone."
      )
    ) {
      return;
    }

    const updated = exams.filter((e) => e.id !== examId);
    setExams(updated);
    if (expandedExamId === examId) {
      setExpandedExamId(null);
    }

    try {
      localStorage.setItem("edustat_exam_history", JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div className="panel">
      <div className="section-header-row">
        <h2>Exam History</h2>
      </div>

      {exams.length === 0 ? (
        <p className="muted-text">No published exams recorded yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {exams.map((exam) => {
            const isOpen = expandedExamId === exam.id;
            const rows = isOpen ? getRowsForExam(exam) : [];

            return (
              <div
                key={exam.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "14px 16px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedExamId(isOpen ? null : exam.id)}
                    style={{
                      flex: 1,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <strong>{exam.title || "Untitled Exam"}</strong>
                    <span
                      className="muted-text"
                      style={{ whiteSpace: "nowrap" }}
                    >
                      Published: {formatDateTime(exam.publishedAt)} • Start:{" "}
                      {formatStartSchedule(exam)}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleDeleteExam(exam.id)}
                  >
                    Delete
                  </button>
                </div>

                {isOpen && (
                  <div className="table-wrap" style={{ padding: "0 16px 16px" }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Roll</th>
                          <th>Name</th>
                          <th>Status</th>
                          <th>Time Taken</th>
                          <th>Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr>
                            <td colSpan="5">No student records available.</td>
                          </tr>
                        ) : (
                          rows.map((row) => (
                            <tr key={row.key}>
                              <td>{row.roll}</td>
                              <td>{row.name}</td>
                              <td>
                                {row.status === "Present" ? (
                                  <span className="badge-present">Present</span>
                                ) : (
                                  <span className="badge-absent">Absent</span>
                                )}
                              </td>
                              <td>{row.timeTaken}</td>
                              <td>{row.score}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "12px",
                      }}
                    >
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleExportSingleExamCsv(exam, rows)}
                      >
                        Export as CSV
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ExamHistoryPage;
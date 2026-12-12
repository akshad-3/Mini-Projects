import { useEffect, useState } from "react";
import { API_BASE } from "./config/api";
import LayoutShell from "./components/LayoutShell";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import StudentsManagePage from "./pages/StudentsManagePage";
import AttendancePage from "./pages/AttendancePage";
import TeacherExamPage from "./pages/TeacherExamPage";
import ExamHistoryPage from "./pages/ExamHistoryPage";
import StudentPortalPage from "./pages/StudentPortalPage";

function App() {
  const [role, setRole] = useState(null); // null | "teacher" | "student"
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [department, setDepartment] = useState("CS");
  const [year, setYear] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [examResults, setExamResults] = useState(() => {
    try {
      const saved = localStorage.getItem("edustat_exam_results");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("edustat_exam_results", JSON.stringify(examResults));
    } catch {
      // ignore storage errors
    }
  }, [examResults]);
  const [examHistory, setExamHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("edustat_exam_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (role !== "teacher") return;
    let active = true;

    async function loadResults() {
      try {
        const res = await fetch(`${API_BASE}/exam-results`);
        if (!res.ok) return;
        const data = await res.json();
        const remoteList = Array.isArray(data) ? data : data.results || [];
        if (active) {
          setExamResults((prev) => {
            if (remoteList.length === 0 && prev.length > 0) return prev;
            const seen = new Set(
              remoteList.map(
                (item) =>
                  `${item.examId || item.examTitle || ""}::${
                    item.rollNumber || ""
                  }::${item.studentName || ""}`
              )
            );
            const localOnly = prev.filter((item) => {
              const key = `${item.examId || item.examTitle || ""}::${
                item.rollNumber || ""
              }::${item.studentName || ""}`;
              return !seen.has(key);
            });
            return [...remoteList, ...localOnly];
          });
        }
      } catch {
        // keep current results if request fails
      }
    }

    loadResults();
    return () => {
      active = false;
    };
  }, [role, activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem("edustat_exam_history", JSON.stringify(examHistory));
    } catch {
      // ignore storage errors
    }
  }, [examHistory]);

  useEffect(() => {
    if (activeTab === "exam-history" || role === "student") {
      try {
        const saved = localStorage.getItem("edustat_exam_history");
        if (saved) setExamHistory(JSON.parse(saved));
      } catch {
        // ignore storage errors
      }
    }
  }, [activeTab, role]);

  async function handleStudentExamSubmit(submissionPayload) {
    try {
      const res = await fetch(`${API_BASE}/exam-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submissionPayload),
      });
      if (res.ok) {
        const saved = await res.json();
        setExamResults((prev) => [
          saved && typeof saved === "object" ? saved : submissionPayload,
          ...prev,
        ]);
        return;
      }
    } catch {
      // fall back to local state if backend request fails
    }
    setExamResults((prev) => [submissionPayload, ...prev]);
  }

  function handleLoginSuccess(loggedRole, user) {
    setRole(loggedRole);
    setCurrentUser(user);
    setActiveTab(loggedRole === "teacher" ? "dashboard" : "exam");
  }

  function handleLogout() {
    setRole(null);
    setCurrentUser(null);
    setActiveTab("dashboard");
  }
  function isStudentPresent(row) {
  if (!row) return false;
  if (
    row.status === "Absent" ||
    row.present === false ||
    row.attended === false
  ) {
    return false;
  }
  return Boolean(
    row.status === "Present" ||
      row.present === true ||
      row.attended === true ||
      row.submittedAt ||
      row.createdAt
  );
}

  function handleExportResultsCsv() {
  if (examResults.length === 0) return;

  const headers = [
    "Roll Number",
    "Student Name",
    "Attendance",
    "Score",
    "Total Questions",
    "Percentage",
    "Exam Date & Time",
  ];

  const rows = examResults.map((r) => {
    const attendanceStatus = isStudentPresent(r) ? "Present" : "Absent";
    const pct =
      r.totalQuestions > 0
        ? `${Math.round(((r.score ?? 0) / r.totalQuestions) * 100)}%`
        : "0%";
    const rawDate = r.createdAt || r.submittedAt;
    const dateStr = rawDate
      ? new Date(rawDate).toLocaleString().replace(/,/g, "")
      : "Not recorded";

    return [
      `"${String(r.rollNumber || "").replace(/"/g, '""')}"`,
      `"${String(r.studentName || "Student").replace(/"/g, '""')}"`,
      `"${attendanceStatus}"`,
      r.score ?? 0,
      r.totalQuestions ?? 0,
      pct,
      `"${dateStr.replace(/"/g, '""')}"`,
    ].join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "edustat-exam-results.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

  return (
    <LayoutShell
      role={role}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={handleLogout}
      department={department}
      year={year}
      onChangeDepartment={setDepartment}
      onChangeYear={setYear}
      sidebarOpen={sidebarOpen}
      onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
    >
      {!role && <LoginPage onLoginSuccess={handleLoginSuccess} />}

      {role === "teacher" && (
        <>
          {activeTab === "dashboard" && (
            <DashboardPage department={department} year={year} />
          )}
          {activeTab === "students" && (
            <StudentsManagePage department={department} year={year} />
          )}
          {activeTab === "attendance" && (
            <AttendancePage department={department} year={year} />
          )}
          {activeTab === "questions" && (
            <TeacherExamPage
              department={department}
              year={year}
              onExamPublished={(newEntry) =>
                setExamHistory((prev) => [newEntry, ...prev])
              }
            />
          )}
          {activeTab === "exam-history" && (
            <ExamHistoryPage
              exams={examHistory}
              examResults={examResults}
              department={department}
              year={year}
              onExportCsv={handleExportResultsCsv}
            />
          )}
        </>
      )}

      {role === "student" && (
        <StudentPortalPage
          student={currentUser}
          exams={examHistory}
          onSubmitExam={handleStudentExamSubmit}
        />
      )}
    </LayoutShell>
  );
}

export default App;
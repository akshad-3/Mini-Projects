import { useEffect, useState } from "react";
import { API_BASE } from "./config/api";
import LayoutShell from "./components/LayoutShell";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import StudentsManagePage from "./pages/StudentsManagePage";
import AttendancePage from "./pages/AttendancePage";
import TeacherExamPage from "./pages/TeacherExamPage";
import StudentExamPage from "./pages/StudentExamPage";
import ExamHistoryPage from "./pages/ExamHistoryPage";

function App() {
  const [role, setRole] = useState(null); // null | "teacher" | "student"
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [department, setDepartment] = useState("CS");
  const [year, setYear] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [examResults, setExamResults] = useState([]);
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
        if (active) {
          setExamResults(Array.isArray(data) ? data : data.results || []);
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
    if (activeTab === "exam-history") {
      try {
        const saved = localStorage.getItem("edustat_exam_history");
        if (saved) setExamHistory(JSON.parse(saved));
      } catch {
        // ignore storage errors
      }
    }
  }, [activeTab]);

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

  function handleExportResultsCsv() {
    if (examResults.length === 0) return;

    const headers = [
      "Roll Number",
      "Student Name",
      "Score",
      "Total Questions",
      "Percentage",
      "Exam Date & Time",
    ];

    const rows = examResults.map((r) => {
      const pct =
        r.totalQuestions > 0
          ? `${Math.round((r.score / r.totalQuestions) * 100)}%`
          : "0%";
      const rawDate = r.createdAt || r.submittedAt;
      const dateStr = rawDate
        ? new Date(rawDate).toLocaleString().replace(/,/g, "")
        : "Not recorded";

      return [
        `"${String(r.rollNumber || "").replace(/"/g, '""')}"`,
        `"${String(r.studentName || "Student").replace(/"/g, '""')}"`,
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
            <TeacherExamPage department={department} year={year} />
          )}
          {activeTab === "exam-history" && (
            <ExamHistoryPage
              examHistory={examHistory}
              examResults={examResults}
              onExportCsv={handleExportResultsCsv}
            />
          )}
        </>
      )}

      {role === "student" && <StudentExamPage currentUser={currentUser} />}
    </LayoutShell>
  );
}

export default App;
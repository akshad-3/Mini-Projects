import { useState } from "react";
import LayoutShell from "./components/LayoutShell";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import StudentsManagePage from "./pages/StudentsManagePage";
import AttendancePage from "./pages/AttendancePage";
import TeacherExamPage from "./pages/TeacherExamPage";
import StudentExamPage from "./pages/StudentExamPage";

function App() {
  const [role, setRole] = useState(null); // null | "teacher" | "student"
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [department, setDepartment] = useState("CS");
  const [year, setYear] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
        </>
      )}

      {role === "student" && <StudentExamPage currentUser={currentUser} />}
    </LayoutShell>
  );
}

export default App;
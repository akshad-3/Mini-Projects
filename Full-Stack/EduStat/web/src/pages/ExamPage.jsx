import { useState } from "react";
import TeacherExamPage from "./TeacherExamPage";
import StudentExamPage from "./StudentExamPage";

function ExamPage() {
  const [examRole, setExamRole] = useState("teacher");

  return (
    <div>
      <div className="panel" style={{ display: "flex", gap: "10px" }}>
        <button
          className={examRole === "teacher" ? "btn-primary" : "btn-secondary"}
          onClick={() => setExamRole("teacher")}
        >
          Teacher View
        </button>
        <button
          className={examRole === "student" ? "btn-primary" : "btn-secondary"}
          onClick={() => setExamRole("student")}
        >
          Student Exam View
        </button>
      </div>

      {examRole === "teacher" ? <TeacherExamPage /> : <StudentExamPage />}
    </div>
  );
}

export default ExamPage;
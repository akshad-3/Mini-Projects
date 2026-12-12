import { useEffect, useState } from "react";
import ActiveExamRunner from "../components/ActiveExamRunner";
import { formatExamStartTime, formatPublishedTime } from "../utils/examFormatters";

function StudentPortalPage({ student, exams: propExams, onSubmitExam }) {
  const [exams, setExams] = useState(() => {
    if (Array.isArray(propExams) && propExams.length > 0) return propExams;
    try {
      const saved = localStorage.getItem("edustat_exam_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedExamId, setSelectedExamId] = useState(null);
  const [activeExam, setActiveExam] = useState(null);
  const [submittedNotice, setSubmittedNotice] = useState("");

  useEffect(() => {
    if (Array.isArray(propExams)) setExams(propExams);
  }, [propExams]);

  const selectedExam =
    exams.find((e) => String(e.id) === String(selectedExamId)) || null;

  async function handleExamComplete(submissionPayload) {
    if (typeof onSubmitExam === "function") {
      await onSubmitExam(submissionPayload);
    }
    setActiveExam(null);
    setSubmittedNotice(
      `Your test "${submissionPayload.examTitle}" has been submitted. Results will be shared by your teacher.`
    );
  }

  if (activeExam) {
    return (
      <ActiveExamRunner
        exam={activeExam}
        student={student}
        onSubmitExam={handleExamComplete}
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="panel">
        <div className="section-header-row">
          <div>
            <h2 style={{ marginBottom: "4px" }}>Published Tests</h2>
            <p className="muted-text" style={{ marginBottom: 0 }}>
              Select a test to view details and start your exam.
            </p>
          </div>
          {student && (
            <span className="active-cohort-pill">
              {student.name}
              {student.rollNumber ? ` • Roll ${student.rollNumber}` : ""}
            </span>
          )}
        </div>

        {submittedNotice && (
          <div className="success-banner">{submittedNotice}</div>
        )}

        {exams.length === 0 ? (
          <p className="muted-text">No published tests available right now.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {exams.map((exam) => {
              const isSelected = String(exam.id) === String(selectedExamId);
              return (
                <button
                  key={exam.id}
                  type="button"
                  onClick={() => {
                    setSelectedExamId(exam.id);
                    setSubmittedNotice("");
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "16px",
                    padding: "14px 16px",
                    borderRadius: "8px",
                    border: isSelected
                      ? "1.5px solid #2563eb"
                      : "1px solid #e5e7eb",
                    backgroundColor: isSelected ? "#eff6ff" : "#ffffff",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <strong>{exam.title || "Untitled Exam"}</strong>
                  <span className="muted-text" style={{ whiteSpace: "nowrap" }}>
                    Published: {formatPublishedTime(exam.publishedAt)} • Start:{" "}
                    {formatExamStartTime(exam)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedExam && (
        <div className="panel">
          <div className="section-header-row" style={{ marginBottom: "8px" }}>
            <div>
              <span className="pill-tag">Selected Test</span>
              <h3 style={{ marginBottom: "4px" }}>
                {selectedExam.title || "Untitled Exam"}
              </h3>
              <p className="muted-text" style={{ marginBottom: 0 }}>
                Published: {formatPublishedTime(selectedExam.publishedAt)} • Start:{" "}
                {formatExamStartTime(selectedExam)} • Duration:{" "}
                {selectedExam.durationMinutes || selectedExam.duration || 30} min
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => setActiveExam(selectedExam)}
            >
              Start Exam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentPortalPage;
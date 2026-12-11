import { useEffect, useState } from "react";

import { API_BASE } from "../config/api";

function StudentExamPage({ currentUser }) {
  const [questions, setQuestions] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [examResult, setExamResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (currentUser?.id) {
      setSelectedStudentId(currentUser.id);
    }
  }, [currentUser]);

  useEffect(() => {
    async function loadStudentExamData() {
      try {
        setLoading(true);
        setError("");

        const [questionsRes, studentsRes] = await Promise.all([
          fetch(`${API_BASE}/questions`),
          fetch(`${API_BASE}/students`),
        ]);

        if (!questionsRes.ok || !studentsRes.ok) {
          throw new Error("Failed to load exam questions or student roster");
        }

        const [questionsData, studentsData] = await Promise.all([
          questionsRes.json(),
          studentsRes.json(),
        ]);

        setQuestions(questionsData);
        setStudents(studentsData);
        if (studentsData.length > 0) {
          setSelectedStudentId(studentsData[0].id);
        }
      } catch (err) {
        setError(err.message || "Error loading student exam");
      } finally {
        setLoading(false);
      }
    }

    loadStudentExamData();
  }, [currentUser]);

  function handleSelectOption(questionId, optionKey) {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  }
  function checkExamSchedule() {
  try {
    const raw = localStorage.getItem("edustat_exam_settings");
    if (!raw) {
      return {
        isLive: false,
        message: "Exam has not been published by the teacher yet.",
      };
    }

    const settings = JSON.parse(raw);
    if (!settings.isPublished) {
      return {
        isLive: false,
        message: "Exam is still in draft mode and not live yet.",
      };
    }

    if (settings.publishDate && settings.publishTime) {
      const scheduledDateTime = new Date(
        `${settings.publishDate}T${settings.publishTime}`
      );
      const now = new Date();
      if (now < scheduledDateTime) {
        return {
          isLive: false,
          message: `Test is not live yet. Scheduled for ${settings.publishDate} at ${settings.publishTime}.`,
        };
      }
    }

    return {
      isLive: true,
      message: "Test is Live",
    };
  } catch {
    return {
      isLive: false,
      message: "Unable to verify exam schedule.",
    };
  }
}

  async function handleSubmitExam() {
    if (!selectedStudentId) {
      setError("Please select a student before submitting.");
      return;
    }

    try {
      setError("");
      const response = await fetch(`${API_BASE}/exam-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          selectedAnswers,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit exam");
      }

      const savedResult = await response.json();
      setExamResult(savedResult);
    } catch (err) {
      setError(err.message || "Error submitting exam");
    }
  }

  if (loading) {
    return (
      <div className="panel">
        <p>Loading aptitude exam...</p>
      </div>
    );
  }
  const scheduleStatus = checkExamSchedule();

    if (!scheduleStatus.isLive) {
      return (
        <div className="panel">
          <h2>Exam Status</h2>
          <p className="status-banner">{scheduleStatus.message}</p>
        </div>
    );
    }

  return (
    <div>
      {error && (
        <div className="panel">
          <p className="status-banner">Error: {error}</p>
        </div>
      )}

      <div className="panel">
        <h2>Aptitude Test ({questions.length} Questions)</h2>
        {questions.length === 0 ? (
          <p>No exam questions published yet. Ask the teacher to add questions.</p>
        ) : (
          <div>
            {currentUser ? (
              <p style={{ marginBottom: "14px" }}>
                <strong>Taking Exam As:</strong> {currentUser.name}
                {currentUser.rollNumber
                  ? ` (Roll #${currentUser.rollNumber})`
                  : ""}
              </p>
            ) : (
              <div className="form-group">
                <label htmlFor="exam-student-select">Select Student</label>
                <select
                  id="exam-student-select"
                  value={selectedStudentId}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    setExamResult(null);
                  }}
                >
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.rollNumber} — {student.name} ({student.status})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label htmlFor="exam-student-select">Select Student</label>
              <select
                id="exam-student-select"
                value={selectedStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setExamResult(null);
                }}
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.rollNumber} — {student.name} ({student.status})
                  </option>
                ))}
              </select>
            </div>
            

            {questions.map((q, index) => (
              <div key={q.id} style={{ marginBottom: "18px" }}>
                <p>
                  <strong>
                    Q{index + 1}. {q.questionText}
                  </strong>
                </p>
                {["A", "B", "C", "D"].map((letter) => (
                  <label
                    key={letter}
                    style={{ display: "block", marginBottom: "6px" }}
                  >
                    <input
                      type="radio"
                      name={`question-${q.id}`}
                      checked={selectedAnswers[q.id] === letter}
                      onChange={() => handleSelectOption(q.id, letter)}
                    />{" "}
                    {letter}: {q.options[letter]}
                  </label>
                ))}
              </div>
            ))}

            <button className="btn-primary" onClick={handleSubmitExam}>
              Submit Exam
            </button>

            {examResult && (
              <p className="status-banner" style={{ marginTop: "14px" }}>
                {examResult.studentName}
                {examResult.rollNumber
                  ? ` (Roll #${examResult.rollNumber})`
                  : ""}{" "}
                Score: {examResult.score} / {examResult.totalQuestions}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentExamPage;
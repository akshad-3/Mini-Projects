import { useEffect, useState } from "react";
import AddQuestionForm from "../components/AddQuestionForm";
import CsvQuestionImport from "../components/CsvQuestionImport";

import { API_BASE } from "../config/api";
import JsonQuestionImport from "../components/JsonQuestionImport";
function TeacherExamPage() {
  const [questions, setQuestions] = useState([]);
  const [examResults, setExamResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadTeacherData() {
    try {
      setLoading(true);
      setError("");

      const [questionsRes, resultsRes] = await Promise.all([
        fetch(`${API_BASE}/questions`),
        fetch(`${API_BASE}/exam-results`),
      ]);

      if (!questionsRes.ok || !resultsRes.ok) {
        throw new Error("Failed to load teacher exam data");
      }

      const [questionsData, resultsData] = await Promise.all([
        questionsRes.json(),
        resultsRes.json(),
      ]);

      setQuestions(questionsData);
      setExamResults(resultsData);
    } catch (err) {
      setError(err.message || "Error loading teacher data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeacherData();
  }, []);

  async function handleAddQuestion(newQuestion) {
    try {
      setError("");
      const response = await fetch(`${API_BASE}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newQuestion),
      });

      if (!response.ok) {
        throw new Error("Failed to save question");
      }

      const created = await response.json();
      setQuestions((prev) => [...prev, created]);
    } catch (err) {
      setError(err.message || "Error saving question");
    }
  }

  async function handleBulkImportQuestions(importedQuestions) {
    try {
      setError("");
      const response = await fetch(`${API_BASE}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: importedQuestions }),
      });

      if (!response.ok) {
        throw new Error("Failed to import questions");
      }

      const inserted = await response.json();
      setQuestions((prev) => [...prev, ...inserted]);
    } catch (err) {
      setError(err.message || "Error importing questions");
    }
  }

  async function handleDeleteQuestion(questionId) {
    try {
      setError("");
      const response = await fetch(`${API_BASE}/questions/${questionId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete question");
      }

      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    } catch (err) {
      setError(err.message || "Error deleting question");
    }
  }

  async function handleClearAllQuestions() {
    if (!window.confirm("Delete all saved questions from MongoDB Atlas?")) {
      return;
    }

    try {
      setError("");
      const response = await fetch(`${API_BASE}/questions`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to clear questions");
      }

      setQuestions([]);
    } catch (err) {
      setError(err.message || "Error clearing questions");
    }
  }

  function handleExportResultsCsv() {
    if (examResults.length === 0) return;

    const headers = [
      "Roll Number",
      "Student Name",
      "Score",
      "Total Questions",
      "Percentage",
      "Submitted At",
    ];

    const rows = examResults.map((r) => {
      const pct =
        r.totalQuestions > 0
          ? `${Math.round((r.score / r.totalQuestions) * 100)}%`
          : "0%";
      const dateStr = r.createdAt
        ? new Date(r.createdAt).toLocaleString().replace(/,/g, "")
        : "";

      return [
        `"${(r.rollNumber || "").replace(/"/g, '""')}"`,
        `"${(r.studentName || "Student").replace(/"/g, '""')}"`,
        r.score,
        r.totalQuestions,
        pct,
        `"${dateStr}"`,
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

  if (loading) {
    return (
      <div className="panel">
        <p>Loading teacher exam console...</p>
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
      <JsonQuestionImport onBulkImport={handleBulkImportQuestions} />
      <CsvQuestionImport onBulkImport={handleBulkImportQuestions} />
      <AddQuestionForm onAddQuestion={handleAddQuestion} />

      <div className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <h2>Question Bank ({questions.length})</h2>
          {questions.length > 0 && (
            <button className="btn-secondary" onClick={handleClearAllQuestions}>
              Clear All Questions
            </button>
          )}
        </div>

        {questions.length === 0 ? (
          <p>No questions added yet. Upload a CSV or use the form above.</p>
        ) : (
          questions.map((q, index) => (
            <div
              key={q.id}
              style={{
                marginBottom: "14px",
                paddingBottom: "10px",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "12px",
                }}
              >
                <p>
                  <strong>
                    Q{index + 1}. {q.questionText}
                  </strong>
                </p>
                <button
                  className="btn-secondary"
                  onClick={() => handleDeleteQuestion(q.id)}
                >
                  Delete
                </button>
              </div>
              <p>
                A: {q.options.A} | B: {q.options.B}
              </p>
              <p>
                C: {q.options.C} | D: {q.options.D}
              </p>
              <p>Correct Answer: {q.correctAnswer}</p>
            </div>
          ))
        )}
      </div>

      <div className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <h2>Recent Exam Submissions ({examResults.length})</h2>
          {examResults.length > 0 && (
            <button className="btn-primary" onClick={handleExportResultsCsv}>
              Export Results CSV
            </button>
          )}
        </div>

        {examResults.length === 0 ? (
          <p>No student exam attempts recorded yet.</p>
        ) : (
          examResults.map((result) => (
            <div key={result.id} style={{ marginBottom: "10px" }}>
              <p>
                <strong>
                  {result.studentName}
                  {result.rollNumber ? ` (Roll #${result.rollNumber})` : ""}
                </strong>{" "}
                — Score: {result.score} / {result.totalQuestions}
                {result.createdAt
                  ? ` (${new Date(result.createdAt).toLocaleString()})`
                  : ""}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default TeacherExamPage;
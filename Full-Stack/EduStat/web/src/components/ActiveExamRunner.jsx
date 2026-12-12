import { useEffect, useState } from "react";
import ExamQuestionPalette from "./ExamQuestionPalette";

function ActiveExamRunner({ exam, student, onSubmitExam }) {
  const rawQuestions = Array.isArray(exam?.questions)
    ? exam.questions
    : Array.isArray(exam?.examQuestions)
    ? exam.examQuestions
    : [];

  const questions = rawQuestions.map((q, idx) => {
    const rawOpts = q?.options;
    let normalizedOptions = [];

    if (rawOpts && typeof rawOpts === "object" && !Array.isArray(rawOpts)) {
      normalizedOptions = ["A", "B", "C", "D"]
        .filter((key) => rawOpts[key] !== undefined && rawOpts[key] !== "")
        .map((key) => ({
          key,
          label: `${key}: ${rawOpts[key]}`,
          value: key,
        }));
    } else if (Array.isArray(rawOpts)) {
      normalizedOptions = rawOpts.map((opt, i) => {
        const key = String.fromCharCode(65 + i);
        return {
          key,
          label: String(opt),
          value: key,
        };
      });
    } else {
      const fallbackList = [
        q.optionA,
        q.optionB,
        q.optionC,
        q.optionD,
        q.A,
        q.B,
        q.C,
        q.D,
      ].filter(Boolean);

      normalizedOptions = fallbackList.map((opt, i) => {
        const key = String.fromCharCode(65 + i);
        return {
          key,
          label: `${key}: ${opt}`,
          value: key,
        };
      });
    }

    return {
      ...q,
      id: q.id ?? q._id ?? `q-${idx}`,
      prompt:
        q.questionText || q.prompt || q.question || q.text || `Question ${idx + 1}`,
      imageUrl: q.imageUrl || q.image || "",
      correctAnswer: q.correctAnswer ?? q.answer ?? "",
      options: normalizedOptions,
    };
  });

  const durationMinutes = Number(
    exam?.durationMinutes ?? exam?.duration ?? 30
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [visitedIds, setVisitedIds] = useState(() => {
    const first = questions[0];
    return first ? new Set([first.id]) : new Set();
  });
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const [startedAt] = useState(() => Date.now());

  const currentQuestion = questions[currentIndex];
  const currentQId = currentQuestion ? currentQuestion.id : null;
  const isLastQuestion =
    questions.length > 0 && currentIndex === questions.length - 1;

  useEffect(() => {
    if (currentQId === null) return;
    setVisitedIds((prev) => {
      if (prev.has(currentQId)) return prev;
      const next = new Set(prev);
      next.add(currentQId);
      return next;
    });
  }, [currentQId]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  function handleOptionSelect(optionValue) {
    if (currentQId === null) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQId]: optionValue,
    }));
  }

  function handleClearResponse() {
    if (currentQId === null) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQId];
      return next;
    });
  }

  function handleFinish() {
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAt) / 1000)
    );
    const minutesTaken = Math.max(1, Math.round(elapsedSeconds / 60));

    onSubmitExam({
      examId: exam.id,
      examTitle: exam.title || "Untitled Exam",
      studentName: student?.name || "Student",
      rollNumber: student?.rollNumber ?? student?.roll ?? "",
      department: student?.department || exam?.department || "",
      year: student?.year || exam?.year || "",
      status: "Present",
      totalQuestions: questions.length,
      timeTaken: `${minutesTaken} min`,
      answers,
      submittedAt: new Date().toISOString(),
    });
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  if (!currentQuestion) {
    return (
      <div className="panel">
        <p className="muted-text">No questions found in this exam.</p>
      </div>
    );
  }

  const selectedValue = answers[currentQId] ?? "";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) 250px",
        gap: "16px",
        alignItems: "start",
      }}
    >
      <div className="panel">
        <div className="section-header-row">
          <div>
            <span className="pill-tag">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <h2 style={{ marginBottom: 0 }}>{exam.title || "Exam"}</h2>
          </div>
          <div className="active-cohort-pill">
            Time Left: {mins}:{secs}
          </div>
        </div>

        <p style={{ fontSize: "1.02rem", fontWeight: 600 }}>
          {currentQuestion.prompt}
        </p>

        {currentQuestion.imageUrl && (
          <img
            src={currentQuestion.imageUrl}
            alt="Question diagram"
            className="question-diagram-img"
          />
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            margin: "16px 0 22px",
          }}
        >
          {currentQuestion.options.map((opt) => {
            const checked = selectedValue === opt.value;
            return (
              <label
                key={opt.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: checked ? "1.5px solid #2563eb" : "1px solid #d1d5db",
                  backgroundColor: checked ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontWeight: checked ? 600 : 400,
                }}
              >
                <input
                  type="radio"
                  name={`q-${currentQId}`}
                  checked={checked}
                  onChange={() => handleOptionSelect(opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            paddingTop: "12px",
            borderTop: "1px solid #e5e7eb",
          }}
        >
          <div className="button-group">
            <button
              type="button"
              className="btn-secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={currentIndex >= questions.length - 1}
              onClick={() =>
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
              }
            >
              Next
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleClearResponse}
            >
              Clear Response
            </button>
          </div>

          {isLastQuestion && (
            <button
              type="button"
              className="btn-primary"
              onClick={handleFinish}
            >
              Submit Test
            </button>
          )}
        </div>
      </div>

      <ExamQuestionPalette
        questions={questions}
        currentIndex={currentIndex}
        answers={answers}
        visitedIds={visitedIds}
        onSelectQuestion={setCurrentIndex}
      />
    </div>
  );
}

export default ActiveExamRunner;
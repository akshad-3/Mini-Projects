import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { API_BASE } from "../config/api";

const EMPTY_OPTIONS = { A: "", B: "", C: "", D: "" };

function TeacherExamPage({ department, year, onExamPublished }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  // 1. Default to manual question creation
  const [questionMode, setQuestionMode] = useState("manual"); // "manual" | "import"
  // Manual question state + optional diagram image
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [correctAnswer, setCorrectAnswer] = useState("A");
  const [questionImage, setQuestionImage] = useState("");

  // Single unified import state (Excel / CSV / JSON)
  const fileInputRef = useRef(null);
  const [importedList, setImportedList] = useState([]);
  const [selectedFileName, setSelectedFileName] = useState("");

  // Exam settings + Finish & Publish state (declare examSettings BEFORE isPublished)
  const [examTitle, setExamTitle] = useState("Midterm Assessment");
  const [examSettings, setExamSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("edustat_exam_settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          durationMinutes: 30,
          marksPerQuestion: 1,
          negativeMarking: 0,
          maxAttempts: 1,
          publishDate: "",
          publishTime: "",
          ...parsed,
          isPublished: false,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      durationMinutes: 30,
      marksPerQuestion: 1,
      negativeMarking: 0,
      maxAttempts: 1,
      publishDate: "",
      publishTime: "",
      isPublished: false,
    };
  });

  const [isPublished, setIsPublished] = useState(false);

  async function loadQuestions() {
    try {
      setLoading(true);
      setError("");

      const questionsRes = await fetch(`${API_BASE}/questions`);
      if (!questionsRes.ok) {
        throw new Error("Failed to load questions");
      }

      const questionsData = await questionsRes.json();
      setQuestions(Array.isArray(questionsData) ? questionsData : []);
    } catch (err) {
      setError(err.message || "Error loading questions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    if (!statusMsg) return;
    const timer = setTimeout(() => {
      setStatusMsg("");
    }, 2500);
    return () => clearTimeout(timer);
  }, [statusMsg]);

  function handleOptionChange(key, value) {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  function handleQuestionImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setQuestionImage(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function handleManualSubmit(e) {
    e.preventDefault();
    if (!questionText.trim()) return;

    const payload = {
      questionText: questionText.trim(),
      options: {
        A: options.A.trim(),
        B: options.B.trim(),
        C: options.C.trim(),
        D: options.D.trim(),
      },
      correctAnswer,
      imageUrl: questionImage || "",
    };

    try {
      setError("");
      setStatusMsg("");
      const response = await fetch(`${API_BASE}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(
          `Failed to save question (${response.status}): ${
            errText || "Server rejected payload"
          }`
        );
      }

      const created = await response.json();
      const savedQuestion = created.question || created;
      setQuestions((prev) => [...prev, savedQuestion]);
      setQuestionText("");
      setOptions(EMPTY_OPTIONS);
      setCorrectAnswer("A");
      setQuestionImage("");
      setIsPublished(false);
      setStatusMsg("Question added to Question Bank.");
    } catch (err) {
      setError(err.message || "Error saving question");
    }
  }

  function normalizeImportedQuestions(rawRows) {
    return rawRows
      .map((row) => {
        const lowerRow = Object.fromEntries(
          Object.entries(row || {}).map(([k, v]) => [
            String(k).trim().toLowerCase(),
            v,
          ])
        );

        const text = String(
          lowerRow.questiontext ||
            lowerRow.question ||
            lowerRow.prompt ||
            row?.questionText ||
            ""
        ).trim();

        const optA = String(
          lowerRow.optiona ||
            lowerRow.a ||
            row?.options?.A ||
            row?.options?.a ||
            ""
        ).trim();

        const optB = String(
          lowerRow.optionb ||
            lowerRow.b ||
            row?.options?.B ||
            row?.options?.b ||
            ""
        ).trim();

        const optC = String(
          lowerRow.optionc ||
            lowerRow.c ||
            row?.options?.C ||
            row?.options?.c ||
            ""
        ).trim();

        const optD = String(
          lowerRow.optiond ||
            lowerRow.d ||
            row?.options?.D ||
            row?.options?.d ||
            ""
        ).trim();

        const answerRaw = String(
          lowerRow.correctanswer ||
            lowerRow.answer ||
            lowerRow.correct ||
            row?.correctAnswer ||
            "A"
        )
          .trim()
          .toUpperCase();

        const answer = ["A", "B", "C", "D"].includes(answerRaw)
          ? answerRaw
          : "A";

        return {
          questionText: text,
          options: { A: optA, B: optB, C: optC, D: optD },
          correctAnswer: answer,
          imageUrl: String(
            lowerRow.imageurl || lowerRow.image || row?.imageUrl || ""
          ).trim(),
        };
      })
      .filter(
        (q) =>
          q.questionText &&
          q.options.A &&
          q.options.B &&
          q.options.C &&
          q.options.D
      );
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setStatusMsg("");
    setSelectedFileName(file.name);

    try {
      const lowerName = file.name.toLowerCase();
      let list = [];

      if (lowerName.endsWith(".json")) {
        const text = await file.text();
        const parsed = JSON.parse(text);
        list = Array.isArray(parsed) ? parsed : parsed.questions || [];
      } else {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        list = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
      }

      const validQuestions = normalizeImportedQuestions(list);
      setImportedList(validQuestions);

      if (validQuestions.length === 0) {
        setError(
          "No valid questions found. Make sure your file has questionText (or question), optionA/A, optionB/B, optionC/C, optionD/D, and correctAnswer."
        );
      }
    } catch (err) {
      setError(
        err?.message ||
          "Could not read file. Use a valid .xlsx, .xls, .csv, or .json file."
      );
      setImportedList([]);
    } finally {
      e.target.value = "";
    }
  }

  async function handleSaveImportedQuestions() {
    if (importedList.length === 0) return;

    try {
      setError("");
      setStatusMsg("");
      const response = await fetch(`${API_BASE}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: importedList }),
      });

      if (!response.ok) {
        throw new Error("Failed to import questions");
      }

      const inserted = await response.json();
      const listToAdd = Array.isArray(inserted) ? inserted : importedList;
      setQuestions((prev) => [...prev, ...listToAdd]);
      setStatusMsg(`Imported ${listToAdd.length} question(s).`);
      setImportedList([]);
      setSelectedFileName("");
      setIsPublished(false);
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
      setIsPublished(false);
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
      setIsPublished(false);
    } catch (err) {
      setError(err.message || "Error clearing questions");
    }
  }

  function formatStartDateTime(dateStr, timeStr) {
    if (!dateStr && !timeStr) return "Published Immediately";
    const combined = new Date(`${dateStr || ""}T${timeStr || "00:00"}`);
    if (!Number.isNaN(combined.getTime()) && dateStr && timeStr) {
      return combined.toLocaleString([], {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return `${dateStr || ""} ${timeStr || ""}`.trim();
  }

  function handleFinishAndPublish() {
    if (isPublished) return;
    const nowIso = new Date().toISOString();

    const publishedSettings = {
      ...examSettings,
      examTitle: examTitle.trim() || "Untitled Exam",
      isPublished: true,
    };

    setExamSettings(publishedSettings);
    setIsPublished(true);

    const newHistoryEntry = {
      id: `exam-${Date.now()}`,
      title: publishedSettings.examTitle || "Untitled Exam",
      department,
      year,
      publishDate: publishedSettings.publishDate || "",
      publishTime: publishedSettings.publishTime || "",
      publishedAt: nowIso,
      durationMinutes: Number(publishedSettings.durationMinutes || 30),
      scorePerQuestion: Number(publishedSettings.marksPerQuestion || 1),
      negativeMarking: Number(publishedSettings.negativeMarking || 0),
      questions: Array.isArray(questions) ? questions : [],
    };

    try {
      const existingRaw = localStorage.getItem("edustat_exam_history");
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(
        "edustat_exam_history",
        JSON.stringify([newHistoryEntry, ...existing])
      );
      localStorage.setItem(
        "edustat_exam_settings",
        JSON.stringify(publishedSettings)
      );
    } catch {
      // ignore storage errors
    }

    if (typeof onExamPublished === "function") {
      onExamPublished(newHistoryEntry);
    }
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

      {/* Mode Switcher + Manual Builder or Single Clickable Import Box */}
      <div className="panel">
        <div className="section-header-row">
          <h2>Add Questions</h2>
          <div className="button-group">
            <button
              type="button"
              className={
                questionMode === "manual" ? "btn-primary" : "btn-secondary"
              }
              onClick={() => setQuestionMode("manual")}
            >
              Manual Question Builder
            </button>
            <button
              type="button"
              className={
                questionMode === "import" ? "btn-primary" : "btn-secondary"
              }
              onClick={() => setQuestionMode("import")}
            >
              Bulk Import (Excel / CSV / JSON)
            </button>
          </div>
        </div>

        {questionMode === "manual" ? (
          <form onSubmit={handleManualSubmit}>
            <div className="form-group">
              <label htmlFor="manual-q-text">Question Prompt</label>
              <input
                id="manual-q-text"
                type="text"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="manual-q-img">
                Diagram / Image (Optional)
              </label>
              <input
                id="manual-q-img"
                type="file"
                accept="image/*"
                onChange={handleQuestionImageChange}
              />
            </div>

            {questionImage && (
              <div className="image-preview-box">
                <img
                  src={questionImage}
                  alt="Uploaded question diagram"
                  className="question-diagram-img"
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setQuestionImage("")}
                >
                  Remove Image
                </button>
              </div>
            )}

            <div className="grid-form">
              <div className="form-group">
                <label htmlFor="opt-a">Option A</label>
                <input
                  id="opt-a"
                  type="text"
                  value={options.A}
                  onChange={(e) => handleOptionChange("A", e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="opt-b">Option B</label>
                <input
                  id="opt-b"
                  type="text"
                  value={options.B}
                  onChange={(e) => handleOptionChange("B", e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="opt-c">Option C</label>
                <input
                  id="opt-c"
                  type="text"
                  value={options.C}
                  onChange={(e) => handleOptionChange("C", e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="opt-d">Option D</label>
                <input
                  id="opt-d"
                  type="text"
                  value={options.D}
                  onChange={(e) => handleOptionChange("D", e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="correct-ans">Correct Answer</label>
              <select
                id="correct-ans"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
              >
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <button type="submit" className="btn-primary">
                Add Question
              </button>
              {statusMsg && (
                <span className="success-banner">{statusMsg}</span>
              )}
            </div>
          </form>
        ) : (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              onChange={handleFileUpload}
              style={{ display: "none" }}
            />

            <div
              role="button"
              tabIndex={0}
              className="dropzone-box"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
            >
              <strong>
                Click anywhere in this box to select an Excel, CSV, or JSON file
              </strong>
              <p className="muted-text">
                {selectedFileName
                  ? `${selectedFileName} — ${importedList.length} valid question(s) ready`
                  : "Columns/fields: questionText, optionA, optionB, optionC, optionD, correctAnswer"}
              </p>
            </div>

            {importedList.length > 0 && (
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveImportedQuestions}
              >
                Import {importedList.length} Question(s)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Question Bank */}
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
          <p>No questions added yet.</p>
        ) : (
          questions.map((q, index) => (
            <div
              key={q.id || q._id || index}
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
                  onClick={() => handleDeleteQuestion(q.id || q._id)}
                >
                  Delete
                </button>
              </div>

              {q.imageUrl && (
                <img
                  src={q.imageUrl}
                  alt={`Question ${index + 1} diagram`}
                  className="question-diagram-img"
                />
              )}

              <p>
                A: {q.options?.A} | B: {q.options?.B}
              </p>
              <p>
                C: {q.options?.C} | D: {q.options?.D}
              </p>
              <p>Correct Answer: {q.correctAnswer}</p>
            </div>
          ))
        )}
      </div>

      {/* Exam Settings */}
      <div className="panel">
        <h2>Exam Settings</h2>
        <div className="grid-form">
          <div className="form-group">
            <label htmlFor="exam-title">Exam Title</label>
            <input
              id="exam-title"
              type="text"
              value={examTitle}
              onChange={(e) => {
                setExamTitle(e.target.value);
                setIsPublished(false);
              }}
              placeholder="e.g., Unit 1 Quiz"
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-time">Exam Duration (Minutes)</label>
            <input
              id="exam-time"
              type="number"
              min="1"
              value={examSettings.durationMinutes}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  durationMinutes: Number(e.target.value),
                });
                setIsPublished(false);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-score">Score Per Question</label>
            <input
              id="exam-score"
              type="number"
              min="0.5"
              step="0.5"
              value={examSettings.marksPerQuestion}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  marksPerQuestion: Number(e.target.value),
                });
                setIsPublished(false);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-neg">Negative Marking</label>
            <input
              id="exam-neg"
              type="number"
              min="0"
              step="0.25"
              value={examSettings.negativeMarking}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  negativeMarking: Number(e.target.value),
                });
                setIsPublished(false);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-attempts">Allowed Attempts</label>
            <input
              id="exam-attempts"
              type="number"
              min="1"
              value={examSettings.maxAttempts}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  maxAttempts: Number(e.target.value),
                });
                setIsPublished(false);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-pub-date">Publish Date</label>
            <input
              id="exam-pub-date"
              type="date"
              value={examSettings.publishDate}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  publishDate: e.target.value,
                });
                setIsPublished(false);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exam-pub-time">Publish Time</label>
            <input
              id="exam-pub-time"
              type="time"
              value={examSettings.publishTime}
              onChange={(e) => {
                setExamSettings({
                  ...examSettings,
                  publishTime: e.target.value,
                });
                setIsPublished(false);
              }}
            />
          </div>
        </div>
      </div>

      {/* Finish & Publish Action */}
      <div className="panel finish-exam-bar">
        <div>
          <h3>Finish &amp; Publish</h3>
          <p className="muted-text">
            {examSettings.isPublished
              ? `Published — Start: ${formatStartDateTime(
                  examSettings.publishDate,
                  examSettings.publishTime
                )}`
              : "Not published yet — click Finish to publish exam settings."}
          </p>
        </div>
        <button
          type="button"
          className={isPublished ? "btn-secondary" : "btn-primary"}
          onClick={handleFinishAndPublish}
          disabled={isPublished}
        >
          {isPublished ? "Published" : "Finish & Publish Exam"}
        </button>
      </div>
    </div>
  );
}

export default TeacherExamPage;
import { useState } from "react";

const SAMPLE_JSON = `[
  {
    "questionText": "Which data structure uses FIFO ordering?",
    "options": {
      "A": "Stack",
      "B": "Queue",
      "C": "Binary Tree",
      "D": "Hash Table"
    },
    "correctAnswer": "B"
  }
]`;

function normalizeQuestions(rawList) {
  if (!Array.isArray(rawList)) {
    throw new Error("JSON root must be an array of question objects.");
  }

  return rawList
    .map((item) => {
      if (!item || typeof item !== "object") return null;

      const questionText = String(
        item.questionText || item.question || ""
      ).trim();

      const opts = item.options || item;
      const options = {
        A: String(opts.A || item.optionA || "").trim(),
        B: String(opts.B || item.optionB || "").trim(),
        C: String(opts.C || item.optionC || "").trim(),
        D: String(opts.D || item.optionD || "").trim(),
      };

      const correctAnswer = String(
        item.correctAnswer || item.answer || ""
      )
        .trim()
        .toUpperCase();

      if (
        !questionText ||
        !options.A ||
        !options.B ||
        !options.C ||
        !options.D ||
        !["A", "B", "C", "D"].includes(correctAnswer)
      ) {
        return null;
      }

      return { questionText, options, correctAnswer };
    })
    .filter(Boolean);
}

function JsonQuestionImport({ onBulkImport }) {
  const [jsonText, setJsonText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [importing, setImporting] = useState(false);

  async function handleImportJson(e) {
    e.preventDefault();
    try {
      setImporting(true);
      setStatusMsg("");

      const parsed = JSON.parse(jsonText);
      const validQuestions = normalizeQuestions(parsed);

      if (validQuestions.length === 0) {
        throw new Error(
          "No valid questions found. Each item needs questionText, options A-D, and correctAnswer (A-D)."
        );
      }

      await onBulkImport(validQuestions);
      setJsonText("");
      setStatusMsg(`Imported ${validQuestions.length} question(s) from JSON.`);
    } catch (err) {
      setStatusMsg(err.message || "Invalid JSON format.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="panel">
      <h3>Import Questions via JSON</h3>
      <p style={{ marginBottom: "10px" }}>
        Paste a JSON array of multiple-choice questions to add them all at once.
      </p>

      <form onSubmit={handleImportJson}>
        <div className="form-group">
          <label htmlFor="json-questions-input">JSON Question Array</label>
          <textarea
            id="json-questions-input"
            rows="6"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder={SAMPLE_JSON}
          />
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="submit" className="btn-primary" disabled={importing}>
            {importing ? "Importing..." : "Import JSON Questions"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setJsonText(SAMPLE_JSON)}
          >
            Load Sample JSON
          </button>
        </div>
      </form>

      {statusMsg && (
        <p style={{ marginTop: "10px", fontWeight: 500 }}>{statusMsg}</p>
      )}
    </div>
  );
}

export default JsonQuestionImport;
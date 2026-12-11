import { useState } from "react";

function CsvQuestionImport({ onBulkImport }) {
  const [importMessage, setImportMessage] = useState("");

  function handleDownloadSample() {
    const sampleCsv = [
      "Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer",
      "What is 15% of 200?,20,25,30,35,C",
      "If 5x = 35 then x = ?,5,6,7,8,C",
      "A train covers 120 km in 2 hours. What is its speed?,40 km/h,50 km/h,60 km/h,70 km/h,C",
    ].join("\n");

    const blob = new Blob([sampleCsv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "edustat_sample_mcqs.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      if (lines.length < 2) {
        setImportMessage("CSV file must include a header row and at least one question.");
        return;
      }

      const parsedQuestions = [];

      // Start at index 1 to skip the header row
      for (let i = 1; i < lines.length; i += 1) {
        const parts = lines[i].split(",").map((item) => item.trim());
        if (parts.length < 6) continue;

        const [questionText, optA, optB, optC, optD, rawAnswer] = parts;
        const correctAnswer = rawAnswer.toUpperCase();

        if (
          !questionText ||
          !optA ||
          !optB ||
          !optC ||
          !optD ||
          !["A", "B", "C", "D"].includes(correctAnswer)
        ) {
          continue;
        }

        parsedQuestions.push({
          id: Date.now() + i,
          questionText,
          options: {
            A: optA,
            B: optB,
            C: optC,
            D: optD,
          },
          correctAnswer,
        });
      }

      if (parsedQuestions.length === 0) {
        setImportMessage(
          "No valid rows found. Format: Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer"
        );
        return;
      }

      onBulkImport(parsedQuestions);
      setImportMessage(`Imported ${parsedQuestions.length} question(s) from ${file.name}.`);
      e.target.value = "";
    };

    reader.readAsText(file);
  }

  return (
    <div className="panel">
      <h2>Bulk Import MCQs (Excel / CSV)</h2>
      <p>
        Upload a <code>.csv</code> file (exported from Excel or Google Sheets) with columns:{" "}
        <code>Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer</code>
      </p>

      <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <input type="file" accept=".csv,text/csv,text/plain" onChange={handleFileUpload} />
        <button type="button" className="btn-secondary" onClick={handleDownloadSample}>
          Download Sample CSV
        </button>
      </div>

      {importMessage && (
        <p className="status-banner" style={{ marginTop: "12px" }}>
          {importMessage}
        </p>
      )}
    </div>
  );
}

export default CsvQuestionImport;
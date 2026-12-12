function ExamQuestionPalette({
  questions,
  currentIndex,
  answers,
  visitedIds,
  onSelectQuestion,
}) {
  const getStatus = (q, index) => {
    const qId = q.id ?? q._id ?? index;
    const ans = answers[qId];
    const hasAnswer = ans !== undefined && ans !== null && ans !== "";
    if (hasAnswer) return "answered";
    if (visitedIds.has(qId)) return "not_answered";
    return "not_visited";
  };

  const counts = questions.reduce(
    (acc, q, index) => {
      const status = getStatus(q, index);
      acc[status] += 1;
      return acc;
    },
    { answered: 0, not_answered: 0, not_visited: 0 }
  );

  return (
    <aside className="panel" style={{ minWidth: "240px" }}>
      <h3 style={{ marginBottom: "10px", fontSize: "1rem" }}>Question Palette</h3>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          fontSize: "0.85rem",
          marginBottom: "14px",
        }}
      >
        <div>
          <strong>{counts.answered}</strong> Answered
        </div>
        <div>
          <strong>{counts.not_answered}</strong> Not Answered
        </div>
        <div>
          <strong>{counts.not_visited}</strong> Not Visited
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: "8px",
        }}
      >
        {questions.map((q, index) => {
          const qId = q.id ?? q._id ?? index;
          const status = getStatus(q, index);
          const isCurrent = index === currentIndex;

          let bg = "#f3f4f6";
          let color = "#111827";
          let border = "#d1d5db";

          if (status === "answered") {
            bg = "#dcfce7";
            color = "#166534";
            border = "#86efac";
          } else if (status === "not_answered") {
            bg = "#fee2e2";
            color = "#991b1b";
            border = "#fca5a5";
          }

          return (
            <button
              key={qId}
              type="button"
              onClick={() => onSelectQuestion(index)}
              style={{
                padding: "8px 0",
                borderRadius: "6px",
                border: isCurrent ? "2px solid #2563eb" : `1px solid ${border}`,
                backgroundColor: bg,
                color,
                fontWeight: 700,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export default ExamQuestionPalette;
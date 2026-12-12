export function formatPublishedTime(value) {
  if (!value) return "Not recorded";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString([], {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatExamStartTime(exam) {
  const dateStr = exam?.publishDate || "";
  const timeStr = exam?.publishTime || "";
  if (!dateStr && !timeStr) {
    return "Flexible";
  }
  const combined = new Date(`${dateStr || "2026-01-01"}T${timeStr || "00:00"}`);
  if (!Number.isNaN(combined.getTime()) && dateStr && timeStr) {
    return combined.toLocaleString([], {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return `${dateStr} ${timeStr}`.trim();
}
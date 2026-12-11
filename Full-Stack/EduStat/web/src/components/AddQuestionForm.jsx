import { useState } from "react";

function AddQuestionForm({ onAddQuestion }) {
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("A");

  function handleSubmit(e) {
    e.preventDefault();

    if (
      !questionText.trim() ||
      !optionA.trim() ||
      !optionB.trim() ||
      !optionC.trim() ||
      !optionD.trim()
    ) {
      return;
    }

    const newQuestion = {
      id: Date.now(),
      questionText: questionText.trim(),
      options: {
        A: optionA.trim(),
        B: optionB.trim(),
        C: optionC.trim(),
        D: optionD.trim(),
      },
      correctAnswer,
    };

    onAddQuestion(newQuestion);

    setQuestionText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setCorrectAnswer("A");
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Add Aptitude MCQ Question</h2>

      <div className="form-group">
        <label htmlFor="question-text">Question</label>
        <input
          id="question-text"
          type="text"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder="e.g. If a train travels 60 km in 1.5 hours, what is its speed?"
        />
      </div>

      <div className="form-group">
        <label htmlFor="opt-a">Option A</label>
        <input
          id="opt-a"
          type="text"
          value={optionA}
          onChange={(e) => setOptionA(e.target.value)}
          placeholder="e.g. 30 km/h"
        />
      </div>

      <div className="form-group">
        <label htmlFor="opt-b">Option B</label>
        <input
          id="opt-b"
          type="text"
          value={optionB}
          onChange={(e) => setOptionB(e.target.value)}
          placeholder="e.g. 40 km/h"
        />
      </div>

      <div className="form-group">
        <label htmlFor="opt-c">Option C</label>
        <input
          id="opt-c"
          type="text"
          value={optionC}
          onChange={(e) => setOptionC(e.target.value)}
          placeholder="e.g. 45 km/h"
        />
      </div>

      <div className="form-group">
        <label htmlFor="opt-d">Option D</label>
        <input
          id="opt-d"
          type="text"
          value={optionD}
          onChange={(e) => setOptionD(e.target.value)}
          placeholder="e.g. 50 km/h"
        />
      </div>

      <div className="form-group">
        <label htmlFor="correct-opt">Correct Answer</label>
        <select
          id="correct-opt"
          value={correctAnswer}
          onChange={(e) => setCorrectAnswer(e.target.value)}
        >
          <option value="A">Option A</option>
          <option value="B">Option B</option>
          <option value="C">Option C</option>
          <option value="D">Option D</option>
        </select>
      </div>

      <button className="btn-primary" type="submit">
        Add Question to Test
      </button>
    </form>
  );
}

export default AddQuestionForm;
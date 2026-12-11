const express = require("express");
const Question = require("../models/Question");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: 1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch questions." });
  }
});

router.post("/", async (req, res) => {
  try {
    if (Array.isArray(req.body.questions)) {
      const validItems = req.body.questions.filter(
        (item) =>
          item &&
          item.questionText &&
          item.options &&
          item.options.A &&
          item.options.B &&
          item.options.C &&
          item.options.D &&
          ["A", "B", "C", "D"].includes(item.correctAnswer)
      );

      if (validItems.length === 0) {
        return res
          .status(400)
          .json({ error: "No valid questions provided for bulk import." });
      }

      const inserted = await Question.insertMany(validItems);
      return res.status(201).json(inserted);
    }

    const { questionText, options, correctAnswer } = req.body;
    if (
      !questionText ||
      !questionText.trim() ||
      !options ||
      !options.A ||
      !options.B ||
      !options.C ||
      !options.D ||
      !["A", "B", "C", "D"].includes(correctAnswer)
    ) {
      return res.status(400).json({ error: "Invalid question fields." });
    }

    const created = await Question.create({
      questionText: questionText.trim(),
      options: {
        A: options.A.trim(),
        B: options.B.trim(),
        C: options.C.trim(),
        D: options.D.trim(),
      },
      correctAnswer,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: "Failed to save question(s)." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Question not found." });
    }
    res.json({ message: "Question deleted.", id: req.params.id });
  } catch (err) {
    res.status(400).json({ error: "Invalid question ID or delete failed." });
  }
});

router.delete("/", async (req, res) => {
  try {
    await Question.deleteMany({});
    res.json({ message: "All questions cleared." });
  } catch (err) {
    res.status(500).json({ error: "Failed to clear questions." });
  }
});

module.exports = router;
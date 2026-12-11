const express = require("express");
const mongoose = require("mongoose");
const ExamResult = require("../models/ExamResult");
const Question = require("../models/Question");
const Student = require("../models/Student");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const results = await ExamResult.find().sort({ createdAt: -1 }).limit(20);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch exam results." });
  }
});

router.post("/", async (req, res) => {
  try {
    const { studentId, studentName, selectedAnswers } = req.body;
    const allQuestions = await Question.find();

    let score = 0;
    const answersMap =
      selectedAnswers && typeof selectedAnswers === "object"
        ? selectedAnswers
        : {};

    for (const q of allQuestions) {
      const qKey = q._id.toString();
      if (answersMap[qKey] === q.correctAnswer) {
        score += 1;
      }
    }

    let resolvedName =
      studentName && studentName.trim() ? studentName.trim() : "Student";
    let resolvedRoll = "";
    let resolvedStudentId = null;

    if (studentId && mongoose.Types.ObjectId.isValid(studentId)) {
      const studentDoc = await Student.findById(studentId);
      if (studentDoc) {
        resolvedStudentId = studentDoc._id;
        resolvedName = studentDoc.name;
        resolvedRoll = studentDoc.rollNumber;
      }
    }

    const savedResult = await ExamResult.create({
      studentId: resolvedStudentId,
      studentName: resolvedName,
      rollNumber: resolvedRoll,
      score,
      totalQuestions: allQuestions.length,
      selectedAnswers: answersMap,
    });

    res.status(201).json(savedResult);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit exam result." });
  }
});

module.exports = router;
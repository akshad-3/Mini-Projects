const express = require("express");
const Student = require("../models/Student");

const router = express.Router();

router.patch("/:id", async (req, res) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.firstName !== undefined)
      updates.firstName = String(req.body.firstName).trim();
    if (req.body.middleName !== undefined)
      updates.middleName = String(req.body.middleName).trim();
    if (req.body.surname !== undefined)
      updates.surname = String(req.body.surname).trim();
    if (req.body.rollNumber !== undefined)
      updates.rollNumber = String(req.body.rollNumber).trim();
    if (req.body.department !== undefined)
      updates.department = String(req.body.department).trim().toUpperCase();
    if (req.body.year !== undefined) updates.year = Number(req.body.year);
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.password && String(req.body.password).trim()) {
      updates.password = String(req.body.password).trim();
    }

    const updated = await Student.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
    });

    if (!updated) {
      return res.status(404).json({ error: "Student not found." });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to update student." });
  }
});

router.get("/", async (req, res) => {
  try {
    const students = await Student.find().sort({ rollNumber: 1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      name,
      firstName,
      middleName,
      surname,
      rollNumber,
      department,
      year,
      loginId,
      password,
    } = req.body;

    if (!name || !name.trim() || !rollNumber || !rollNumber.trim()) {
      return res
        .status(400)
        .json({ error: "Name and roll number are required." });
    }

    const cleanRoll = rollNumber.trim();
    const cleanDept = String(department || "CS").trim().toUpperCase();
    const cleanYear = Number(year) || 1;

    const resolvedLoginId =
      loginId && String(loginId).trim()
        ? String(loginId).trim()
        : `stu${cleanRoll}`;
    const resolvedPassword =
      password && String(password).trim()
        ? String(password).trim()
        : `Pass@${cleanRoll}`;

    const existing = await Student.findOne({ loginId: resolvedLoginId });
    if (existing) {
      return res
        .status(409)
        .json({ error: "That Student Login ID already exists." });
    }

    const createdStudent = await Student.create({
      name: name.trim(),
      firstName: firstName ? String(firstName).trim() : "",
      middleName: middleName ? String(middleName).trim() : "",
      surname: surname ? String(surname).trim() : "",
      rollNumber: cleanRoll,
      department: cleanDept,
      year: cleanYear,
      status: "Absent",
      loginId: resolvedLoginId,
      password: resolvedPassword,
    });

    res.status(201).json({
      student: createdStudent,
      credentials: {
        loginId: resolvedLoginId,
        password: resolvedPassword,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create student." });
  }
});

router.patch("/:id/toggle", async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: "Student not found." });
    }

    student.status = student.status === "Present" ? "Absent" : "Present";
    await student.save();
    res.json(student);
  } catch (err) {
    res.status(400).json({ error: "Invalid student ID or update failed." });
  }
});

router.post("/reset", async (req, res) => {
  try {
    await Student.updateMany({}, { $set: { status: "Absent" } });
    const updatedStudents = await Student.find().sort({ rollNumber: 1 });
    res.json(updatedStudents);
  } catch (err) {
    res.status(500).json({ error: "Failed to reset attendance." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Student not found." });
    }
    res.json({ message: "Student removed.", id: req.params.id });
  } catch (err) {
    res.status(400).json({ error: "Invalid student ID or delete failed." });
  }
});

module.exports = router;
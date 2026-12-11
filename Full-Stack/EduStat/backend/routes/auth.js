const express = require("express");
const Student = require("../models/Student");

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { role, loginId, password } = req.body;

    if (!loginId || !password) {
      return res
        .status(400)
        .json({ error: "Login ID and password are required." });
    }

    const cleanId = String(loginId).trim();
    const cleanPass = String(password);

    if (role === "teacher") {
      const adminTeacherId = (
        process.env.TEACHER_LOGIN_ID || "teacher@edustat.edu"
      ).trim();
      const adminTeacherPass =
        process.env.TEACHER_PASSWORD || "AdminSetPassword123";

      if (cleanId === adminTeacherId && cleanPass === adminTeacherPass) {
        return res.json({
          role: "teacher",
          user: {
            id: "teacher-admin",
            name: "Lead Instructor",
            loginId: adminTeacherId,
          },
        });
      }

      return res.status(401).json({ error: "Invalid teacher credentials." });
    }

    if (role === "student") {
      const student = await Student.findOne({ loginId: cleanId });
      if (!student || student.password !== cleanPass) {
        return res.status(401).json({ error: "Invalid student credentials." });
      }

      return res.json({
        role: "student",
        user: {
          id: student._id.toString(),
          name: student.name,
          rollNumber: student.rollNumber,
          department: student.department,
          loginId: student.loginId,
        },
      });
    }

    return res.status(400).json({ error: "Role must be teacher or student." });
  } catch (err) {
    res.status(500).json({ error: "Login request failed." });
  }
});

module.exports = router;
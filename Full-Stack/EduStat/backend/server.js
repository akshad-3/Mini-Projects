require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Student = require("./models/Student");
const studentRoutes = require("./routes/students");
const questionRoutes = require("./routes/questions");
const examResultRoutes = require("./routes/examResults");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
const authRoutes = require("./routes/auth");
// ...
app.use("/api/auth", authRoutes);

const defaultStudents = [
  {
    name: "Rahul Patil",
    rollNumber: "101",
    department: "Computer Engineering",
    status: "Absent",
  },
  {
    name: "Priya Sharma",
    rollNumber: "102",
    department: "Information Technology",
    status: "Absent",
  },
  {
    name: "Amit Deshmukh",
    rollNumber: "103",
    department: "Computer Engineering",
    status: "Absent",
  },
  {
    name: "Sneha Kulkarni",
    rollNumber: "104",
    department: "Electronics Engineering",
    status: "Absent",
  },
];

async function seedStudentsIfEmpty() {
  const count = await Student.countDocuments();
  if (count === 0) {
    await Student.insertMany(defaultStudents);
    console.log("Seeded initial 4 EduStat students into MongoDB Atlas.");
  }
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "EduStat API" });
});

app.post("/api/auth/teacher", (req, res) => {
  const { pin } = req.body;
  const expectedPin = process.env.TEACHER_PIN || "2468";

  if (!pin || String(pin).trim() !== String(expectedPin).trim()) {
    return res.status(401).json({ error: "Invalid Teacher PIN." });
  }

  res.json({ authenticated: true, role: "teacher" });
});

app.use("/api/students", studentRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/exam-results", examResultRoutes);

if (!MONGO_URI) {
  console.error("Missing MONGO_URI in backend/.env");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("Connected to MongoDB Atlas for EduStat.");
    await seedStudentsIfEmpty();
    app.listen(PORT, () => {
      console.log(`EduStat server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB Atlas connection error:", err.message);
    process.exit(1);
  });
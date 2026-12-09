import { useState } from "react";
import StudentCard from "./components/StudentCard";

const initialStudents = [
  {
    id: 1,
    name: "Rahul Patil",
    rollNumber: "101",
    department: "Computer Engineering",
  },
  {
    id: 2,
    name: "Priya Sharma",
    rollNumber: "102",
    department: "Information Technology",
  },
  {
    id: 3,
    name: "Amit Deshmukh",
    rollNumber: "103",
    department: "Computer Engineering",
  },
  {
    id: 4,
    name: "Sneha Kulkarni",
    rollNumber: "104",
    department: "Electronics Engineering",
  },
];

function App() {
  const [studentList, setStudentList] = useState(initialStudents);
  const [presentCount, setPresentCount] = useState(0);
  const [lastMarkedStudent, setLastMarkedStudent] = useState("None yet");

  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [department, setDepartment] = useState("Computer Engineering");

  function handleMarkPresent(student) {
    setPresentCount((prev) => prev + 1);
    setLastMarkedStudent(`${student.name} (${student.rollNumber})`);
  }

  function handleAddStudent(e) {
    e.preventDefault();

    if (!name.trim() || !rollNumber.trim()) {
      return;
    }

    const newStudent = {
      id: Date.now(),
      name: name.trim(),
      rollNumber: rollNumber.trim(),
      department,
    };

    setStudentList((prev) => [...prev, newStudent]);
    setName("");
    setRollNumber("");
    setDepartment("Computer Engineering");
  }

  return (
    <div>
      <h1>EduStat - Student Directory</h1>

      <div>
        <h2>
          Today's Attendance: {presentCount} / {studentList.length}
        </h2>
        <p>Last Marked: {lastMarkedStudent}</p>
        <button onClick={() => setPresentCount(0)}>Reset Count</button>
      </div>

      <form onSubmit={handleAddStudent}>
        <h2>Add New Student</h2>
        <div>
          <label htmlFor="student-name">Name: </label>
          <input
            id="student-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter student name"
          />
        </div>

        <div>
          <label htmlFor="student-roll">Roll Number: </label>
          <input
            id="student-roll"
            type="text"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. 105"
          />
        </div>

        <div>
          <label htmlFor="student-dept">Department: </label>
          <select
            id="student-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Electronics Engineering">Electronics Engineering</option>
          </select>
        </div>

        <button type="submit">Add Student</button>
      </form>

      {studentList.map((student) => (
        <StudentCard
          key={student.id}
          name={student.name}
          rollNumber={student.rollNumber}
          department={student.department}
          onMarkPresent={() => handleMarkPresent(student)}
        />
      ))}
    </div>
  );
}

export default App;
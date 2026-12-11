import "./StudentCard.css";

function StudentCard({ name, rollNumber, department, onMarkPresent }) {
  return (
    <div className="student-card">
      <h2>{name}</h2>
      <p>Roll Number: {rollNumber}</p>
      <p>Department: {department}</p>
      <button onClick={onMarkPresent}>Mark Present</button>
    </div>
  );
}

export default StudentCard;
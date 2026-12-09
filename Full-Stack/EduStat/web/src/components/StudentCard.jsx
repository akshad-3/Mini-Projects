function StudentCard({ name, rollNumber, department, onMarkPresent }) {
  return (
    <div>
      <h2>{name}</h2>
      <p>Roll Number: {rollNumber}</p>
      <p>Department: {department}</p>
      <button onClick={onMarkPresent}>Mark Present</button>
    </div>
  );
}

export default StudentCard;
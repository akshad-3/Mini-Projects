import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { API_BASE } from "../config/api";

function buildFullName(firstName, middleName, surname) {
  return [firstName, middleName, surname]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ");
}

function buildCredentials(firstName, surname, rollNumber) {
  const cleanFirst = String(firstName || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
  const cleanRoll = String(rollNumber || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
  const cleanSurname = String(surname || firstName || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");

  return {
    loginId: `${cleanFirst}${cleanRoll}`,
    password: `${cleanSurname}@${cleanRoll}`,
  };
}

function StudentsManagePage({ department, year }) {
  const [students, setStudents] = useState([]);
  const [mode, setMode] = useState("manual"); // "manual" | "excel"

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [surname, setSurname] = useState("");
  const [rollNumber, setRollNumber] = useState("");

  const [issuedCreds, setIssuedCreds] = useState(null);
  const [excelRows, setExcelRows] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    firstName: "",
    middleName: "",
    surname: "",
    rollNumber: "",
    department: "CS",
    year: 1,
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchStudents() {
    try {
      setError("");
      const res = await fetch(`${API_BASE}/students`);
      if (!res.ok) throw new Error("Failed to load students");
      const data = await res.json();
      setStudents(Array.isArray(data) ? data : data.students || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    fetchStudents();
  }, [department, year]);

  useEffect(() => {
    setMessage("");
    setIssuedCreds(null);
    setError("");
  }, [department, year]);

  const filteredStudents = students.filter(
    (s) =>
      String(s.department || "").toUpperCase() === String(department).toUpperCase() &&
      Number(s.year || 1) === Number(year)
  );

  async function createStudentRecord({ fName, mName, sName, roll }) {
    const fullName = buildFullName(fName, mName, sName);
    const creds = buildCredentials(fName, sName, roll);

    const res = await fetch(`${API_BASE}/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fullName,
        firstName: fName.trim(),
        middleName: mName.trim(),
        surname: sName.trim(),
        rollNumber: roll.trim(),
        department,
        year: Number(year),
        loginId: creds.loginId,
        password: creds.password,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not add student");
    }

    const created = data.student || data;
    return {
      created,
      credentials: data.credentials || creds,
    };
  }

  async function handleManualAdd(e) {
    e.preventDefault();
    if (!firstName.trim() || !surname.trim() || !rollNumber.trim()) return;

    try {
      setError("");
      setMessage("");

      const { created, credentials } = await createStudentRecord({
        fName: firstName,
        mName: middleName,
        sName: surname,
        roll: rollNumber,
      });

      setStudents((prev) => [...prev, created]);
      setIssuedCreds({
        name: created.name,
        rollNumber: created.rollNumber,
        department: created.department || department,
        year: created.year || year,
        loginId: credentials.loginId,
        password: credentials.password,
      });

      setFirstName("");
      setMiddleName("");
      setSurname("");
      setRollNumber("");
      setMessage(
        `Added ${created.name} to ${department} Year ${year}.`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleExcelFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setMessage("");

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const workbook = XLSX.read(evt.target.result, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet);

        const parsed = rows
          .map((row) => {
            const rawFull = String(
              row.name || row.Name || row["Full Name"] || ""
            ).trim();
            const parts = rawFull.split(/\s+/).filter(Boolean);

            const fName = String(
              row.firstName ||
                row["First Name"] ||
                parts[0] ||
                ""
            ).trim();
            const sName = String(
              row.surname ||
                row.Surname ||
                row.lastName ||
                row["Last Name"] ||
                (parts.length > 1 ? parts[parts.length - 1] : "")
            ).trim();
            const mName = String(
              row.middleName ||
                row["Middle Name"] ||
                (parts.length > 2 ? parts.slice(1, -1).join(" ") : "")
            ).trim();

            const roll = String(
              row.rollNumber ||
                row.RollNumber ||
                row["Roll Number"] ||
                row.roll ||
                ""
            ).trim();

            return { fName, mName, sName, roll };
          })
          .filter((r) => r.fName && r.sName && r.roll);

        setExcelRows(parsed);
        setMessage(
          `Loaded ${parsed.length} valid student row(s) for ${department} Year ${year}.`
        );
      } catch {
        setError("Could not parse Excel/CSV file. Check column names.");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function handleImportExcelRows() {
    if (excelRows.length === 0) return;

    try {
      setError("");
      setMessage("");
      const createdList = [];

      for (const row of excelRows) {
        const { created } = await createStudentRecord(row);
        createdList.push(created);
      }

      setStudents((prev) => [...prev, ...createdList]);
      setExcelRows([]);
      setMessage(
        `Imported ${createdList.length} student(s) into ${department} Year ${year}.`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(student) {
    const parts = String(student.name || "").trim().split(/\s+/).filter(Boolean);
    setEditingId(student.id);
    setEditForm({
      firstName: student.firstName || parts[0] || "",
      middleName:
        student.middleName ||
        (parts.length > 2 ? parts.slice(1, -1).join(" ") : ""),
      surname:
        student.surname ||
        (parts.length > 1 ? parts[parts.length - 1] : ""),
      rollNumber: student.rollNumber || "",
      department: student.department || department,
      year: student.year || year,
      password: "",
    });
  }

  async function handleSaveEdit(id) {
    try {
      setError("");
      setMessage("");
      const updatedFullName = buildFullName(
        editForm.firstName,
        editForm.middleName,
        editForm.surname
      );

      const res = await fetch(`${API_BASE}/students/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: updatedFullName,
          firstName: editForm.firstName.trim(),
          middleName: editForm.middleName.trim(),
          surname: editForm.surname.trim(),
          rollNumber: editForm.rollNumber.trim(),
          department: editForm.department,
          year: Number(editForm.year),
          ...(editForm.password ? { password: editForm.password } : {}),
        }),
      });

      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error || "Failed to update student");

      setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)));
      setEditingId(null);
      setMessage(`Updated ${updated.name}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      setError("");
      const res = await fetch(`${API_BASE}/students/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete student");
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const previewCreds = buildCredentials(firstName, surname, rollNumber);

  return (
    <div>
      {error && <p className="status-banner">{error}</p>}
      {message && <p className="success-banner">{message}</p>}

      <div className="panel">
        <div className="section-header-row">
          <h2>
            Add Students — {department} (Year {year})
          </h2>
          <div className="button-group">
            <button
              type="button"
              className={mode === "manual" ? "btn-primary" : "btn-secondary"}
              onClick={() => setMode("manual")}
            >
              Manual Entry
            </button>
            <button
              type="button"
              className={mode === "excel" ? "btn-primary" : "btn-secondary"}
              onClick={() => setMode("excel")}
            >
              Import Excel / CSV
            </button>
          </div>
        </div>

        {mode === "manual" ? (
          <form onSubmit={handleManualAdd} className="grid-form">
            <div className="form-group">
              <label htmlFor="stu-first">First Name</label>
              <input
                id="stu-first"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="stu-middle">Middle Name</label>
              <input
                id="stu-middle"
                type="text"
                value={middleName}
                onChange={(e) => setMiddleName(e.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="form-group">
              <label htmlFor="stu-surname">Surname (Second Name)</label>
              <input
                id="stu-surname"
                type="text"
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="stu-roll">Roll Number</label>
              <input
                id="stu-roll"
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                required
              />
            </div>

            {(firstName || surname || rollNumber) && (
              <div className="full-span muted-text">
                <strong>Generated Login ID:</strong> {previewCreds.loginId || "—"} |{" "}
                <strong>Generated Password:</strong>{" "}
                {previewCreds.password || "—"}
              </div>
            )}

            <div className="full-span">
              <button type="submit" className="btn-primary">
                Add to {department} Year {year}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <p className="muted-text">
              Upload an <strong>.xlsx</strong>, <strong>.xls</strong>, or{" "}
              <strong>.csv</strong> file with columns{" "}
              <code>firstName</code>, <code>middleName</code>,{" "}
              <code>surname</code>, and <code>rollNumber</code>. Login IDs (
              <code>name+roll</code>) and passwords (<code>surname@roll</code>)
              are generated automatically for{" "}
              <strong>
                {department} — Year {year}
              </strong>
              .
            </p>
            <div className="form-group">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFileChange}
              />
            </div>

            {excelRows.length > 0 && (
              <button
                type="button"
                className="btn-primary"
                onClick={handleImportExcelRows}
              >
                Import {excelRows.length} Student(s)
              </button>
            )}
          </div>
        )}

        {issuedCreds &&
          issuedCreds.department === department &&
          Number(issuedCreds.year) === Number(year) && (
            <div className="creds-box">
              <h3>Student Credentials Issued</h3>
              <p>
                <strong>Student:</strong> {issuedCreds.name} (
                {issuedCreds.department} Year {issuedCreds.year}, Roll #
                {issuedCreds.rollNumber})
              </p>
              <p>
                <strong>Login ID:</strong> {issuedCreds.loginId} |{" "}
                <strong>Password:</strong> {issuedCreds.password}
              </p>
            </div>
          )}
      </div>

      <div className="panel">
        <h3>
          Students List — {department} Year {year} ({filteredStudents.length})
        </h3>
        {filteredStudents.length === 0 ? (
          <p className="muted-text">
            No students added for {department} Year {year} yet.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Full Name</th>
                  <th>Login ID</th>
                  <th>Dept / Year</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((stu) => (
                  <tr key={stu.id}>
                    {editingId === stu.id ? (
                      <>
                        <td>
                          <input
                            type="text"
                            value={editForm.rollNumber}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                rollNumber: e.target.value,
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            placeholder="First"
                            value={editForm.firstName}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                firstName: e.target.value,
                              })
                            }
                          />{" "}
                          <input
                            type="text"
                            placeholder="Middle"
                            value={editForm.middleName}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                middleName: e.target.value,
                              })
                            }
                          />{" "}
                          <input
                            type="text"
                            placeholder="Surname"
                            value={editForm.surname}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                surname: e.target.value,
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            placeholder="New password (optional)"
                            value={editForm.password}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                password: e.target.value,
                              })
                            }
                          />
                        </td>
                        <td>
                          <select
                            value={editForm.department}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                department: e.target.value,
                              })
                            }
                          >
                            <option value="CS">CS</option>
                            <option value="IT">IT</option>
                            <option value="AI">AI</option>
                          </select>{" "}
                          <select
                            value={editForm.year}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                year: Number(e.target.value),
                              })
                            }
                          >
                            <option value={1}>Y1</option>
                            <option value={2}>Y2</option>
                            <option value={3}>Y3</option>
                            <option value={4}>Y4</option>
                          </select>
                        </td>
                        <td className="action-cell">
                          <button
                            className="btn-primary"
                            onClick={() => handleSaveEdit(stu.id)}
                          >
                            Save
                          </button>
                          <button
                            className="btn-secondary"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{stu.rollNumber}</td>
                        <td>{stu.name}</td>
                        <td>{stu.loginId}</td>
                        <td>
                          {stu.department || department} • Year{" "}
                          {stu.year || year}
                        </td>
                        <td className="action-cell">
                          <button
                            className="btn-secondary"
                            onClick={() => startEdit(stu)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-secondary"
                            onClick={() => handleDelete(stu.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentsManagePage;
const DEPARTMENTS = ["Computer Science", "Information Technology", "Artificial Intelligence"];
const YEARS = [1, 2, 3, 4];

function CohortSelector({ department, year, onChangeDepartment, onChangeYear }) {
  return (
    <div className="panel cohort-bar">
      <div className="cohort-info">
        <span className="cohort-label">Active Class Scope</span>
        <strong>
          {department} — Year {year}
        </strong>
      </div>

      <div className="cohort-controls">
        <div className="form-group inline-field">
          <label htmlFor="cohort-dept">Department</label>
          <select
            id="cohort-dept"
            value={department}
            onChange={(e) => onChangeDepartment(e.target.value)}
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group inline-field">
          <label htmlFor="cohort-year">Year</label>
          <select
            id="cohort-year"
            value={year}
            onChange={(e) => onChangeYear(Number(e.target.value))}
          >
            {YEARS.map((yr) => (
              <option key={yr} value={yr}>
                Year {yr}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default CohortSelector;
import { useState } from "react";
import { API_BASE } from "../config/api";

function LoginPage({ onLoginSuccess }) {
  const [loginRole, setLoginRole] = useState("teacher"); // "teacher" | "student"
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: loginRole,
          loginId,
          password,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      onLoginSuccess(data.role, data.user);
    } catch (err) {
      setError(err.message || "Could not sign in");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel login-card">
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
        <button
          type="button"
          className={loginRole === "teacher" ? "btn-primary" : "btn-secondary"}
          onClick={() => {
            setLoginRole("teacher");
            setError("");
          }}
        >
          Teacher Login
        </button>
        <button
          type="button"
          className={loginRole === "student" ? "btn-primary" : "btn-secondary"}
          onClick={() => {
            setLoginRole("student");
            setError("");
          }}
        >
          Student Login
        </button>
      </div>

      <h2>
        {loginRole === "teacher" ? "Teacher Sign In" : "Student Exam Sign In"}
      </h2>
      <p style={{ marginBottom: "14px" }}>
        {loginRole === "teacher"
          ? "Sign in with the main teacher credentials provided by the administrator."
          : "Sign in with the student login ID and password issued by your teacher."}
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="login-id">
            {loginRole === "teacher" ? "Teacher Login ID / Email" : "Student Login ID"}
          </label>
          <input
            id="login-id"
            type="text"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            placeholder={
              loginRole === "teacher" ? "teacher@edustat.edu" : "e.g. stu101"
            }
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />
        </div>

        {error && (
          <p className="status-banner" style={{ marginBottom: "12px" }}>
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
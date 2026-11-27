import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    idNumber: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signup(form);
      nav("/kyc");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-card">
      <h2>Create your account</h2>
      <p className="muted" style={{ marginBottom: "1.5rem" }}>
        One account per ID number — keeps things fair for everyone.
      </p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={onSubmit}>
        <div className="form-row">
          <label>Full name</label>
          <input name="name" value={form.name} onChange={onChange} required />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input type="email" name="email" value={form.email} onChange={onChange} required />
        </div>
        <div className="form-row">
          <label>Password (min 6)</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={onChange}
            minLength={6}
            required
          />
        </div>
        <div className="form-row">
          <label>Phone</label>
          <input
            name="phone"
            value={form.phone}
            onChange={onChange}
            placeholder="+254…"
          />
        </div>
        <div className="form-row">
          <label>ID number (optional now, required for KYC)</label>
          <input
            name="idNumber"
            value={form.idNumber}
            onChange={onChange}
            placeholder="e.g. 12345678"
          />
        </div>
        <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="muted" style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
        Already have an account? <Link to="/login" style={{ color: "var(--green)" }}>Log in</Link>
      </p>
    </div>
  );
}

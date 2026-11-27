import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { api } from "../api.js";

export default function Kyc() {
  const { user, refreshUser } = useAuth();
  const nav = useNavigate();
  const [idPhoto, setIdPhoto] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [idNumber, setIdNumber] = useState(user?.id_number || "");
  const [status, setStatus] = useState(user?.kyc_status || "none");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) nav("/login", { state: { from: "/kyc" } });
  }, [user, nav]);

  useEffect(() => {
    api.kycStatus().then((r) => setStatus(r.status)).catch(() => {});
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (!idPhoto || !selfie) {
      setError("Please upload both your ID photo and a selfie.");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("idPhoto", idPhoto);
      fd.append("selfie", selfie);
      await api.kycSubmit(fd);
      await refreshUser();
      setStatus("pending");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-card">
      <h2>Verify your identity (KYC)</h2>
      <p className="muted" style={{ marginBottom: "1.5rem" }}>
        Required for ordering. One account per ID — prevents duplicate accounts.
      </p>

      {status === "approved" && (
        <div className="success">
          ✅ Verified! You can <Link to="/products" style={{ color: "var(--green-dark)", textDecoration: "underline" }}>start shopping</Link>.
        </div>
      )}
      {status === "pending" && (
        <div className="success">
          ⏳ Submitted. We're reviewing your documents — usually within a few hours.
        </div>
      )}
      {status === "rejected" && (
        <div className="error">
          ❌ Your last submission was rejected. Please try again with a clearer photo.
        </div>
      )}

      {status !== "approved" && status !== "pending" && (
        <form onSubmit={onSubmit}>
          {error && <div className="error">{error}</div>}

          <div className="form-row">
            <label>ID number</label>
            <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="e.g. 12345678" />
            <small className="muted" style={{ fontSize: "0.8rem" }}>
              If you didn't set this at signup, contact support via WhatsApp.
            </small>
          </div>

          <div className="form-row">
            <label>Upload ID photo (front)</label>
            <input type="file" accept="image/*" onChange={(e) => setIdPhoto(e.target.files?.[0] || null)} />
          </div>

          <div className="form-row">
            <label>Upload selfie holding your ID</label>
            <input type="file" accept="image/*" onChange={(e) => setSelfie(e.target.files?.[0] || null)} />
          </div>

          <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Submitting…" : "Submit for review"}
          </button>
        </form>
      )}
    </div>
  );
}

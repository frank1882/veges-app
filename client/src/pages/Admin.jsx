import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { api } from "../api.js";

export default function Admin() {
  const { user, isAdmin } = useAuth();
  const nav = useNavigate();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");

  useEffect(() => {
    if (!user) return nav("/login", { state: { from: "/admin" } });
    if (!isAdmin) return nav("/");
  }, [user, isAdmin, nav]);

  function load() {
    setLoading(true);
    api
      .adminKycList()
      .then(setPending)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  async function act(id, action) {
    setError("");
    try {
      await api.adminKycAction(id, action);
      setFlash(`User #${id} ${action === "approve" ? "approved" : "rejected"}`);
      setTimeout(() => setFlash(""), 2000);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="section">
      <div className="section-header">
        <h2>Admin — KYC approval</h2>
        <p>Review pending identity submissions</p>
      </div>

      {error && <div className="error">{error}</div>}
      {flash && <div className="success">{flash}</div>}

      {loading ? (
        <p className="loading">Loading…</p>
      ) : pending.length === 0 ? (
        <p className="loading">No pending submissions 🎉</p>
      ) : (
        pending.map((u) => (
          <div key={u.id} className="admin-card">
            <div className="admin-meta">
              <strong>{u.name}</strong>
              <small>{u.email} · {u.phone || "no phone"}</small>
              <small>ID: {u.id_number || "—"}</small>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                {u.kyc_id_photo && (
                  <a
                    href={`/uploads/${u.kyc_id_photo}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-small"
                  >
                    View ID photo
                  </a>
                )}
                {u.kyc_selfie && (
                  <a
                    href={`/uploads/${u.kyc_selfie}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-small"
                  >
                    View selfie
                  </a>
                )}
              </div>
            </div>
            <div className="admin-actions">
              <button className="btn btn-primary btn-small" onClick={() => act(u.id, "approve")}>
                Approve
              </button>
              <button className="btn btn-danger btn-small" onClick={() => act(u.id, "reject")}>
                Reject
              </button>
            </div>
          </div>
        ))
      )}
    </section>
  );
}

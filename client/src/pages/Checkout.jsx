import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useCart } from "../cart.jsx";
import { api } from "../api.js";

export default function Checkout() {
  const { user } = useAuth();
  const { items, updateQty, remove, subtotal, count, clear } = useCart();
  const nav = useNavigate();

  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState(null);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!user) nav("/login", { state: { from: "/checkout" } });
  }, [user, nav]);

  function locate() {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        try {
          const q = await api.deliveryQuote(lat, lng);
          setQuote(q);
        } catch (err) {
          setError(err.message);
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setError("Could not get location: " + err.message);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function placeOrder() {
    setError("");
    setSuccess("");
    if (!address.trim()) return setError("Please enter a delivery address.");
    if (!coords) return setError("Please share your location so we can calculate delivery.");
    if (items.length === 0) return setError("Your cart is empty.");
    setBusy(true);
    try {
      const payload = {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        address,
        lat: coords.lat,
        lng: coords.lng,
      };
      const res = await api.createOrder(payload);
      clear();
      setSuccess(
        `✅ Order #${res.orderId} placed! Total KES ${res.total.toFixed(0)} (delivery KES ${res.deliveryFee.toFixed(0)}).`
      );
      setQuote(null);
      setCoords(null);
      setAddress("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const fee = quote?.fee ?? 0;
  const total = subtotal + fee;

  return (
    <section className="section">
      <div className="section-header">
        <h2>Checkout</h2>
        <p>Confirm items, share your location, and we deliver</p>
      </div>

      {success && (
        <div className="success">
          {success} <Link to="/products" style={{ textDecoration: "underline" }}>Continue shopping</Link>
        </div>
      )}
      {error && <div className="error">{error}</div>}

      {count === 0 ? (
        <p className="loading">
          Your cart is empty. <Link to="/products" style={{ color: "var(--green)" }}>Browse products →</Link>
        </p>
      ) : (
        <div className="two-col">
          <div>
            <div className="product-card" style={{ padding: 0 }}>
              {items.map((i) => (
                <div key={i.productId} className="cart-row">
                  <div className="cart-emoji">{i.image}</div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{i.name}</div>
                    <small className="muted">KES {i.price} / {i.unit}</small>
                  </div>
                  <div className="qty">
                    <button onClick={() => updateQty(i.productId, i.quantity - 1)}>−</button>
                    <span>{i.quantity}</span>
                    <button onClick={() => updateQty(i.productId, i.quantity + 1)}>+</button>
                  </div>
                  <div style={{ fontWeight: 600 }}>KES {i.price * i.quantity}</div>
                  <button className="link-btn" onClick={() => remove(i.productId)} style={{ color: "var(--danger)" }}>
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="product-card" style={{ marginTop: "1.5rem" }}>
              <h3>Delivery</h3>
              <div className="form-row">
                <label>Delivery address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Westlands, Ring Rd, Apt 4B"
                />
              </div>
              <button className="btn btn-small" onClick={locate} disabled={locating}>
                {locating ? "Locating…" : coords ? "Update location" : "📍 Share my location"}
              </button>
              {coords && (
                <p className="muted" style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
                  Lat {coords.lat.toFixed(4)}, Lng {coords.lng.toFixed(4)}
                </p>
              )}
              {quote && (
                <p className="muted" style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
                  Distance from store: <strong>{quote.distanceKm} km</strong>
                  {quote.free ? (
                    <> — <span className="free-badge">Free delivery</span></>
                  ) : (
                    <> — delivery fee KES {quote.fee}</>
                  )}
                </p>
              )}
            </div>
          </div>

          <aside className="summary">
            <h3>Order summary</h3>
            <div className="summary-row"><span>Subtotal</span><span>KES {subtotal}</span></div>
            <div className="summary-row">
              <span>Delivery</span>
              <span>
                {quote ? (quote.free ? <span className="free-badge">Free</span> : `KES ${fee}`) : "—"}
              </span>
            </div>
            <div className="summary-row total"><span>Total</span><span>KES {total}</span></div>

            {user?.kyc_status !== "approved" && (
              <div className="error" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
                KYC not approved. <Link to="/kyc" style={{ textDecoration: "underline" }}>Complete verification →</Link>
              </div>
            )}

            <button
              className="btn btn-primary"
              disabled={busy || user?.kyc_status !== "approved" || !coords}
              onClick={placeOrder}
            >
              {busy ? "Placing order…" : `Place order · KES ${total}`}
            </button>
            <small className="muted" style={{ fontSize: "0.8rem" }}>
              Pay on delivery. Delivery fee is calculated by distance from our store.
            </small>
          </aside>
        </div>
      )}
    </section>
  );
}

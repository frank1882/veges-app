import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.products().then((all) => setFeatured(all.slice(0, 4))).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Fresh fruits & veggies,<br />delivered to your door.</h1>
          <p className="lead">
            Order fresh produce online. <strong>Free delivery within 1&nbsp;km</strong> —
            beyond that, a small fee. Pay on delivery.
          </p>
          <div className="hero-actions">
            <Link to="/products" className="btn btn-primary">Shop now</Link>
            <Link to="/signup" className="btn">Create account</Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="emoji e1">🥬</div>
          <div className="emoji e2">🍅</div>
          <div className="emoji e3">🍌</div>
          <div className="emoji e4">🥑</div>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>Fresh picks this week</h2>
          <p>A taste of what we deliver daily</p>
        </div>
        <div className="product-grid">
          {featured.map((p) => (
            <div key={p.id} className="product-card">
              <div className="product-emoji">{p.image}</div>
              <span className="product-cat">{p.category}</span>
              <div className="product-name">{p.name}</div>
              <div className="product-price">
                KES {p.price} <span className="product-unit">/ {p.unit}</span>
              </div>
              <Link to="/products" className="btn btn-small">Order</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>How it works</h2>
        </div>
        <div className="product-grid">
          <div className="product-card">
            <div className="product-emoji">📝</div>
            <h3>1. Sign up & verify</h3>
            <p>Quick KYC — one account per ID, so everyone gets a fair deal.</p>
          </div>
          <div className="product-card">
            <div className="product-emoji">🛒</div>
            <h3>2. Fill your basket</h3>
            <p>Pick from fresh fruits and vegetables, priced per kg, piece or bunch.</p>
          </div>
          <div className="product-card">
            <div className="product-emoji">📍</div>
            <h3>3. Share your location</h3>
            <p>We calculate delivery instantly. Free within 1 km.</p>
          </div>
          <div className="product-card">
            <div className="product-emoji">🚚</div>
            <h3>4. Get it delivered</h3>
            <p>Pay on delivery. Fresh, fast, and fairly priced.</p>
          </div>
        </div>
      </section>
    </>
  );
}

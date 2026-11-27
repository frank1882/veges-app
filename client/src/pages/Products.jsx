import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { useCart } from "../cart.jsx";

export default function Products() {
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const { add } = useCart();
  const [flash, setFlash] = useState("");

  useEffect(() => {
    api
      .products()
      .then(setAll)
      .catch((e) => setFlash(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = all;
    if (category !== "all") list = list.filter((p) => p.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    return list;
  }, [all, category, search]);

  function handleAdd(product) {
    add(product);
    setFlash(`${product.name} added to cart`);
    setTimeout(() => setFlash(""), 1500);
  }

  return (
    <section className="section">
      <div className="section-header">
        <h2>Shop fresh produce</h2>
        <p>Pick what you need — we deliver to your door</p>
      </div>

      {flash && <div className="success">{flash}</div>}

      <div className="tabs">
        {["all", "fruit", "vegetable"].map((c) => (
          <button
            key={c}
            className={`tab ${category === c ? "active" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c === "all" ? "All" : c === "fruit" ? "Fruits" : "Vegetables"}
          </button>
        ))}
        <input
          style={{ marginLeft: "auto", padding: "0.5rem 1rem", borderRadius: 999, border: "1px solid var(--border)", background: "var(--card)" }}
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="loading">Loading products…</p>
      ) : filtered.length === 0 ? (
        <p className="loading">No products found.</p>
      ) : (
        <div className="product-grid">
          {filtered.map((p) => (
            <div key={p.id} className="product-card">
              <div className="product-emoji">{p.image}</div>
              <span className="product-cat">{p.category}</span>
              <div className="product-name">{p.name}</div>
              <div className="product-price">
                KES {p.price} <span className="product-unit">/ {p.unit}</span>
              </div>
              <p style={{ fontSize: "0.85rem" }}>{p.description}</p>
              <button className="btn btn-primary btn-small" onClick={() => handleAdd(p)}>
                Add to cart
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

const TOKEN_KEY = "veges_token";
const BASE_URL = "https://veges-api-ke.onrender.com";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = "GET", body, auth = true, isForm = false } = {}) {
  const headers = {};
  if (!isForm) headers["Content-Type"] = "application/json";
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  // Use BASE_URL here!
  const res = await fetch(BASE_URL + path, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg = data?.error || data || `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

export const api = {
  // Auth
  signup: (payload) => request("/api/auth/signup", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload, auth: false }),
  me: () => request("/api/auth/me"),

  // KYC
  kycSubmit: (formData) =>
    request("/api/kyc/submit", { method: "POST", body: formData, isForm: true }),
  kycStatus: () => request("/api/kyc/status"),

  // Products
  products: (category) =>
    request(`/api/products${category ? `?category=${category}` : ""}`, { auth: false }),

  // Delivery
  deliveryQuote: (lat, lng) =>
    request("/api/delivery/quote", { method: "POST", body: { lat, lng }, auth: false }),

  // Orders
  createOrder: (payload) => request("/api/orders", { method: "POST", body: payload }),
  myOrders: () => request("/api/orders"),

  // Admin
  adminKycList: () => request("/api/admin/kyc"),
  adminKycAction: (id, action) =>
    request(`/api/admin/kyc/${id}`, { method: "POST", body: { action } }),
};
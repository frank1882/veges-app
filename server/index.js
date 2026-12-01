import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db from './db.js';
import { signToken, requireAuth, requireAdmin } from './auth.js';
import { STORE, distanceKm, deliveryFee } from './delivery.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${file.fieldname}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// --- AUTO SEED PRODUCTS ON STARTUP ---
const products = [
  { name: 'Bananas', category: 'fruit', price: 30, unit: 'bunch', image: '🍌', description: 'Sweet ripe bananas' },
  { name: 'Mangoes', category: 'fruit', price: 50, unit: 'kg', image: '🥭', description: 'Juicy Kenyan mangoes' },
  { name: 'Avocado', category: 'fruit', price: 40, unit: 'piece', image: '🥑', description: 'Hass avocado' },
  { name: 'Pineapple', category: 'fruit', price: 80, unit: 'piece', image: '🍍', description: 'Sweet whole pineapple' },
  { name: 'Oranges', category: 'fruit', price: 60, unit: 'kg', image: '🍊', description: 'Fresh oranges' },
  { name: 'Watermelon', category: 'fruit', price: 150, unit: 'piece', image: '🍉', description: 'Large sweet watermelon' },
  { name: 'Tomatoes', category: 'vegetable', price: 80, unit: 'kg', image: '🍅', description: 'Ripe red tomatoes' },
  { name: 'Onions', category: 'vegetable', price: 70, unit: 'kg', image: '🧅', description: 'Red onions' },
  { name: 'Kale (Sukuma)', category: 'vegetable', price: 20, unit: 'bunch', image: '🥬', description: 'Fresh sukuma wiki' },
  { name: 'Carrots', category: 'vegetable', price: 60, unit: 'kg', image: '🥕', description: 'Sweet carrots' },
  { name: 'Spinach', category: 'vegetable', price: 30, unit: 'bunch', image: '🍃', description: 'Tender spinach' },
  { name: 'Potatoes', category: 'vegetable', price: 100, unit: 'kg', image: '🥔', description: 'Fresh potatoes' },
];

const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO products (name, category, price, unit, image, description) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const p of products) {
    insert.run(p.name, p.category, p.price, p.unit, p.image, p.description);
  }
  console.log(`✅ Seeded ${products.length} products on startup`);
}

// --- ROUTES ---

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password, phone, idNumber } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  if (password.length < 6) return res.status(400).json({ error: 'Password too short (min 6)' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  if (idNumber) {
    const idExists = db.prepare('SELECT id FROM users WHERE id_number = ?').get(idNumber);
    if (idExists) return res.status(409).json({ error: 'This ID number is already registered' });
  }

  const hash = bcrypt.hashSync(password, 10);
  
  // MAKE THE FIRST USER AN ADMIN
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const isAdmin = userCount === 0 ? 1 : 0;

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, phone, id_number, is_admin) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name, email, hash, phone || null, idNumber || null, isAdmin);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.json({ token: signToken(user), user: sanitize(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: signToken(user), user: sanitize(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json(sanitize(user));
});

app.post(
  '/api/kyc/submit',
  requireAuth,
  upload.fields([{ name: 'idPhoto', maxCount: 1 }, { name: 'selfie', maxCount: 1 }]),
  (req, res) => {
    const idPhoto = req.files?.idPhoto?.[0]?.filename;
    const selfie = req.files?.selfie?.[0]?.filename;
    if (!idPhoto || !selfie) return res.status(400).json({ error: 'Upload ID + selfie' });

    db.prepare(
      "UPDATE users SET kyc_status = 'pending', kyc_id_photo = ?, kyc_selfie = ? WHERE id = ?"
    ).run(idPhoto, selfie, req.user.id);

    res.json({ status: 'pending' });
  }
);

app.get('/api/kyc/status', requireAuth, (req, res) => {
  const u = db.prepare('SELECT kyc_status FROM users WHERE id = ?').get(req.user.id);
  res.json({ status: u.kyc_status });
});

app.get('/api/admin/kyc', requireAuth, requireAdmin, (req, res) => {
  const rows = db
    .prepare("SELECT id, name, email, phone, id_number, kyc_status, kyc_id_photo, kyc_selfie FROM users WHERE kyc_status = 'pending'")
    .all();
  res.json(rows);
});

app.post('/api/admin/kyc/:id', requireAuth, requireAdmin, (req, res) => {
  const { action } = req.body;
  if (!['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Bad action' });
  const status = action === 'approve' ? 'approved' : 'rejected';
  db.prepare('UPDATE users SET kyc_status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ status });
});

app.get('/api/products', (req, res) => {
  const { category } = req.query;
  const rows = category
    ? db.prepare('SELECT * FROM products WHERE category = ?').all(category)
    : db.prepare('SELECT * FROM products').all();
  res.json(rows);
});

app.post('/api/delivery/quote', (req, res) => {
  const { lat, lng } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ error: 'lat and lng required' });
  }
  const km = distanceKm(STORE.lat, STORE.lng, lat, lng);
  const fee = deliveryFee(km);
  res.json({
    distanceKm: Math.round(km * 100) / 100,
    fee,
    free: fee === 0,
    store: STORE,
  });
});

app.post('/api/orders', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  if (user.kyc_status !== 'approved') {
    return res.status(403).json({ error: 'KYC not approved. Complete verification first.' });
  }

  const { items, address, lat, lng } = req.body;
  if (!items?.length) return res.status(400).json({ error: 'Cart is empty' });
  if (!address) return res.status(400).json({ error: 'Address required' });

  let subtotal = 0;
  const detailed = [];
  for (const item of items) {
    const p = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
    if (!p) return res.status(400).json({ error: `Product ${item.productId} not found` });
    if (p.stock < item.quantity) return res.status(400).json({ error: `${p.name} out of stock` });
    subtotal += p.price * item.quantity;
    detailed.push({ ...item, price: p.price, name: p.name });
  }

  let km = 0;
  let fee = 0;
  if (typeof lat === 'number' && typeof lng === 'number') {
    km = distanceKm(STORE.lat, STORE.lng, lat, lng);
    fee = deliveryFee(km);
  }

  const total = subtotal + fee;

  const insertOrder = db.prepare(
    'INSERT INTO orders (user_id, total, delivery_fee, distance_km, address, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)'
  );
  const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

  const tx = db.transaction(() => {
    const info = insertOrder.run(
      user.id, total, fee, Math.round(km * 100) / 100, address, lat ?? null, lng ?? null
    );
    for (const d of detailed) {
      insertItem.run(info.lastInsertRowid, d.productId, d.quantity, d.price);
      updateStock.run(d.quantity, d.productId);
    }
    return info.lastInsertRowid;
  });

  const orderId = tx();
  res.json({ orderId, total, deliveryFee: fee, distanceKm: Math.round(km * 100) / 100 });
});

app.get('/api/orders', requireAuth, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json(orders);
});

function sanitize(u) {
  const { password_hash, ...rest } = u;
  return rest;
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', store: STORE }));

app.listen(PORT, () => console.log(`🥬 Veges API running on http://localhost:${PORT}`));
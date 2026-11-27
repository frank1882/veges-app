import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'veges.db');

const SQL = await initSqlJs();
const db = fs.existsSync(DB_FILE)
  ? new SQL.Database(fs.readFileSync(DB_FILE))
  : new SQL.Database();

db.run('PRAGMA foreign_keys = ON;');

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT,
    id_number TEXT UNIQUE,
    kyc_status TEXT DEFAULT 'none',
    kyc_id_photo TEXT,
    kyc_selfie TEXT,
    is_admin INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    unit TEXT NOT NULL,
    image TEXT,
    stock INTEGER DEFAULT 100,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    delivery_fee REAL NOT NULL,
    distance_km REAL NOT NULL,
    address TEXT NOT NULL,
    lat REAL,
    lng REAL,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

let isSaving = false;
let pendingSave = false;

export function persist() {
  if (isSaving) {
    pendingSave = true;
    return;
  }
  isSaving = true;
  try {
    fs.writeFileSync(DB_FILE, Buffer.from(db.export()));
  } catch (err) {
    console.error("DB save error:", err.message);
  } finally {
    isSaving = false;
    if (pendingSave) {
      pendingSave = false;
      persist();
    }
  }
}

persist();

function normalize(args) {
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  return args;
}

export default {
  prepare(sql) {
    return {
      run(...args) {
        db.run(sql, normalize(args));
        persist();
        const idRow = db.exec('SELECT last_insert_rowid() AS id');
        const lastInsertRowid = idRow[0]?.values[0][0] ?? 0;
        const changesRow = db.exec('SELECT changes() AS c');
        const changes = changesRow[0]?.values[0][0] ?? 0;
        return { lastInsertRowid, changes };
      },
      get(...args) {
        const stmt = db.prepare(sql);
        stmt.bind(normalize(args));
        let row;
        if (stmt.step()) row = stmt.getAsObject();
        stmt.free();
        return row;
      },
      all(...args) {
        const stmt = db.prepare(sql);
        stmt.bind(normalize(args));
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
    };
  },
  transaction(fn) {
    return (...args) => {
      db.run('BEGIN');
      try {
        const result = fn(...args);
        db.run('COMMIT');
        persist();
        return result;
      } catch (e) {
        db.run('ROLLBACK');
        throw e;
      }
    };
  },
};

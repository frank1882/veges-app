import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'veges.db');
const email = process.argv[2];

if (!email) {
  console.error('Usage: node make-admin.js <email>');
  process.exit(1);
}

const SQL = await initSqlJs();
const db = new SQL.Database(fs.readFileSync(DB_FILE));

db.run('UPDATE users SET is_admin = 1 WHERE email = ?', [email]);
fs.writeFileSync(DB_FILE, Buffer.from(db.export()));

const res = db.exec("SELECT id, email, is_admin FROM users WHERE email = '" + email + "'");
if (res.length && res[0].values.length) {
  console.log('✅ Promoted to admin:', JSON.stringify(res[0].values[0]));
} else {
  console.log('❌ No user found with email:', email);
}

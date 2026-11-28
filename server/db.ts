/**
 * SQLite database setup and helper functions for Voice Khata.
 */
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(process.cwd(), 'voice_khata.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    type TEXT CHECK(type IN ('credit', 'payment')) NOT NULL,
    transcript TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    shop_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    upi_id TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL
  );
`);

// Seed settings if empty
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get() as { count: number };
if (settingsCount.count === 0) {
  db.prepare(`
    INSERT INTO settings (id, shop_name, owner_name, upi_id, phone, address) 
    VALUES (1, 'Shri Ganesh Kirana Store', 'Ramesh Gupta', 'ganeshstore@okhdfcbank', '9876543210', 'Main Bazaar, Delhi')
  `).run();
}
const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number };
if (customerCount.count === 0) {
  const insertCustomer = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)');
  const insertEntry = db.prepare('INSERT INTO entries (customer_id, amount, type, transcript) VALUES (?, ?, ?, ?)');

  const rameshId = insertCustomer.run('Ramesh', '9876543210').lastInsertRowid;
  const sitaId = insertCustomer.run('Sita', '9123456789').lastInsertRowid;
  const mohanId = insertCustomer.run('Mohan', '9988776655').lastInsertRowid;

  insertEntry.run(rameshId, 500, 'credit', 'Ramesh ko 500 rupaye ka udhaar diya');
  insertEntry.run(rameshId, 200, 'payment', 'Ramesh ne 200 diye');
  insertEntry.run(sitaId, 1200, 'credit', 'Sita ne 1200 rupaye ka saaman liya');
  insertEntry.run(mohanId, 350, 'credit', 'Mohan ko 350 rupaye udhaar');
}

export interface Customer {
  id: number;
  name: string;
  phone?: string;
  balance: number;
  last_activity?: string;
}

export interface Entry {
  id: number;
  customer_id: number;
  customer_name?: string;
  amount: number;
  type: 'credit' | 'payment';
  transcript?: string;
  created_at: string;
}

export function getCustomers(): Customer[] {
  const stmt = db.prepare(`
    SELECT 
      c.id, 
      c.name, 
      c.phone,
      COALESCE(SUM(CASE WHEN e.type = 'credit' THEN e.amount WHEN e.type = 'payment' THEN -e.amount ELSE 0 END), 0) as balance,
      MAX(e.created_at) as last_activity
    FROM customers c
    LEFT JOIN entries e ON c.id = e.customer_id
    GROUP BY c.id
    ORDER BY last_activity DESC
  `);
  return stmt.all() as Customer[];
}

export function getCustomerDetails(id: number) {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as any;
  if (!customer) return null;

  const entries = db.prepare('SELECT * FROM entries WHERE customer_id = ? ORDER BY created_at DESC').all(id);
  const balanceStmt = db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN type = 'credit' THEN amount WHEN type = 'payment' THEN -amount ELSE 0 END), 0) as balance
    FROM entries WHERE customer_id = ?
  `).get(id) as { balance: number };

  return {
    ...customer,
    balance: balanceStmt.balance,
    entries
  };
}

export function findOrCreateCustomer(name: string): number {
  const normalized = name.trim();
  // Fuzzy match or exact match
  const existing = db.prepare('SELECT id FROM customers WHERE LOWER(name) = LOWER(?)').get(normalized) as { id: number };
  if (existing) {
    return existing.id;
  }

  // Check fuzzy matching (e.g., Levenshtein or prefix match)
  const allCustomers = db.prepare('SELECT id, name FROM customers').all() as { id: number, name: string }[];
  for (const c of allCustomers) {
    if (levenshtein(c.name.toLowerCase(), normalized.toLowerCase()) <= 2) {
      return c.id;
    }
  }

  const result = db.prepare('INSERT INTO customers (name) VALUES (?)').run(normalized);
  return Number(result.lastInsertRowid);
}

export function addEntry(customerId: number, amount: number, type: 'credit' | 'payment', transcript: string) {
  const stmt = db.prepare('INSERT INTO entries (customer_id, amount, type, transcript) VALUES (?, ?, ?, ?)');
  const info = stmt.run(customerId, amount, type, transcript);
  return info.lastInsertRowid;
}

export function undoLastEntry() {
  const last = db.prepare('SELECT * FROM entries ORDER BY id DESC LIMIT 1').get() as Entry;
  if (!last) return null;
  db.prepare('DELETE FROM entries WHERE id = ?').run(last.id);
  return last;
}

export function getSummary() {
  const res = db.prepare(`
    SELECT 
      COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) as total_credit,
      COALESCE(SUM(CASE WHEN type = 'payment' THEN amount ELSE 0 END), 0) as total_payment,
      COALESCE(SUM(CASE WHEN type = 'credit' THEN amount WHEN type = 'payment' THEN -amount ELSE 0 END), 0) as total_pending
    FROM entries
  `).get() as { total_credit: number, total_payment: number, total_pending: number };

  const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number };
  return {
    ...res,
    total_customers: customerCount.count
  };
}

// Simple Levenshtein distance for fuzzy matching
function levenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

export default db;

export function getSettings() {
  return db.prepare('SELECT * FROM settings WHERE id = 1').get();
}

export function updateSettings(settings: { shop_name: string; owner_name: string; upi_id: string; phone: string; address: string }) {
  db.prepare(`
    UPDATE settings 
    SET shop_name = ?, owner_name = ?, upi_id = ?, phone = ?, address = ?
    WHERE id = 1
  `).run(settings.shop_name, settings.owner_name, settings.upi_id, settings.phone, settings.address);
  return getSettings();
}

export function getAllEntriesForExport() {
  return db.prepare(`
    SELECT e.id, c.name as customer_name, e.amount, e.type, e.transcript, e.created_at
    FROM entries e
    JOIN customers c ON e.customer_id = c.id
    ORDER BY e.created_at DESC
  `).all();
}

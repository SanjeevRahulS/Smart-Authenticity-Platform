export const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON`,
  `CREATE TABLE IF NOT EXISTS manufacturers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    manufacturer_id INTEGER NOT NULL REFERENCES manufacturers(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('medicine', 'branded'))
  )`,
  `CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    batch_no TEXT NOT NULL,
    mfg_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    origin TEXT NOT NULL,
    recalled INTEGER NOT NULL DEFAULT 0 CHECK (recalled IN (0, 1)),
    UNIQUE (product_id, batch_no)
  )`,
  `CREATE TABLE IF NOT EXISTS units (
    serial TEXT PRIMARY KEY,
    batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
    scan_count INTEGER NOT NULL DEFAULT 0,
    first_scanned_at TEXT NULL,
    last_scanned_at TEXT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial TEXT NOT NULL,
    scanned_at TEXT NOT NULL,
    result TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial TEXT NULL,
    product_text TEXT NOT NULL,
    note TEXT NOT NULL,
    contact TEXT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'closed')),
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_manufacturer_id ON products(manufacturer_id)`,
  `CREATE INDEX IF NOT EXISTS idx_batches_product_id ON batches(product_id)`,
  `CREATE INDEX IF NOT EXISTS idx_batches_batch_no ON batches(batch_no)`,
  `CREATE INDEX IF NOT EXISTS idx_units_batch_id ON units(batch_id)`,
  `CREATE INDEX IF NOT EXISTS idx_scans_serial ON scans(serial)`,
  `CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status)`,
];

// ============================================================
// key-license-manager — Database setup (SQLite)
// ============================================================
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

let db: Database.Database | null = null;

const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'licenses.db');

/**
 * Inicializa ou retorna o banco SQLite.
 */
export function getDatabase(dbPath?: string): Database.Database {
  if (db) return db;

  const finalPath = dbPath ?? DEFAULT_DB_PATH;
  const dir = path.dirname(finalPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(finalPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runMigrations(db);

  return db;
}

/**
 * Fecha o banco.
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Executa as migrações do schema.
 */
function runMigrations(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS licenses (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      key             TEXT    NOT NULL UNIQUE,
      status          TEXT    NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'used', 'revoked', 'expired')),
      plan            TEXT    NOT NULL DEFAULT 'basic'
                        CHECK (plan IN ('trial', 'basic', 'pro', 'enterprise')),
      product         TEXT    NOT NULL DEFAULT 'default',
      max_activations INTEGER NOT NULL DEFAULT 1,
      activations_count INTEGER NOT NULL DEFAULT 0,
      notes           TEXT,
      expires_at      TEXT,
      created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activations (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id      INTEGER NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
      machine_id      TEXT    NOT NULL,
      hostname        TEXT    NOT NULL DEFAULT '',
      activated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      last_validated_at TEXT  NOT NULL DEFAULT (datetime('now')),
      is_active       INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_licenses_key    ON licenses(key);
    CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);
    CREATE INDEX IF NOT EXISTS idx_activations_license ON activations(license_id);
    CREATE INDEX IF NOT EXISTS idx_activations_machine ON activations(machine_id);

    -- Trigger para atualizar updated_at
    CREATE TRIGGER IF NOT EXISTS trg_licenses_updated
    AFTER UPDATE ON licenses
    FOR EACH ROW
    BEGIN
      UPDATE licenses SET updated_at = datetime('now') WHERE id = OLD.id;
    END;
  `);
}

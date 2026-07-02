const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', '..', 'data', 'feature-flags.db');

function initDb() {
  const db = new Database(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      organization_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ORG_ADMIN', 'END_USER')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS feature_flags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL,
      feature_key TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      UNIQUE (organization_id, feature_key)
    );

    CREATE INDEX IF NOT EXISTS idx_users_org ON users(organization_id);
    CREATE INDEX IF NOT EXISTS idx_flags_org ON feature_flags(organization_id);
  `);

  // Auto-seed if the database is newly created/empty
  const orgCount = db.prepare('SELECT COUNT(*) as count FROM organizations').get().count;
  if (orgCount === 0) {
    const bcrypt = require('bcryptjs');
    console.log('Database is empty. Seeding default dummy data...');
    
    db.transaction(() => {
      // 1. Create Organizations
      const insertOrg = db.prepare('INSERT INTO organizations (id, name) VALUES (?, ?)');
      insertOrg.run(1, 'Acme Corp');
      insertOrg.run(2, 'Beta Labs');
      insertOrg.run(3, 'Gamma Soft');

      // 2. Create Users
      const insertUser = db.prepare('INSERT INTO users (email, password_hash, organization_id, role) VALUES (?, ?, ?, ?)');
      const pwdHash = bcrypt.hashSync('password123', 10);
      
      insertUser.run('admin@acme.com', pwdHash, 1, 'ORG_ADMIN');
      insertUser.run('user@acme.com', pwdHash, 1, 'END_USER');
      
      insertUser.run('admin@betalabs.com', pwdHash, 2, 'ORG_ADMIN');
      insertUser.run('user@betalabs.com', pwdHash, 2, 'END_USER');
      
      insertUser.run('admin@gammasoft.com', pwdHash, 3, 'ORG_ADMIN');
      insertUser.run('user@gammasoft.com', pwdHash, 3, 'END_USER');

      // 3. Create Feature Flags
      const insertFlag = db.prepare('INSERT INTO feature_flags (organization_id, feature_key, enabled) VALUES (?, ?, ?)');
      insertFlag.run(1, 'dark_mode', 1);
      insertFlag.run(1, 'new_dashboard', 0);
      insertFlag.run(2, 'beta_feature', 1);
      insertFlag.run(2, 'dark_mode', 0);
      insertFlag.run(3, 'experimental_ui', 1);
    })();
    console.log('Seeding completed.');
  }

  return db;
}

module.exports = { initDb };

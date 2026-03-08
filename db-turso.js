const { createClient } = require('@libsql/client');

let client = null;

function getClient() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url || !authToken) throw new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN required');
    client = createClient({ url, authToken });
  }
  return client;
}

async function ensureSchema() {
  const c = getClient();
  await c.batch([
    `CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      miles REAL NOT NULL,
      notes TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )`,
    `INSERT OR IGNORE INTO settings (key, value) VALUES ('last_oil_change', date('now'))`,
    `INSERT OR IGNORE INTO settings (key, value) VALUES ('last_oil_change_reminder_sent', '')`,
  ], 'write');
}

async function getTrips(limit = 100) {
  await ensureSchema();
  const r = await getClient().execute({
    sql: 'SELECT id, started_at, ended_at, miles, notes FROM trips ORDER BY ended_at DESC LIMIT ?',
    args: [limit],
  });
  return r.rows.map(row => ({
    id: row.id,
    started_at: row.started_at,
    ended_at: row.ended_at,
    miles: row.miles,
    notes: row.notes,
  }));
}

async function addTrip(startedAt, endedAt, miles, notes = '') {
  await ensureSchema();
  const r = await getClient().execute({
    sql: 'INSERT INTO trips (started_at, ended_at, miles, notes) VALUES (?, ?, ?, ?)',
    args: [startedAt, endedAt, miles, notes],
  });
  return Number(r.lastInsertRowid ?? 0);
}

async function getMilesInRange(startDate, endDate) {
  await ensureSchema();
  const r = await getClient().execute({
    sql: `SELECT COALESCE(SUM(miles), 0) as total FROM trips
          WHERE date(ended_at) >= date(?) AND date(ended_at) <= date(?)`,
    args: [startDate, endDate],
  });
  return r.rows[0] ? Number(r.rows[0].total) : 0;
}

async function getSetting(key) {
  await ensureSchema();
  const r = await getClient().execute({
    sql: 'SELECT value FROM settings WHERE key = ?',
    args: [key],
  });
  return r.rows[0] ? r.rows[0].value : null;
}

async function setSetting(key, value) {
  await ensureSchema();
  await getClient().execute({
    sql: 'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    args: [key, value],
  });
}

module.exports = {
  getTrips,
  addTrip,
  getMilesInRange,
  getSetting,
  setSetting,
};

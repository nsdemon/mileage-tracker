const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'mileage.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    ended_at TEXT NOT NULL,
    miles REAL NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  INSERT OR IGNORE INTO settings (key, value) VALUES ('last_oil_change', date('now'));
  INSERT OR IGNORE INTO settings (key, value) VALUES ('last_oil_change_reminder_sent', '');
`);

function getTripsSync(limit = 100) {
  const stmt = db.prepare(
    'SELECT id, started_at, ended_at, miles, notes FROM trips ORDER BY ended_at DESC LIMIT ?'
  );
  return stmt.all(limit);
}

function addTripSync(startedAt, endedAt, miles, notes = '') {
  const stmt = db.prepare(
    'INSERT INTO trips (started_at, ended_at, miles, notes) VALUES (?, ?, ?, ?)'
  );
  const result = stmt.run(startedAt, endedAt, miles, notes);
  return result.lastInsertRowid;
}

function getMilesInRangeSync(startDate, endDate) {
  const stmt = db.prepare(`
    SELECT COALESCE(SUM(miles), 0) as total
    FROM trips
    WHERE date(ended_at) >= date(?) AND date(ended_at) <= date(?)
  `);
  const row = stmt.get(startDate, endDate);
  return row.total;
}

function getSettingSync(key) {
  const stmt = db.prepare('SELECT value FROM settings WHERE key = ?');
  const row = stmt.get(key);
  return row ? row.value : null;
}

function setSettingSync(key, value) {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  stmt.run(key, value);
}

async function getTrips(limit = 100) {
  return getTripsSync(limit);
}

async function addTrip(startedAt, endedAt, miles, notes = '') {
  return addTripSync(startedAt, endedAt, miles, notes);
}

async function getMilesInRange(startDate, endDate) {
  return getMilesInRangeSync(startDate, endDate);
}

async function getSetting(key) {
  return getSettingSync(key);
}

async function setSetting(key, value) {
  setSettingSync(key, value);
}

module.exports = {
  db,
  getTrips,
  addTrip,
  getMilesInRange,
  getSetting,
  setSetting,
};

// Use Turso on Vercel (TURSO_DATABASE_URL set), SQLite locally
const db = process.env.TURSO_DATABASE_URL
  ? require('./db-turso')
  : require('./db-sqlite');

module.exports = db;

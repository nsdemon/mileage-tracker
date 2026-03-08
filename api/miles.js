const { getMilesInRange } = require('../db');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).end();

  const { start, end } = req.query || {};
  if (!start || !end) {
    return res.status(400).json({ error: 'start and end date (YYYY-MM-DD) required' });
  }
  try {
    const miles = await getMilesInRange(start, end);
    return res.status(200).json({ start, end, miles });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};

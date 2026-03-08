const { getSetting, setSetting } = require('../../db');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    try {
      const value = await getSetting('last_oil_change');
      return res.status(200).json({ last_oil_change: value });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  if (req.method === 'PUT') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { date } = body;
    if (!date) return res.status(400).json({ error: 'date (YYYY-MM-DD) required' });
    try {
      await setSetting('last_oil_change', date);
      return res.status(200).json({ last_oil_change: date });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).end();
};

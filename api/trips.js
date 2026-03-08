const { getTrips, addTrip } = require('../db');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    try {
      const limit = Math.min(parseInt(req.query?.limit, 10) || 100, 500);
      const trips = await getTrips(limit);
      return res.status(200).json(trips);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { started_at, ended_at, miles, notes } = body;
    if (!started_at || !ended_at || miles == null) {
      return res.status(400).json({ error: 'started_at, ended_at, and miles required' });
    }
    try {
      const id = await addTrip(started_at, ended_at, parseFloat(miles), notes || '');
      return res.status(201).json({ id });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).end();
};

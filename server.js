require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { getTrips, addTrip, getMilesInRange, getSetting, setSetting } = require('./db');
const { startScheduledJobs } = require('./cron');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API: list trips
app.get('/api/trips', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
    const trips = await getTrips(limit);
    res.json(trips);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API: add trip
app.post('/api/trips', async (req, res) => {
  const { started_at, ended_at, miles, notes } = req.body;
  if (!started_at || !ended_at || miles == null) {
    return res.status(400).json({ error: 'started_at, ended_at, and miles required' });
  }
  try {
    const id = await addTrip(started_at, ended_at, parseFloat(miles), notes || '');
    res.status(201).json({ id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API: mileage in date range
app.get('/api/miles', async (req, res) => {
  const { start, end } = req.query;
  if (!start || !end) {
    return res.status(400).json({ error: 'start and end date (YYYY-MM-DD) required' });
  }
  try {
    const total = await getMilesInRange(start, end);
    res.json({ start, end, miles: total });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API: get/set last oil change date
app.get('/api/settings/last_oil_change', async (req, res) => {
  try {
    const value = await getSetting('last_oil_change');
    res.json({ last_oil_change: value });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/settings/last_oil_change', async (req, res) => {
  const { date } = req.body; // YYYY-MM-DD
  if (!date) return res.status(400).json({ error: 'date (YYYY-MM-DD) required' });
  try {
    await setSetting('last_oil_change', date);
    res.json({ last_oil_change: date });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

startScheduledJobs();

app.listen(PORT, () => {
  console.log(`Mileage Tracker running at http://localhost:${PORT}`);
  console.log('Open in your phone browser (HTTPS or localhost) for GPS tracking.');
});

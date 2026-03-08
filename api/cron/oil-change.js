const { getSetting, setSetting } = require('../../db');
const { sendOilChangeReminder } = require('../../email');

function checkCronSecret(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const auth = req.headers?.authorization;
  const bearer = auth && auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const querySecret = req.query?.secret;
  return bearer === secret || querySecret === secret;
}

async function isOilChangeDue() {
  const last = await getSetting('last_oil_change');
  if (!last) return true;
  const d = new Date(last);
  d.setMonth(d.getMonth() + 4);
  return new Date() >= d;
}

async function shouldSendOilChangeReminder() {
  if (!(await isOilChangeDue())) return false;
  const lastSent = await getSetting('last_oil_change_reminder_sent');
  if (!lastSent) return true;
  const sent = new Date(lastSent);
  sent.setDate(sent.getDate() + 30);
  return new Date() >= sent;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  if (!checkCronSecret(req)) return res.status(401).json({ error: 'Unauthorized' });

  try {
    if (!(await shouldSendOilChangeReminder())) {
      return res.status(200).json({ ok: true, skipped: true, message: 'Not due yet' });
    }
    await sendOilChangeReminder();
    await setSetting('last_oil_change_reminder_sent', new Date().toISOString().slice(0, 10));
    return res.status(200).json({ ok: true, message: 'Oil change reminder sent' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
};

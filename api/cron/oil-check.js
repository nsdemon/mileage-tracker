const { sendOilCheckReminder } = require('../../email');

function checkCronSecret(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const auth = req.headers?.authorization;
  const bearer = auth && auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const querySecret = req.query?.secret;
  return bearer === secret || querySecret === secret;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  if (!checkCronSecret(req)) return res.status(401).json({ error: 'Unauthorized' });

  try {
    await sendOilCheckReminder();
    return res.status(200).json({ ok: true, message: 'Oil check reminder sent' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
};

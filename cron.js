const cron = require('node-cron');
const { getSetting, setSetting } = require('./db');
const {
  sendWeeklySummary,
  sendOilCheckReminder,
  sendOilChangeReminder,
} = require('./email');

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
  return new Date() >= sent; // at most once per 30 days
}

function startScheduledJobs() {
  // Weekly mileage summary: Sunday at 9:00 AM
  cron.schedule('0 9 * * 0', () => {
    console.log('Running weekly summary job');
    sendWeeklySummary();
  });

  // Oil check reminder: Saturday at 8:00 AM
  cron.schedule('0 8 * * 6', () => {
    console.log('Running oil check reminder job');
    sendOilCheckReminder();
  });

  // Oil change reminder: daily 8:05 AM, only if 4+ months since last change, at most once per 30 days
  cron.schedule('5 8 * * *', async () => {
    if (!(await shouldSendOilChangeReminder())) return;
    console.log('Running oil change reminder job');
    await sendOilChangeReminder();
    await setSetting('last_oil_change_reminder_sent', new Date().toISOString().slice(0, 10));
  });

  console.log('Scheduled jobs: weekly summary (Sun 9am), oil check (Sat 8am), oil change check (daily 8:05am)');
}

module.exports = { startScheduledJobs, isOilChangeDue };

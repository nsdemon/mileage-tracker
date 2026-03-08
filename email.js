const nodemailer = require('nodemailer');
const { getMilesInRange, getSetting } = require('./db');

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const secure = process.env.SMTP_SECURE === 'true';

  if (!host || !user || !pass) {
    console.warn('Email not configured (SMTP_HOST, SMTP_USER, SMTP_PASS). Skipping emails.');
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

function getToEmail() {
  return process.env.EMAIL_TO || process.env.SMTP_USER;
}

async function sendMail(subject, text, html) {
  const transport = getTransporter();
  if (!transport) return;

  const to = getToEmail();
  try {
    await transport.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject,
      text: text || undefined,
      html: html || undefined,
    });
    console.log('Email sent:', subject);
  } catch (err) {
    console.error('Email error:', err.message);
  }
}

function getLastWeekRange() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 7);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

async function sendWeeklySummary() {
  const { start, end } = getLastWeekRange();
  const miles = await getMilesInRange(start, end);
  const subject = `Mileage Tracker – Weekly Summary (${start} to ${end})`;
  const text = `Your driving summary:\n\nPeriod: ${start} to ${end}\nTotal miles: ${miles.toFixed(2)}`;
  const html = `
    <h2>Weekly Mileage Summary</h2>
    <p><strong>Period:</strong> ${start} to ${end}</p>
    <p><strong>Total miles:</strong> ${miles.toFixed(2)}</p>
  `;
  await sendMail(subject, text, html);
}

async function sendOilCheckReminder() {
  const subject = 'Mileage Tracker – Weekly Oil Check Reminder';
  const text = 'Reminder: please check your oil level this weekend.';
  const html = '<h2>Oil Check Reminder</h2><p>Please check your oil level this weekend.</p>';
  await sendMail(subject, text, html);
}

async function sendOilChangeReminder() {
  const lastChange = await getSetting('last_oil_change');
  const subject = 'Mileage Tracker – Oil Change Due (Every 4 Months)';
  const text = `Reminder: it has been about 4 months since your last oil change (${lastChange || 'unknown'}). Consider scheduling an oil change.`;
  const html = `
    <h2>Oil Change Reminder</h2>
    <p>It has been about 4 months since your last oil change (${lastChange || 'unknown'}).</p>
    <p>Consider scheduling an oil change soon.</p>
  `;
  await sendMail(subject, text, html);
}

module.exports = {
  sendMail,
  sendWeeklySummary,
  sendOilCheckReminder,
  sendOilChangeReminder,
  getTransporter,
};

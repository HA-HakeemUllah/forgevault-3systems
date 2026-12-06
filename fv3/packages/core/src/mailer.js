import nodemailer from 'nodemailer';
import { db } from './db';
import { CONFIG } from './config';

let transporter; // undefined = not created yet, null = no SMTP configured

function getTransport() {
  if (transporter !== undefined) return transporter;
  if (!process.env.SMTP_HOST) return (transporter = null);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transporter;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function toHtml(text) {
  const body = esc(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#4F46E5">$1</a>')
    .replace(/\n/g, '<br>');
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f172a;max-width:560px">${body}</div>`;
}

// Never throws: a failed email must not break checkout or approvals. Every attempt is recorded in EmailLog.
// Returns { status: 'SENT' | 'LOGGED' | 'FAILED', error }  (LOGGED = no SMTP configured, text only printed in the terminal).
export async function sendMail({ to, subject, text, kind = 'general' }) {
  let status = 'SENT';
  let error = null;
  try {
    const t = getTransport();
    if (t) {
      await t.sendMail({
        from: process.env.MAIL_FROM || `${CONFIG.appName} <no-reply@localhost>`,
        to, subject, text, html: toHtml(text),
      });
    } else {
      status = 'LOGGED';
      console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${text}\n`);
    }
  } catch (e) {
    status = 'FAILED';
    error = String(e.message || e).slice(0, 300);
    console.error('[mail] failed:', error);
  }
  try {
    await db.emailLog.create({ data: { to, subject, kind, status, error } });
  } catch {
    /* logging must never break the caller */
  }
  return { status, error };
}

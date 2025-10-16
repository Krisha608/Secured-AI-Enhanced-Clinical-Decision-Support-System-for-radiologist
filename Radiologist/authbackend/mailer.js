// mailer.js
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

const outboxPath = path.join(__dirname, "data", "last-email.json");

function getTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null; // fallback to file+console
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendVerifyEmail(to, link) {
  return sendGenericEmail(to, "Verify your email", {
    text: `Click to verify your account: ${link}`,
    html: `<p>Click to verify your account:</p><p><a href="${link}">${link}</a></p>`,
  });
}

// 🔑 New function for password resets
async function sendPasswordResetEmail(to, link) {
  return sendGenericEmail(to, "Reset your password", {
    text: `You requested a password reset. This link is valid for 15 minutes:\n${link}\n\nIf you did not request this, ignore this email.`,
    html: `<p>You requested a password reset. This link is valid for 15 minutes:</p>
           <p><a href="${link}">${link}</a></p>
           <p>If you did not request this, ignore this email.</p>`,
  });
}

// Shared helper
async function sendGenericEmail(to, subject, { text, html }) {
  const transport = getTransport();
  const payload = {
    from: process.env.MAIL_FROM || '"Radiology App" <no-reply@radiologyapp>',
    to,
    subject,
    text,
    html,
  };

  // Save a copy for debugging/evidence
  try {
    const dir = path.dirname(outboxPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      outboxPath,
      JSON.stringify({ when: new Date().toISOString(), ...payload }, null, 2)
    );
  } catch {}

  if (!transport) {
    console.log("[MAIL] (no SMTP configured) Would send:", payload);
    return { ok: true, mode: "file+console" };
  }
  await transport.sendMail(payload);
  return { ok: true, mode: "smtp" };
}

module.exports = { sendVerifyEmail, sendPasswordResetEmail };

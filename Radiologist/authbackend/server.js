// server.js — persistent users + audit logging + log APIs
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");

// --- App ---
const app = express();
const PORT = 6060;
const SECRET_KEY = process.env.JWT_SECRET || "supersecret"; // TODO: set JWT_SECRET in env

// --- Login lockout policy ---
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// Track login attempts per username (in-memory)
const loginAttempts = Object.create(null); // { [username]: { count: number, lockUntil: number } }

// --- Audit logger ---
const { logEvent, readLogs, verifyChain } = require("./logger");

// app.use(cors());
const allowed = ["http://localhost:3899", "http://192.168.56.1:3899"];
app.use(cors({ origin: function(origin, cb) {
    if(!origin) return cb(null, true); // allow non-browser clients like curl/Postman
    if(allowed.indexOf(origin) !== -1) return cb(null, true);
    return cb(new Error("CORS blocked"), false);
}, credentials: true }));
//uv changessssss

app.use(express.json());

// ==========================
// PERSISTENT USERS STORAGE
// ==========================
const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const usersPath = path.join(DATA_DIR, "users.json");

function loadUsers() {
  if (fs.existsSync(usersPath)) {
    try {
      const raw = fs.readFileSync(usersPath, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  const bootstrap = [
    {
      username: "admin",
      password: bcrypt.hashSync("admin123", 10),
      role: "admin",
      firstName: "System",
      lastName: "Admin",
      email: "admin@example.com",
    },
  ];
  fs.writeFileSync(usersPath, JSON.stringify(bootstrap, null, 2));
  return bootstrap;
}

function saveUsers(usersArr) {
  fs.writeFileSync(usersPath, JSON.stringify(usersArr, null, 2));
}

let users = loadUsers();

function validatePassword(password) {
  // Example policy: at least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
  const policy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

  return policy.test(password);
}

// ==========================
// 2FA SECRETS FILE
// ==========================
const secretsPath = path.join(__dirname, "2fa-secrets.json");
let userSecrets = fs.existsSync(secretsPath)
  ? JSON.parse(fs.readFileSync(secretsPath, "utf-8"))
  : {};
function saveSecrets() {
  fs.writeFileSync(secretsPath, JSON.stringify(userSecrets, null, 2));
}

// ==========================
// AUTH MIDDLEWARE
// ==========================
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing or malformed token" });
  }
  const token = authHeader.split(" ")[1];
  if (!token || token.split(".").length !== 3) {
    return res.status(401).json({ message: "Malformed token" });
  }
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
}

// ==========================
// ROUTES
// ==========================

// AUTH LOGIN
// app.post("/auth/login", (req, res) => {
//   const { username, password, token } = req.body;
//   const user = users.find((u) => u.username === username);

//   if (!user || !bcrypt.compareSync(password, user.password)) {
//     logEvent("login_failed", username || "unknown", { reason: "invalid_credentials" });
//     return res.status(401).json({ message: "Invalid credentials" });
//   }

//   const secret = userSecrets[username];
//   if (secret) {
//     if (!token) {
//       logEvent("login_2fa_required", username);
//       return res.status(400).json({ message: "2FA code required" });
//     }
//     if (typeof token !== "string" || token.length !== 6) {
//       logEvent("login_failed_2fa_format", username);
//       return res.status(400).json({ message: "Invalid 2FA format" });
//     }
//     const verified = speakeasy.totp.verify({
//       secret,
//       encoding: "base32",
//       token,
//       step: 30,
//       window: 0,
//     });
//     if (!verified) {
//       logEvent("login_failed_2fa_invalid", username);
//       return res.status(401).json({ message: "Invalid 2FA code" });
//     }
//   }

//   // NEW: block unverified accounts
//   if (user.emailVerified !== true) {
//     logEvent("login_blocked_unverified", username);
//     return res.status(403).json({
//       message: "Email not verified. Please check your inbox or ask admin to resend."
//     });
//   }

//   const jwtToken = jwt.sign(
//     { username: user.username, role: user.role },
//     SECRET_KEY,
//     { expiresIn: "1h" }
//   );

//   logEvent("login_success", username);
//   res.json({ token: jwtToken });
// });

app.post("/auth/login", (req, res) => {
  const { username, password, token } = req.body;
  const key = (username || "unknown").toLowerCase(); // track attempts by the provided username
  const now = Date.now();

  // init tracker for this username
  if (!loginAttempts[key]) {
    loginAttempts[key] = { count: 0, lockUntil: 0 };
  }

  // 1) hard block if still locked
  const { count, lockUntil } = loginAttempts[key];
  if (lockUntil && now < lockUntil) {
    logEvent("login_locked", key, { until: new Date(lockUntil).toISOString() });
    return res.status(403).json({
      message: `Account locked due to too many failed login attempts. Try again after ${new Date(lockUntil).toLocaleTimeString()}.`
    });
  }

  // 2) verify username/password
  const user = users.find((u) => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    // bump attempts
    loginAttempts[key].count = count + 1;
    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - loginAttempts[key].count);

    logEvent("login_failed", key, {
      reason: "invalid_credentials",
      attempt: loginAttempts[key].count,
      remaining
    });

    // lock if threshold reached
    if (loginAttempts[key].count >= MAX_FAILED_ATTEMPTS) {
      loginAttempts[key].lockUntil = now + LOCKOUT_DURATION_MS;
      logEvent("login_lockout_triggered", key, {
        until: new Date(loginAttempts[key].lockUntil).toISOString()
      });
      return res.status(403).json({
        message: `Account locked due to too many failed login attempts. Try again after ${new Date(loginAttempts[key].lockUntil).toLocaleTimeString()}.`
      });
    }

    return res.status(401).json({ message: "Invalid credentials" });
  }

  // 3) if user has 2FA, verify it (2FA missing is NOT counted as a failure)
  const secret = userSecrets[username];
  if (secret) {
    if (!token) {
      logEvent("login_2fa_required", username);
      return res.status(400).json({ message: "2FA code required" });
    }

    if (typeof token !== "string" || token.length !== 6) {
      // count as a failure
      loginAttempts[key].count += 1;
      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - loginAttempts[key].count);

      logEvent("login_failed_2fa_format", username, {
        attempt: loginAttempts[key].count,
        remaining
      });

      if (loginAttempts[key].count >= MAX_FAILED_ATTEMPTS) {
        loginAttempts[key].lockUntil = now + LOCKOUT_DURATION_MS;
        logEvent("login_lockout_triggered", username, {
          until: new Date(loginAttempts[key].lockUntil).toISOString()
        });
        return res.status(403).json({
          message: `Account locked due to too many failed login attempts. Try again after ${new Date(loginAttempts[key].lockUntil).toLocaleTimeString()}.`
        });
      }

      return res.status(400).json({ message: "Invalid 2FA format" });
    }

    const verified = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token,
      step: 30,
      window: 0
    });

    if (!verified) {
      // count as a failure
      loginAttempts[key].count += 1;
      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - loginAttempts[key].count);

      logEvent("login_failed_2fa_invalid", username, {
        attempt: loginAttempts[key].count,
        remaining
      });

      if (loginAttempts[key].count >= MAX_FAILED_ATTEMPTS) {
        loginAttempts[key].lockUntil = now + LOCKOUT_DURATION_MS;
        logEvent("login_lockout_triggered", username, {
          until: new Date(loginAttempts[key].lockUntil).toISOString()
        });
        return res.status(403).json({
          message: `Account locked due to too many failed login attempts. Try again after ${new Date(loginAttempts[key].lockUntil).toLocaleTimeString()}.`
        });
      }

      return res.status(401).json({ message: "Invalid 2FA code" });
    }
  }

  // 4) block unverified accounts (your existing rule)
  if (user.role !== "admin" && user.emailVerified !== true) {
    logEvent("login_blocked_unverified", username);
    return res.status(403).json({
      message: "Email not verified. Please check your inbox or ask admin to resend."
    });
  }

  // 5) success → reset attempts
  loginAttempts[key] = { count: 0, lockUntil: 0 };
  logEvent("login_attempts_reset", username);

  const jwtToken = jwt.sign(
    { username: user.username, role: user.role },
    SECRET_KEY,
    { expiresIn: "1h" }
  );

  logEvent("login_success", username);
  return res.json({ token: jwtToken });
});
////////////////////////////////////////////////////////////////////////////////////////////////
// --- Admin: create radiologist
app.post("/api/radiologists", verifyToken, async (req, res) => {
  const { username, password, firstName, lastName, email } = req.body;

  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  if (!username || !password || !firstName || !lastName || !email) {
    return res.status(400).json({ message: "All fields are required." });
  }

  // ✅ enforce password policy
  if (!validatePassword(password)) {
    return res.status(400).json({
      message: "Password must be at least 8 characters long, include uppercase, lowercase, number, and special character."
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ message: "Invalid email format." });

  const exists = users.find((u) => u.username === username);
  if (exists) return res.status(409).json({ message: "User already exists" });

  users.push({
    username,
    password: bcrypt.hashSync(password, 10),
    role: "radiologist",
    firstName,
    lastName,
    email,
    emailVerified: false,
    lastVerifyEmailAt: null
  });

  saveUsers(users);
  logEvent("admin_create_radiologist", req.user.username, { username });

  const token = issueVerifyToken(username);
  const link = `${API_BASE_URL}/auth/verify-email?token=${token}`;
  await sendVerifyEmail(email, link);
  logEvent("admin_verification_email_sent", req.user.username, { username });

  res.status(201).json({ message: "Radiologist added and verification email sent." });
});

// 2FA SETUP (Google Authenticator)
app.get("/api/2fa/setup", verifyToken, (req, res) => {
  const { username } = req.user;

  let secret;
  if (userSecrets[username]) {
    secret = { base32: userSecrets[username] };
  } else {
    const newSecret = speakeasy.generateSecret({
      name: `RadiologySystem (${username})`,
    });
    userSecrets[username] = newSecret.base32;
    saveSecrets();
    secret = newSecret;
  }

  const otpauth_url = `otpauth://totp/RadiologySystem (${username})?secret=${secret.base32}&issuer=RadiologySystem`;
  QRCode.toDataURL(otpauth_url, (err, dataUrl) => {
    if (err) return res.status(500).json({ message: "QR generation failed" });
    logEvent("2fa_setup_viewed", username);
    res.json({ qr: dataUrl });
  });
});

// --- Admin: update a radiologist
app.put("/api/radiologists/:username", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  const { firstName, lastName, email } = req.body;
  const user = users.find((u) => u.username === req.params.username && u.role === "radiologist");
  if (!user) return res.status(404).json({ message: "User not found" });

  if (!firstName || !lastName || !email)
    return res.status(400).json({ message: "All fields are required." });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ message: "Invalid email format." });

  user.firstName = firstName;
  user.lastName = lastName;
  user.email = email;

  saveUsers(users);
  logEvent("admin_update_radiologist", req.user.username, { username: req.params.username });

  res.json({ message: "Radiologist updated successfully." });
});

// --- Self: profile
app.get("/api/profile", verifyToken, (req, res) => {
  const user = users.find((u) => u.username === req.user.username);
  if (!user) return res.status(404).json({ message: "User not found" });

  const { username, email, firstName, lastName, role } = user;
  res.json({ username, email, firstName, lastName, role });
});

// --- Self: update email
app.post("/api/update-email", verifyToken, async (req, res) => {
  const { email } = req.body;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email || !emailRegex.test(email))
    return res.status(400).json({ message: "Invalid email format" });

  const user = users.find((u) => u.username === req.user.username);
  if (!user) return res.status(404).json({ message: "User not found" });

  // Update email and reset verification
  user.email = email;
  user.emailVerified = false;        // force re-verification
  user.lastVerifyEmailAt = null;     // reset timer
  saveUsers(users);

  // Auto-send new verification email
  try {
    const token = issueVerifyToken(user.username);
    const link = `${API_BASE_URL}/auth/verify-email?token=${token}`;
    await sendVerifyEmail(user.email, link);
    logEvent("verification_email_sent", user.username, { email: user.email });
  } catch (err) {
    console.error("Failed to send verification email:", err);
    logEvent("verification_email_failed", user.username, { error: err.message });
  }

  logEvent("radiologist_update_email", req.user.username, { email });
  res.json({ message: "Email updated. Verification required." });
});


// --- Self: change password
app.post("/api/change-password", verifyToken, (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (req.user.role !== "radiologist")
    return res.status(403).json({ message: "Radiologists only" });

  const user = users.find((u) => u.username === req.user.username);
  if (!user || !bcrypt.compareSync(currentPassword, user.password)) {
    logEvent("radiologist_change_password_failed", req.user.username);
    return res.status(401).json({ message: "Current password is incorrect." });
  }

  // ✅ enforce password policy
  if (!validatePassword(newPassword)) {
    return res.status(400).json({
      message: "Password must be at least 8 characters long, include uppercase, lowercase, number, and special character."
    });
  }

  user.password = bcrypt.hashSync(newPassword, 10);
  saveUsers(users);
  logEvent("radiologist_change_password", req.user.username);

  res.json({ message: "Password updated successfully." });
});

// --- Admin: list radiologists
app.get("/api/radiologists", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  const radiologists = users
    .filter((u) => u.role === "radiologist")
    .map((u) => ({
      username: u.username,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
    }));

  res.json(radiologists);
});

// --- Admin: create radiologist
app.post("/api/radiologists", verifyToken, async (req, res) => {
  const { username, password, firstName, lastName, email } = req.body;

  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  if (!username || !password || !firstName || !lastName || !email) {
    return res.status(400).json({ message: "All fields are required." });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ message: "Invalid email format." });

  const exists = users.find((u) => u.username === username);
  if (exists) return res.status(409).json({ message: "User already exists" });

  users.push({
    username,
    password: bcrypt.hashSync(password, 10),
    role: "radiologist",
    firstName,
    lastName,
    email,
    emailVerified: false,
    lastVerifyEmailAt: null
  });

  saveUsers(users);
  logEvent("admin_create_radiologist", req.user.username, { username });

  // NEW: auto-send verification email
  const token = issueVerifyToken(username);
  const link = `${API_BASE_URL}/auth/verify-email?token=${token}`;
  await sendVerifyEmail(email, link);
  logEvent("admin_verification_email_sent", req.user.username, { username });

  res.status(201).json({ message: "Radiologist added and verification email sent." });

});

// --- Admin: delete radiologist
app.delete("/api/radiologists/:username", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  const before = users.length;
  users = users.filter((u) => !(u.username === req.params.username && u.role === "radiologist"));

  if (userSecrets[req.params.username]) {
    delete userSecrets[req.params.username];
    saveSecrets();
  }

  if (users.length === before) return res.status(404).json({ message: "User not found" });

  saveUsers(users);
  logEvent("admin_delete_radiologist", req.user.username, { username: req.params.username });

  res.json({ message: "Deleted." });
});


// GET /api/logs?event=&username=&since=&until=&offset=0&limit=200
app.get("/api/logs", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  const { event, username, since, until } = req.query;
  const offset = Number(req.query.offset || 0);
  const limit = Math.min(Number(req.query.limit || 200), 1000);

  // record admin access to logs
  logEvent("admin_log_access", req.user.username, { query: { event, username, since, until, offset, limit } });
  const entries = readLogs({ event, username, since, until, offset, limit });
  res.json({ entries });
});

// GET /api/logs/verify
app.get("/api/logs/verify", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });
  // record admin verify action
  logEvent("admin_log_verify", req.user.username);
  const result = verifyChain();
  res.json(result);
});

// ==========================
// EMAIL CONFIRMATION (ADD-ONLY)
// ==========================
const crypto = require("crypto");
const { sendVerifyEmail, sendPasswordResetEmail } = require("./mailer");
const VERIFY_TTL_MIN = Number(process.env.VERIFY_TTL_MIN || 30);
const RESEND_WINDOW_SEC = Number(process.env.RESEND_WINDOW_SEC || 300);
const API_BASE_URL = process.env.API_BASE_URL || `http://localhost:${PORT}`;
const APP_BASE_URL = process.env.APP_BASE_URL || "http://localhost:3899";

function apiUrl(p) { return `${API_BASE_URL}${p}`; }
function appUrl(p) { return `${APP_BASE_URL}${p}`; }

// File-backed verify tokens
const verifyDir = path.join(__dirname, "data");
const verifyPath = path.join(verifyDir, "verify-tokens.json");

function loadVerifyTokens() {
  try {
    if (fs.existsSync(verifyPath)) {
      const arr = JSON.parse(fs.readFileSync(verifyPath, "utf-8"));
      if (Array.isArray(arr)) return arr;
    }
  } catch {}
  return [];
}
function saveVerifyTokens(arr) {
  if (!fs.existsSync(verifyDir)) fs.mkdirSync(verifyDir, { recursive: true });
  fs.writeFileSync(verifyPath, JSON.stringify(arr, null, 2));
}
function issueVerifyToken(username) {
  const tokens = loadVerifyTokens();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + VERIFY_TTL_MIN * 60 * 1000;
  tokens.push({ token, username, expiresAt, used: false, createdAt: Date.now() });
  saveVerifyTokens(tokens);
  return token;
}
function consumeVerifyToken(rawToken) {
  const tokens = loadVerifyTokens();
  const idx = tokens.findIndex(t => t.token === rawToken);
  if (idx === -1) return { ok: false, reason: "invalid" };
  const rec = tokens[idx];
  if (rec.used) return { ok: false, reason: "used" };
  if (rec.expiresAt < Date.now()) return { ok: false, reason: "expired" };
  rec.used = true;
  tokens[idx] = rec;
  saveVerifyTokens(tokens);
  return { ok: true, username: rec.username };
}

// SELF: request a (re)send verification email
app.post("/auth/request-verification", verifyToken, async (req, res) => {
  const me = users.find(u => u.username === req.user.username);
  if (!me) return res.status(404).json({ message: "User not found" });

  const now = Date.now();
  const last = me.lastVerifyEmailAt ? new Date(me.lastVerifyEmailAt).getTime() : 0;
  if (last && (now - last) < RESEND_WINDOW_SEC * 1000) {
    logEvent("verification_email_rate_limited", me.username);
    return res.status(429).json({ message: "Too many requests. Try again later." });
  }

  if (!me.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(me.email)) {
    return res.status(400).json({ message: "Set a valid email in your profile first." });
  }

  // Invalidate any outstanding tokens for this user
  const tokens = loadVerifyTokens().map(t => (t.username === me.username && !t.used) ? { ...t, used: true } : t);
  saveVerifyTokens(tokens);

  const token = issueVerifyToken(me.username);
  const link = apiUrl(`/auth/verify-email?token=${token}`);
  await sendVerifyEmail(me.email, link);

  me.lastVerifyEmailAt = new Date().toISOString();
  if (typeof me.emailVerified !== "boolean") me.emailVerified = false;
  saveUsers(users);

  logEvent("verification_email_sent", me.username, { email: me.email });
  res.json({ message: "Verification email sent." });
});

// ADMIN: send/force verification email to a radiologist
app.post("/api/radiologists/:username/send-verification", verifyToken, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admins only" });

  const target = users.find(u => u.username === req.params.username && u.role === "radiologist");
  if (!target) return res.status(404).json({ message: "User not found" });
  if (!target.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.email)) {
    return res.status(400).json({ message: "User has no valid email." });
  }

  // Invalidate previous tokens
  const tokens = loadVerifyTokens().map(t => (t.username === target.username && !t.used) ? { ...t, used: true } : t);
  saveVerifyTokens(tokens);

  const token = issueVerifyToken(target.username);
  const link = apiUrl(`/auth/verify-email?token=${token}`);
  await sendVerifyEmail(target.email, link);

  target.lastVerifyEmailAt = new Date().toISOString();
  if (typeof target.emailVerified !== "boolean") target.emailVerified = false;
  saveUsers(users);

  logEvent("admin_verification_email_sent", req.user.username, { username: target.username });
  res.json({ message: "Verification email sent to user." });
});

// PUBLIC: verify link
// PUBLIC: verify link (idempotent)
app.get("/auth/verify-email", (req, res) => {
  const { token } = req.query;
  if (!token || typeof token !== "string") {
    return res.status(400).json({ message: "Token required" });
  }

  const tokens = loadVerifyTokens();
  const idx = tokens.findIndex(t => t.token === token);
  if (idx === -1) {
    logEvent("email_verify_failed", "unknown", { reason: "invalid" });
    return res.status(400).json({ message: "Verification failed: invalid" });
  }

  const rec = tokens[idx];
  const user = users.find(u => u.username === rec.username);
  if (!user) {
    return res.status(400).json({ message: "User not found" });
  }

  if (rec.expiresAt < Date.now()) {
    logEvent("email_verify_failed", rec.username, { reason: "expired" });
    return res.status(400).json({ message: "Verification failed: expired" });
  }

  if (rec.used) {
    if (user.emailVerified === true) {
      // already verified → treat as success
      return res.redirect(appUrl("/verified-success"));
    }
    return res.status(400).json({ message: "Verification failed: used" });
  }

  // success: verify and mark token used
  user.emailVerified = true;
  saveUsers(users);
  tokens[idx] = { ...rec, used: true };
  saveVerifyTokens(tokens);

  logEvent("email_verified", user.username, { email: user.email });
  return res.redirect(appUrl("/verified-success"));
});


// ==========================
// PASSWORD RESET (FILE-BACKED TOKENS)  **ADDED**
// ==========================
const RESET_TTL_MIN = Number(process.env.RESET_TTL_MIN || 15); // default 15 minutes
const resetDir = path.join(__dirname, "data");
const resetPath = path.join(resetDir, "reset-tokens.json");

function loadResetTokens() {
  try {
    if (fs.existsSync(resetPath)) {
      const arr = JSON.parse(fs.readFileSync(resetPath, "utf-8"));
      if (Array.isArray(arr)) return arr;
    }
  } catch {}
  return [];
}
function saveResetTokens(arr) {
  if (!fs.existsSync(resetDir)) fs.mkdirSync(resetDir, { recursive: true });
  fs.writeFileSync(resetPath, JSON.stringify(arr, null, 2));
}
function sha256(s) {
  return crypto.createHash("sha256").update(s).digest("hex");
}
function issueResetToken(username) {
  const tokens = loadResetTokens();

  // Invalidate any outstanding tokens for this user (single active token policy)
  const cleaned = tokens.map(t =>
    t.username === username && !t.used ? { ...t, used: true } : t
  );

  const raw = crypto.randomBytes(32).toString("hex");
  const rec = {
    tokenHash: sha256(raw),
    username,
    expiresAt: Date.now() + RESET_TTL_MIN * 60 * 1000,
    used: false,
    createdAt: Date.now(),
  };

  cleaned.push(rec);
  saveResetTokens(cleaned);
  return raw; // raw goes into email link
}
function consumeResetToken(rawToken) {
  const tokens = loadResetTokens();
  const h = sha256(rawToken);
  const idx = tokens.findIndex(t => t.tokenHash === h);
  if (idx === -1) return { ok: false, reason: "invalid" };

  const rec = tokens[idx];
  if (rec.used) return { ok: false, reason: "used" };
  if (rec.expiresAt < Date.now()) return { ok: false, reason: "expired" };

  tokens[idx] = { ...rec, used: true };
  saveResetTokens(tokens);
  return { ok: true, username: rec.username };
}

// Helpers + generic messages for reset
const PW_GENERIC_OK = { message: "If that account exists, we'll send a reset link shortly." };
function resetAppLink(rawToken) {
  return appUrl(`/reset-password?token=${rawToken}`);
}

const commonPasswords = ["Password123!", "Admin123!", "Qwerty123!"];

function validatePassword(password) {
  const policy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

  if (!policy.test(password)) return false;
  if (commonPasswords.includes(password)) return false;

  return true;
}

// POST /auth/forgot-password  **ADDED**
// Body: { email?: string, username?: string }
app.post("/auth/forgot-password", async (req, res) => {
  try {
    const { email, username } = req.body || {};

    // Find by email or username (do not leak which matched)
    let user = null;
    if (email && typeof email === "string") {
      user = users.find(u => (u.email || "").toLowerCase().trim() === email.toLowerCase().trim());
    } else if (username && typeof username === "string") {
      user = users.find(u => u.username === username);
    }

    if (!user) {
      logEvent("password_reset_requested", "unknown", { by: email || username || "unknown" });
      return res.status(200).json(PW_GENERIC_OK);
    }

    // Optional resend window (default 5 minutes)
    const WINDOW_MS = Number(process.env.RESET_RESEND_WINDOW_SEC || 300) * 1000;
    const now = Date.now();
    const last = user.lastResetEmailAt ? new Date(user.lastResetEmailAt).getTime() : 0;
    if (last && now - last < WINDOW_MS) {
      logEvent("password_reset_rate_limited", user.username);
      return res.status(200).json(PW_GENERIC_OK);
    }

    // Issue and send
    const raw = issueResetToken(user.username);
    const link = resetAppLink(raw);

    try {
      await sendPasswordResetEmail(user.email, link);
      user.lastResetEmailAt = new Date().toISOString();
      saveUsers(users);
      logEvent("password_reset_email_sent", user.username, { email: user.email });
    } catch (e) {
      console.error("[MAIL] Reset send failed:", e.message);
      logEvent("password_reset_email_failed", user.username, { error: e.message });
      // Still generic OK
    }

    return res.status(200).json(PW_GENERIC_OK);
  } catch (err) {
    console.error("[forgot-password] Error:", err);
    return res.status(200).json(PW_GENERIC_OK);
  }
});

// POST /auth/reset-password  **ADDED**
// Body: { token: string, newPassword: string }
app.post("/auth/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || typeof token !== "string" || !newPassword || typeof newPassword !== "string") {
      return res.status(400).json({ message: "Invalid request." });
    }

    if (newPassword.length < 10) {
      return res.status(400).json({ message: "Password must be at least 10 characters." });
    }

    const result = consumeResetToken(token);
    if (!result.ok) {
      logEvent("password_reset_token_invalid", "unknown", { reason: result.reason });
      return res.status(400).json({ message: "Invalid or expired token." });
    }

    const user = users.find(u => u.username === result.username);
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token." });
    }

    user.password = bcrypt.hashSync(newPassword, 10);
    user.passwordChangedAt = new Date().toISOString();
    saveUsers(users);

    logEvent("password_reset_success", user.username);
    return res.status(200).json({ message: "Password has been reset successfully." });
  } catch (err) {
    console.error("[reset-password] Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// ==========================
// START SERVER
// ==========================
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});


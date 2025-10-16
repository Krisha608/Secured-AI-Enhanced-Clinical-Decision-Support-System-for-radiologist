// logger.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// === Paths ===
const LOG_DIR = path.join(__dirname, "..", "logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
const LOG_FILE = path.join(LOG_DIR, "audit.log");

// === Secret (must match Python/other producers & verifiers) ===
const SECRET_KEY = process.env.AUDIT_SECRET || "change-me";

// === Chain state (resumed at startup) ===
let prevHash = "";

/**
 * Stable JSON stringify (keys sorted, no extra whitespace).
 * Ensures consistent hashing across platforms (Node/Python).
 */
function stableStringify(obj) {
  return JSON.stringify(obj, Object.keys(obj).sort());
}

/** Canonical chain hash: SHA256(prevHash + stableStringify(base)) */
function computeHash(prev, entryWithoutChainFields) {
  const s = stableStringify(entryWithoutChainFields);
  return crypto.createHash("sha256").update(prev + s).digest("hex");
}

/** HMAC over entryHash for tamper detection */
function signHash(hash) {
  return crypto.createHmac("sha256", SECRET_KEY).update(hash).digest("hex");
}

/** On startup, load the last entryHash (if any) to resume the chain */
(function bootstrapPrevHash() {
  if (!fs.existsSync(LOG_FILE)) return;
  try {
    const raw = fs.readFileSync(LOG_FILE, "utf-8").trim();
    if (!raw) return;
    const lines = raw.split("\n").filter(Boolean);
    const last = JSON.parse(lines[lines.length - 1]);
    if (last && last.entryHash) prevHash = last.entryHash;
  } catch {
    prevHash = "";
  }
})();

/**
 * Append a new log entry.
 * @param {string} eventType - e.g., "login_success"
 * @param {string} username  - e.g., "alice"
 * @param {object} details   - JSON-serializable details
 */
function logEvent(eventType, username, details = {}) {
  const timestamp = new Date().toISOString();

  // base entry WITHOUT chain fields, canonical order
  const base = { timestamp, event: eventType, username, details };

  const entryHash = computeHash(prevHash, base);
  const signature = signHash(entryHash);

  const entry = { ...base, prevHash, entryHash, signature };
  fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + "\n");

  prevHash = entryHash;
}

/**
 * Read logs from file with optional filters and pagination.
 * @param {object} opts
 * @param {string=} opts.event
 * @param {string=} opts.username
 * @param {string|Date=} opts.since - ISO timestamp
 * @param {string|Date=} opts.until - ISO timestamp
 * @param {number=} opts.offset
 * @param {number=} opts.limit
 * @returns {Array<object>}
 */
function readLogs({ event, username, since, until, offset = 0, limit = 200 } = {}) {
  if (!fs.existsSync(LOG_FILE)) return [];

  const sinceTs = since ? new Date(since).getTime() : null;
  const untilTs = until ? new Date(until).getTime() : null;

  const lines = fs.readFileSync(LOG_FILE, "utf-8").trim().split("\n").filter(Boolean);
  const entries = [];
  for (const line of lines) {
    try {
      const obj = JSON.parse(line);
      if (event && obj.event !== event) continue;
      if (username && obj.username !== username) continue;

      const t = Date.parse(obj.timestamp);
      if (Number.isFinite(t)) {
        if (sinceTs && t < sinceTs) continue;
        if (untilTs && t > untilTs) continue;
      }

      entries.push(obj);
    } catch {
      // skip malformed line
    }
  }
  return entries.slice(offset, offset + limit);
}

/**
 * Verify the entire log file.
 * Supports multiple chains by restarting whenever prevHash === "".
 * @returns {{valid: boolean, count?: number, chains?: number, firstInvalidIndex?: number, reason?: string}}
 */
function verifyChain() {
  if (!fs.existsSync(LOG_FILE)) return { valid: true, count: 0, chains: 0 };

  const lines = fs.readFileSync(LOG_FILE, "utf-8").trim().split("\n").filter(Boolean);
  let prev = "";
  let chains = 0;

  for (let i = 0; i < lines.length; i++) {
    let obj;
    try {
      obj = JSON.parse(lines[i]);
    } catch {
      return { valid: false, firstInvalidIndex: i, reason: "corrupt_json" };
    }

    const { prevHash: recordedPrev, entryHash, signature, ...base } = obj;

    if (recordedPrev === "") {
      prev = "";
      chains += 1;
    }

    if (recordedPrev !== prev) {
      return { valid: false, firstInvalidIndex: i, reason: "prev_hash_mismatch" };
    }

    const recomputed = computeHash(prev, base);
    if (recomputed !== entryHash) {
      return { valid: false, firstInvalidIndex: i, reason: "entry_hash_mismatch" };
    }

    const expectedSig = signHash(entryHash);
    if (expectedSig !== signature) {
      return { valid: false, firstInvalidIndex: i, reason: "signature_mismatch" };
    }

    prev = entryHash;
  }

  return { valid: true, count: lines.length, chains };
}

module.exports = {
  logEvent,
  readLogs,
  verifyChain,
  LOG_FILE,
  LOG_DIR
};

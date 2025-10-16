// models/verificationToken.js
const mongoose = require("mongoose");

const VerificationTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
  token: { type: String, unique: true, index: true, required: true },
  expiresAt: { type: Date, index: true, required: true },
  used: { type: Boolean, default: false }
}, { timestamps: true });

// Auto-delete rows after expiry (MongoDB TTL index)
VerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("VerificationToken", VerificationTokenSchema);

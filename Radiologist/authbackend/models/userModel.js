// models/userModel.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true, index: true },
  passwordHash: { type: String, required: true },

  emailVerified: { type: Boolean, default: false },
  lastVerifyEmailAt: { type: Date }, // rate-limit resend

  // Forgot password fields
  resetTokenHash: { type: String, default: null, index: true },
  resetTokenExpiresAt: { type: Date, default: null },
  resetTokenUsed: { type: Boolean, default: false },

  // helps invalidate old sessions after password change
  passwordChangedAt: { type: Date },
}, { timestamps: true });

// Helper method to set password & update timestamp
UserSchema.methods.setPassword = async function (plain) {
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(plain, salt);
  this.passwordChangedAt = new Date();
};

module.exports = mongoose.model("User", UserSchema);

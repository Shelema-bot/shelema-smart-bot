const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    telegramId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'moderator', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    token: {
      type: String,
      default: '',
    },
    loginAtET: {
      type: String,
      required: true,
    },
    logoutAtET: {
      type: String,
      default: '',
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Create or refresh an active session record in MongoDB
 */
sessionSchema.statics.createActiveSession = async function ({ telegramId, user, email, token, loginAtET }) {
  const strId = String(telegramId);
  // Invalidate any existing active sessions for this Telegram ID
  await this.updateMany(
    { telegramId: strId, isActive: true },
    { isActive: false, logoutAtET: loginAtET }
  );

  return this.create({
    telegramId: strId,
    userId: user._id,
    email: (email || user.email || '').toLowerCase().trim(),
    role: user.role,
    isActive: true,
    token: token || '',
    loginAtET,
    lastActiveAt: new Date(),
  });
};

/**
 * Invalidate / destroy active session record in MongoDB
 */
sessionSchema.statics.destroyActiveSession = async function (telegramId, logoutAtET) {
  return this.updateMany(
    { telegramId: String(telegramId), isActive: true },
    { isActive: false, logoutAtET: logoutAtET || '' }
  );
};

/**
 * Retrieve current active session for a Telegram ID
 */
sessionSchema.statics.getActiveSession = async function (telegramId) {
  if (!telegramId) return null;
  return this.findOne({ telegramId: String(telegramId), isActive: true }).populate('userId');
};

const Session = mongoose.model('Session', sessionSchema);

module.exports = Session;

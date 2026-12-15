const mongoose = require('mongoose');

/**
 * Stores active and historical Telegram Business account connections established
 * via `business_connection` updates or verified via `getBusinessConnection`.
 */
const businessConnectionSchema = new mongoose.Schema(
  {
    connectionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    ownerTelegramId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    ownerUsername: {
      type: String,
      default: '',
      trim: true,
    },
    ownerFirstName: {
      type: String,
      default: '',
      trim: true,
    },
    ownerLastName: {
      type: String,
      default: '',
      trim: true,
    },
    userChatId: {
      type: String,
      default: '',
      trim: true,
    },
    isEnabled: {
      type: Boolean,
      default: false,
      index: true,
    },
    canReply: {
      type: Boolean,
      default: false,
    },
    rights: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    autoReplyEnabled: {
      type: Boolean,
      default: true,
    },
    allowedChatIds: {
      type: [String],
      default: [],
    },
    blockedChatIds: {
      type: [String],
      default: [],
    },
    connectedAt: {
      type: Date,
      default: Date.now,
    },
    disconnectedAt: {
      type: Date,
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
    totalMessagesReceived: {
      type: Number,
      default: 0,
    },
    totalRepliesSent: {
      type: Number,
      default: 0,
    },
    lastError: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Extract reply permission across both Telegram Bot API 9.0+ (`rights.can_reply`)
 * and legacy (`can_reply`) BusinessConnection payloads.
 */
businessConnectionSchema.statics.extractCanReply = function (connectionObj = {}) {
  if (connectionObj.rights && typeof connectionObj.rights === 'object') {
    if (typeof connectionObj.rights.can_reply === 'boolean') {
      return connectionObj.rights.can_reply;
    }
    if (typeof connectionObj.rights.reply === 'boolean') {
      return connectionObj.rights.reply;
    }
  }
  if (typeof connectionObj.can_reply === 'boolean') {
    return connectionObj.can_reply;
  }
  return false;
};

/**
 * Upsert a BusinessConnection record from a Telegram Bot API BusinessConnection payload.
 */
businessConnectionSchema.statics.upsertFromTelegram = async function (connectionObj) {
  if (!connectionObj || !connectionObj.id || !connectionObj.user?.id) {
    throw new Error('Invalid BusinessConnection payload.');
  }

  const canReply = this.extractCanReply(connectionObj);
  const isEnabled = Boolean(connectionObj.is_enabled);
  const connectedAt = connectionObj.date ? new Date(connectionObj.date * 1000) : new Date();

  const updateDoc = {
    ownerTelegramId: String(connectionObj.user.id),
    ownerUsername: connectionObj.user.username || '',
    ownerFirstName: connectionObj.user.first_name || '',
    ownerLastName: connectionObj.user.last_name || '',
    userChatId: connectionObj.user_chat_id ? String(connectionObj.user_chat_id) : '',
    isEnabled,
    canReply,
    rights: connectionObj.rights || {},
    lastActivityAt: new Date(),
  };

  if (isEnabled) {
    updateDoc.connectedAt = connectedAt;
    updateDoc.disconnectedAt = null;
    updateDoc.lastError = '';
  } else {
    updateDoc.disconnectedAt = new Date();
  }

  return this.findOneAndUpdate(
    { connectionId: String(connectionObj.id) },
    {
      $set: updateDoc,
      $setOnInsert: {
        connectionId: String(connectionObj.id),
        autoReplyEnabled: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
};

const BusinessConnection = mongoose.model('BusinessConnection', businessConnectionSchema);

module.exports = BusinessConnection;

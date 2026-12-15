const mongoose = require('mongoose');

/**
 * Tracks metadata-only per-chat timestamps for Telegram Business grace-period auto-replies.
 * Never stores message content.
 */
const businessChatStateSchema = new mongoose.Schema(
  {
    businessConnectionId: {
      type: String,
      required: true,
      trim: true,
    },
    chatId: {
      type: String,
      required: true,
      trim: true,
    },
    lastOwnerReplyAt: {
      type: Date,
      default: null,
    },
    lastCustomerMessageAt: {
      type: Date,
      default: null,
    },
    pendingMessageId: {
      type: Number,
      default: null,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 30,
    },
  },
  {
    timestamps: false,
  }
);

businessChatStateSchema.index({ businessConnectionId: 1, chatId: 1 }, { unique: true });

const BusinessChatState = mongoose.model('BusinessChatState', businessChatStateSchema);

module.exports = BusinessChatState;

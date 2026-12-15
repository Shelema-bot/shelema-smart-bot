const mongoose = require('mongoose');

/**
 * Metadata-only log for Telegram Business messages.
 * Guarantees idempotent deduplication across restarts and webhook retries
 * WITHOUT storing private message content in logs or audit records.
 */
const businessMessageLogSchema = new mongoose.Schema(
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
    senderId: {
      type: String,
      default: '',
      trim: true,
    },
    telegramMessageId: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: [
        'processing',
        'pending_delay',
        'replied',
        'cancelled_owner_replied',
        'skipped_owner_online',
        'superseded',
        'skipped_own',
        'skipped_bot',
        'skipped_disabled',
        'skipped_no_permission',
        'skipped_unauthorized',
        'skipped_paused',
        'skipped_unsupported',
        'rate_limited',
        'failed',
      ],
      default: 'processing',
    },
    language: {
      type: String,
      default: 'auto',
    },
    replyMessageId: {
      type: Number,
      default: null,
    },
    errorCode: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 30, // Auto-prune metadata after 30 days
    },
  },
  {
    timestamps: false,
  }
);

businessMessageLogSchema.index(
  { businessConnectionId: 1, chatId: 1, telegramMessageId: 1 },
  { unique: true }
);

const BusinessMessageLog = mongoose.model('BusinessMessageLog', businessMessageLogSchema);

module.exports = BusinessMessageLog;

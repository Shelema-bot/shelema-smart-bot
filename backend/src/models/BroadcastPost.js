const mongoose = require('mongoose');

const inlineButtonSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const broadcastPostSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: 'Announcement',
    },
    content: {
      type: String,
      required: [true, 'Broadcast message content is required'],
      trim: true,
    },
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Channel',
      required: false,
    },
    targetChatId: {
      type: String,
      required: [true, 'Target channel or subscriber group is required'],
      trim: true,
    },
    targetLabel: {
      type: String,
      trim: true,
      default: '',
    },
    language: {
      type: String,
      enum: ['en', 'om', 'am', 'all'],
      default: 'en',
    },
    buttons: [inlineButtonSchema],
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'sent', 'failed'],
      default: 'draft',
      index: true,
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    deliveredCount: {
      type: Number,
      default: 0,
    },
    telegramMessageId: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

const BroadcastPost = mongoose.model('BroadcastPost', broadcastPostSchema);

module.exports = BroadcastPost;

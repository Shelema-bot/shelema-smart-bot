const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderRole: {
      type: String,
      enum: ['user', 'admin'],
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    telegramMessageId: {
      type: String,
      default: '',
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    attachments: [
      {
        fileUrl: String,
        fileType: String,
        originalName: String,
      },
    ],
    isRead: {
      type: Boolean,
      default: false,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversation: 1, sentAt: 1 });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;

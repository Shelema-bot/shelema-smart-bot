const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Channel name is required'],
      trim: true,
    },
    chatId: {
      type: String,
      required: [true, 'Channel handle or chat ID is required'],
      trim: true,
    },
    inviteUrl: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: ['official', 'education', 'community', 'football', 'other'],
      default: 'official',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastBroadcastAt: {
      type: Date,
      default: null,
    },
    broadcastCount: {
      type: Number,
      default: 0,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

channelSchema.index({ chatId: 1 }, { unique: true });

const Channel = mongoose.model('Channel', channelSchema);

module.exports = Channel;

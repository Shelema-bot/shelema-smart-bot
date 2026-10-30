const mongoose = require('mongoose');

const aiEducationConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      index: true,
    },
    language: {
      type: String,
      enum: ['en', 'om', 'am'],
      default: 'en',
    },
    messages: [
      {
        role: {
          type: String,
          enum: ['user', 'assistant', 'system'],
          required: true,
        },
        content: {
          type: String,
          required: true,
        },
        sourcesUsed: [
          {
            title: String,
            sourceUrl: String,
            verificationStatus: String,
            provenanceType: String,
          },
        ],
        isGrounded: {
          type: Boolean,
          default: false,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

aiEducationConversationSchema.index({ user: 1, course: 1, updatedAt: -1 });

const AiEducationConversation = mongoose.model('AiEducationConversation', aiEducationConversationSchema);

module.exports = AiEducationConversation;

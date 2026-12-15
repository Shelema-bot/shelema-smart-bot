const mongoose = require('mongoose');
const config = require('../config/env');

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    defaultLanguage: {
      type: String,
      enum: ['en', 'om', 'am'],
      default: config.telegram.defaultLanguage || 'en',
    },
    aiProvider: {
      type: String,
      enum: ['gemini', 'openai'],
      default: config.ai.defaultProvider || 'gemini',
    },
    displayTimezone: {
      type: String,
      default: config.displayTimezone || 'America/New_York',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    businessAutoReply: {
      enabled: {
        type: Boolean,
        default: config.telegram.business?.enabled !== false,
      },
      ownerPresence: {
        type: String,
        enum: ['auto', 'online', 'offline'],
        default: 'auto',
      },
      ownerName: {
        type: String,
        default: config.telegram.business?.ownerName || 'Shelema',
      },
      personality: {
        type: String,
        default:
          config.telegram.business?.personality ||
          'Warm, polite, concise, natural, and helpful personal assistant.',
      },
      customInstructions: {
        type: String,
        default: config.telegram.business?.customInstructions || '',
      },
      cooldownSeconds: {
        type: Number,
        default: 2,
        min: 0,
        max: 300,
      },
      replyDelaySeconds: {
        type: Number,
        default: config.telegram.business?.replyDelaySeconds ?? 60,
        min: 0,
        max: 3600,
      },
      maxRepliesPerMinute: {
        type: Number,
        default: 10,
        min: 1,
        max: 60,
      },
    },
    socialLinks: {
      portfolioUrl: {
        type: String,
        default: config.social.portfolioUrl || 'https://shelema-bot.github.io/portfolio/',
      },
      githubUrl: {
        type: String,
        default: config.social.githubUrl || 'https://github.com/Shelema-bot',
      },
      botRepoUrl: {
        type: String,
        default: 'https://github.com/Shelema-bot/shelema-smart-bot',
      },
      telegramChannelUrl: {
        type: String,
        default: config.social.telegramChannelUrl || 'https://t.me/ijoolleeortodoksii',
      },
      communityUrl: {
        type: String,
        default: 'https://t.me/onlineharamay',
      },
      csExitExamUrl: {
        type: String,
        default: 'https://t.me/Ethiopian_CS_Exit_Exam',
      },
      tiktokUrl: {
        type: String,
        default: config.social.tiktokUrl || '',
      },
      facebookUrl: {
        type: String,
        default: config.social.facebookUrl || '',
      },
      linkedinUrl: {
        type: String,
        default: config.social.linkedinUrl || '',
      },
      youtubeUrl: {
        type: String,
        default: config.social.youtubeUrl || '',
      },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Retrieve or initialize global system settings singleton
 */
systemSettingSchema.statics.getGlobalSettings = async function () {
  let doc = await this.findOne({ key: 'global' });
  if (!doc) {
    doc = await this.create({ key: 'global' });
  }
  return doc;
};

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);

module.exports = SystemSetting;

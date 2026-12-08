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
    footballTimezone: {
      type: String,
      default: config.football.timezone || 'America/New_York',
    },
    footballCacheTtlSeconds: {
      type: Number,
      default: config.football.cacheTtlSeconds || 300,
    },
    footballPollerEnabled: {
      type: Boolean,
      default: config.football.pollerEnabled !== false,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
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

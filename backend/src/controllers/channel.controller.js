const { Markup } = require('telegraf');
const Channel = require('../models/Channel');
const BroadcastPost = require('../models/BroadcastPost');
const User = require('../models/User');
const { getBot } = require('../bot');

const DEFAULT_CHANNELS = [
  {
    name: 'Official Announcements Channel',
    chatId: '@ijoolleeortodoksii',
    inviteUrl: 'https://t.me/ijoolleeortodoksii',
    category: 'official',
    description: 'Primary Telegram broadcast channel for platform updates & news.',
    isActive: true,
  },
  {
    name: 'Haramaya Campus Community',
    chatId: '@onlineharamay',
    inviteUrl: 'https://t.me/onlineharamay',
    category: 'community',
    description: 'Student discussions, Q&A, and campus announcements.',
    isActive: true,
  },
  {
    name: 'Ethiopian CS Exit Exam Hub',
    chatId: '@Ethiopian_CS_Exit_Exam',
    inviteUrl: 'https://t.me/Ethiopian_CS_Exit_Exam',
    category: 'education',
    description: 'Curated Computer Science curricula, notes, and exit exam preparation.',
    isActive: true,
  },
];

/**
 * Ensure default channels are seeded on first access
 */
const ensureDefaultChannels = async () => {
  const count = await Channel.countDocuments();
  if (count === 0) {
    try {
      await Channel.insertMany(DEFAULT_CHANNELS, { ordered: false });
    } catch (e) {
      // Ignore duplicate key races
    }
  }
};

/**
 * Dispatch a BroadcastPost to Telegram channel or subscribers
 */
const dispatchBroadcast = async (post) => {
  const bot = getBot();
  if (!bot || !bot.telegram) {
    post.status = 'failed';
    post.errorMessage = 'Telegram Bot instance is not initialized (check TELEGRAM_BOT_TOKEN).';
    await post.save();
    return { ok: false, error: post.errorMessage };
  }

  const validButtons = (post.buttons || []).filter((b) => b.text && b.url);
  const extra = {
    parse_mode: 'Markdown',
    disable_web_page_preview: false,
  };
  if (validButtons.length > 0) {
    extra.reply_markup = Markup.inlineKeyboard(
      validButtons.map((b) => [Markup.button.url(b.text, b.url)])
    ).reply_markup;
  }

  if (post.targetChatId === 'ALL_SUBSCRIBERS') {
    const query = { isBlocked: { $ne: true } };
    if (post.language && post.language !== 'all') {
      query.language = post.language;
    }
    const users = await User.find(query).select('telegramId').lean();
    let delivered = 0;
    let lastError = '';

    for (const u of users) {
      if (!u.telegramId || !/^\d+$/.test(String(u.telegramId))) continue;
      try {
        await bot.telegram.sendMessage(u.telegramId, post.content, extra);
        delivered += 1;
      } catch (err) {
        lastError = err.message;
      }
    }

    post.deliveredCount = delivered;
    post.sentAt = new Date();
    post.status = delivered > 0 ? 'sent' : 'failed';
    post.errorMessage = delivered === 0 ? lastError || 'No reachable Telegram subscribers found.' : '';
    await post.save();
    return { ok: post.status === 'sent', delivered, error: post.errorMessage };
  }

  try {
    const sentMsg = await bot.telegram.sendMessage(post.targetChatId, post.content, extra);
    post.status = 'sent';
    post.sentAt = new Date();
    post.deliveredCount = 1;
    post.telegramMessageId = sentMsg?.message_id ? String(sentMsg.message_id) : '';
    post.errorMessage = '';
    await post.save();

    if (post.channel) {
      await Channel.findByIdAndUpdate(post.channel, {
        lastBroadcastAt: new Date(),
        $inc: { broadcastCount: 1 },
      });
    }
    return { ok: true, messageId: post.telegramMessageId };
  } catch (err) {
    post.status = 'failed';
    post.errorMessage = err.message || 'Telegram API delivery failed.';
    await post.save();
    return { ok: false, error: post.errorMessage };
  }
};

/**
 * GET /api/channels
 * List all managed channels and broadcast statistics
 */
const getChannels = async (req, res, next) => {
  try {
    await ensureDefaultChannels();
    const channels = await Channel.find().sort({ createdAt: 1 }).lean();
    res.status(200).json({
      status: 'ok',
      count: channels.length,
      channels,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/channels
 * Add a new Telegram channel or group
 */
const createChannel = async (req, res, next) => {
  try {
    const { name, chatId, inviteUrl, category, description, isActive } = req.body;
    if (!name || !chatId) {
      return res.status(400).json({
        status: 'error',
        message: 'Channel name and chatId (e.g. @channel_handle or -100...) are required.',
      });
    }

    const normalizedChatId = chatId.trim();
    const existing = await Channel.findOne({ chatId: normalizedChatId });
    if (existing) {
      return res.status(409).json({
        status: 'error',
        message: `Channel with handle/ID "${normalizedChatId}" already exists.`,
      });
    }

    const derivedUrl =
      inviteUrl?.trim() ||
      (normalizedChatId.startsWith('@') ? `https://t.me/${normalizedChatId.slice(1)}` : '');

    const channel = await Channel.create({
      name: name.trim(),
      chatId: normalizedChatId,
      inviteUrl: derivedUrl,
      category: category || 'official',
      description: (description || '').trim(),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      addedBy: req.user ? req.user._id : undefined,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Channel added successfully.',
      channel,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/channels/:id
 * Update a managed channel
 */
const updateChannel = async (req, res, next) => {
  try {
    const { name, chatId, inviteUrl, category, description, isActive } = req.body;
    const channel = await Channel.findById(req.params.id);
    if (!channel) {
      return res.status(404).json({ status: 'error', message: 'Channel not found.' });
    }

    if (name !== undefined) channel.name = name.trim();
    if (chatId !== undefined) channel.chatId = chatId.trim();
    if (inviteUrl !== undefined) channel.inviteUrl = inviteUrl.trim();
    if (category !== undefined) channel.category = category;
    if (description !== undefined) channel.description = description.trim();
    if (isActive !== undefined) channel.isActive = Boolean(isActive);

    await channel.save();
    res.status(200).json({
      status: 'ok',
      message: 'Channel updated successfully.',
      channel,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/channels/:id
 * Delete a channel
 */
const deleteChannel = async (req, res, next) => {
  try {
    const channel = await Channel.findByIdAndDelete(req.params.id);
    if (!channel) {
      return res.status(404).json({ status: 'error', message: 'Channel not found.' });
    }
    res.status(200).json({
      status: 'ok',
      message: `Channel "${channel.name}" removed.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/channels/broadcasts
 * List recent broadcast posts
 */
const getBroadcasts = async (req, res, next) => {
  try {
    const broadcasts = await BroadcastPost.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('channel', 'name chatId')
      .populate('createdBy', 'username fullName')
      .lean();

    res.status(200).json({
      status: 'ok',
      count: broadcasts.length,
      broadcasts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/channels/broadcast
 * Create, schedule, or immediately publish a broadcast post
 */
const createBroadcast = async (req, res, next) => {
  try {
    const {
      title,
      content,
      channelId,
      targetChatId,
      language,
      buttons,
      mode = 'send', // 'send' | 'draft' | 'scheduled'
      scheduledFor,
    } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Broadcast message content is required.',
      });
    }

    let channel = null;
    let resolvedChatId = targetChatId ? targetChatId.trim() : '';
    let resolvedLabel = resolvedChatId === 'ALL_SUBSCRIBERS' ? 'All Telegram Subscribers' : resolvedChatId;

    if (channelId) {
      channel = await Channel.findById(channelId);
      if (channel) {
        resolvedChatId = channel.chatId;
        resolvedLabel = `${channel.name} (${channel.chatId})`;
      }
    }

    if (!resolvedChatId) {
      return res.status(400).json({
        status: 'error',
        message: 'Please select a target channel or subscriber audience.',
      });
    }

    const post = await BroadcastPost.create({
      title: (title || 'Announcement').trim(),
      content: content.trim(),
      channel: channel ? channel._id : undefined,
      targetChatId: resolvedChatId,
      targetLabel: resolvedLabel,
      language: ['en', 'om', 'am', 'all'].includes(language) ? language : 'en',
      buttons: Array.isArray(buttons) ? buttons.filter((b) => b.text && b.url) : [],
      status: mode === 'scheduled' ? 'scheduled' : 'draft',
      scheduledFor: mode === 'scheduled' && scheduledFor ? new Date(scheduledFor) : null,
      createdBy: req.user ? req.user._id : undefined,
    });

    let dispatchResult = null;
    if (mode === 'send') {
      dispatchResult = await dispatchBroadcast(post);
    }

    res.status(201).json({
      status: 'ok',
      message:
        mode === 'send'
          ? dispatchResult?.ok
            ? 'Broadcast published to Telegram!'
            : `Broadcast saved (delivery warning: ${dispatchResult?.error})`
          : mode === 'scheduled'
          ? 'Broadcast scheduled successfully.'
          : 'Broadcast saved as draft.',
      dispatchResult,
      broadcast: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/channels/broadcasts/:id/send
 * Publish an existing draft or retry a failed broadcast
 */
const publishExistingBroadcast = async (req, res, next) => {
  try {
    const post = await BroadcastPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Broadcast post not found.' });
    }

    const dispatchResult = await dispatchBroadcast(post);
    res.status(200).json({
      status: 'ok',
      message: dispatchResult.ok
        ? 'Broadcast published successfully.'
        : `Delivery failed: ${dispatchResult.error}`,
      dispatchResult,
      broadcast: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/channels/broadcasts/:id
 * Delete a broadcast history entry
 */
const deleteBroadcast = async (req, res, next) => {
  try {
    const post = await BroadcastPost.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Broadcast post not found.' });
    }
    res.status(200).json({
      status: 'ok',
      message: 'Broadcast entry deleted.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getChannels,
  createChannel,
  updateChannel,
  deleteChannel,
  getBroadcasts,
  createBroadcast,
  publishExistingBroadcast,
  deleteBroadcast,
};

const Conversation = require('../models/messaging/Conversation');
const Message = require('../models/messaging/Message');
const User = require('../models/User');
const config = require('../config/env');

class MessagingService {
  /**
   * Save a message sent from a Telegram subscriber to admins
   */
  async sendMessageFromUser({ user, telegramChatId, content, telegramMessageId }) {
    // Find active conversation or create new one
    let conversation = await Conversation.findOne({
      user: user._id,
      status: { $in: ['open', 'in_progress'] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        user: user._id,
        telegramChatId: String(telegramChatId),
        subject: `Support Inquiry from ${user.fullName}`,
        status: 'open',
        lastMessageAt: new Date(),
      });
    }

    // Create message record
    const message = await Message.create({
      conversation: conversation._id,
      senderRole: 'user',
      sender: user._id,
      telegramMessageId: String(telegramMessageId || ''),
      content: content.trim(),
      sentAt: new Date(),
    });

    // Update conversation metadata
    conversation.lastMessage = {
      text: content.trim(),
      senderRole: 'user',
      sentAt: new Date(),
    };
    conversation.lastMessageAt = new Date();
    conversation.unreadByAdminCount += 1;
    await conversation.save();

    // Forward notification to configured administrator on Telegram if active
    let bot = null;
    try {
      const botModule = require('../bot');
      bot = botModule.getBot ? botModule.getBot() : botModule.bot;
    } catch (e) {}

    if (config.auth.adminTelegramId && bot && bot.telegram) {
      try {
        const adminTelegramId = config.auth.adminTelegramId;
        const forwardNotice = [
          '📩 *New Direct Support Message*',
          `👤 *From:* ${user.fullName} (@${user.username || 'No username'})`,
          `🆔 *User ID:* \`${user.telegramId}\``,
          `💬 *Message:*`,
          content.trim(),
          `\n_Reply via the React Dashboard Inbox or use /reply in Telegram._`,
        ].join('\n');

        await bot.telegram.sendMessage(adminTelegramId, forwardNotice, {
          parse_mode: 'Markdown',
        });
      } catch (err) {
        console.warn('⚠️ [Messaging] Could not forward message to admin Telegram ID:', err.message);
      }
    }

    return { conversation, message };
  }

  /**
   * Send reply from administrator to the subscriber on Telegram
   */
  async sendReplyFromAdmin({ conversationId, adminUser, replyText }) {
    const conversation = await Conversation.findById(conversationId).populate('user');
    if (!conversation) {
      throw new Error('Conversation not found.');
    }

    const message = await Message.create({
      conversation: conversation._id,
      senderRole: 'admin',
      sender: adminUser._id,
      content: replyText.trim(),
      sentAt: new Date(),
    });

    conversation.lastMessage = {
      text: replyText.trim(),
      senderRole: 'admin',
      sentAt: new Date(),
    };
    conversation.lastMessageAt = new Date();
    conversation.unreadByAdminCount = 0;
    conversation.unreadByUserCount += 1;
    conversation.assignedAdmin = adminUser._id;
    if (conversation.status === 'open') {
      conversation.status = 'in_progress';
    }
    await conversation.save();

    // Dispatch message directly to user's Telegram chat
    let bot = null;
    try {
      const botModule = require('../bot');
      bot = botModule.getBot ? botModule.getBot() : botModule.bot;
    } catch (e) {}

    if (bot && bot.telegram && conversation.telegramChatId) {
      try {
        const replyHeader = '💬 *Reply from Administrator:*\n\n';
        await bot.telegram.sendMessage(conversation.telegramChatId, replyHeader + replyText.trim(), {
          parse_mode: 'Markdown',
        });
      } catch (err) {
        console.error('❌ [Messaging] Failed to deliver reply to Telegram:', err.message);
      }
    }

    return { conversation, message };
  }

  /**
   * Reply to a subscriber directly by their Telegram ID (used by /adminreply in the bot).
   * Locates (or opens) the active conversation, records the admin message in the thread,
   * and dispatches it to the user's Telegram chat.
   */
  async sendReplyByTelegramId({ adminUser, targetTelegramId, replyText }) {
    const targetUser = await User.findOne({ telegramId: String(targetTelegramId) });
    if (!targetUser) {
      throw new Error(`User with Telegram ID ${targetTelegramId} was not found.`);
    }

    // Find an active conversation for this user, or create one
    let conversation = await Conversation.findOne({
      user: targetUser._id,
      status: { $in: ['open', 'in_progress'] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        user: targetUser._id,
        telegramChatId: String(targetUser.telegramId),
        subject: `Admin Reply to ${targetUser.fullName}`,
        status: 'in_progress',
        assignedAdmin: adminUser._id,
        lastMessageAt: new Date(),
      });
    }

    // Record the admin's reply in the conversation thread
    const message = await Message.create({
      conversation: conversation._id,
      senderRole: 'admin',
      sender: adminUser._id,
      content: replyText.trim(),
      sentAt: new Date(),
    });

    conversation.lastMessage = {
      text: replyText.trim(),
      senderRole: 'admin',
      sentAt: new Date(),
    };
    conversation.lastMessageAt = new Date();
    conversation.unreadByAdminCount = 0;
    conversation.unreadByUserCount += 1;
    conversation.assignedAdmin = adminUser._id;
    if (conversation.status === 'open') {
      conversation.status = 'in_progress';
    }
    await conversation.save();

    // Dispatch the reply to the subscriber's Telegram chat
    let bot = null;
    try {
      const botModule = require('../bot');
      bot = botModule.getBot ? botModule.getBot() : botModule.bot;
    } catch (e) {}

    if (bot && bot.telegram && conversation.telegramChatId) {
      try {
        const replyHeader = '💬 *Official Reply from Administration:*\n\n';
        await bot.telegram.sendMessage(conversation.telegramChatId, replyHeader + replyText.trim(), {
          parse_mode: 'Markdown',
        });
      } catch (err) {
        // Re-throw delivery errors so the handler can surface them,
        // but the message record has already been persisted above.
        throw new Error(`Reply saved but delivery failed: ${err.message}`);
      }
    }

    return { conversation, message, targetUser };
  }

  /**
   * Get inbox conversations for dashboard
   */
  async getInbox({ status, search, page = 1, limit = 20 }) {
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [conversations, total, totalUnread] = await Promise.all([
      Conversation.find(filter)
        .populate('user', 'firstName lastName username telegramId language')
        .populate('assignedAdmin', 'firstName lastName username')
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Conversation.countDocuments(filter),
      Conversation.aggregate([
        { $group: { _id: null, totalUnread: { $sum: '$unreadByAdminCount' } } },
      ]),
    ]);

    return {
      conversations,
      total,
      totalUnread: totalUnread[0]?.totalUnread || 0,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
    };
  }

  /**
   * Get full conversation thread and mark as read
   */
  async getConversationDetails(conversationId) {
    const conversation = await Conversation.findById(conversationId)
      .populate('user', 'firstName lastName username telegramId language role')
      .populate('assignedAdmin', 'firstName lastName username')
      .lean();

    if (!conversation) return null;

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'firstName lastName username role')
      .sort({ sentAt: 1 })
      .lean();

    // Mark as read by admin
    await Conversation.findByIdAndUpdate(conversationId, { unreadByAdminCount: 0 });
    await Message.updateMany(
      { conversation: conversationId, senderRole: 'user', isRead: false },
      { isRead: true }
    );

    return { conversation, messages };
  }

  /**
   * Update status of conversation
   */
  async updateStatus(conversationId, status) {
    const conversation = await Conversation.findByIdAndUpdate(
      conversationId,
      { status },
      { returnDocument: 'after' }
    );
    return conversation;
  }
}

module.exports = new MessagingService();

const messagingService = require('../services/messaging.service');

/**
 * Get administrator inbox conversations
 * GET /api/messages/inbox
 */
const getInbox = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const data = await messagingService.getInbox({ status, search, page, limit });
    res.status(200).json({
      status: 'ok',
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get conversation details and messages
 * GET /api/messages/conversations/:id
 */
const getConversation = async (req, res, next) => {
  try {
    const data = await messagingService.getConversationDetails(req.params.id);
    if (!data) {
      return res.status(404).json({ status: 'error', message: 'Conversation not found.' });
    }
    res.status(200).json({
      status: 'ok',
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send admin reply to subscriber
 * POST /api/messages/conversations/:id/reply
 */
const sendReply = async (req, res, next) => {
  try {
    const { replyText } = req.body;
    if (!replyText || !replyText.trim()) {
      return res.status(400).json({ status: 'error', message: 'Reply text is required.' });
    }

    const result = await messagingService.sendReplyFromAdmin({
      conversationId: req.params.id,
      adminUser: req.user,
      replyText,
    });

    res.status(200).json({
      status: 'ok',
      message: 'Reply sent successfully to subscriber.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update conversation status
 * PATCH /api/messages/conversations/:id/status
 */
const updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid conversation status.' });
    }

    const conversation = await messagingService.updateStatus(req.params.id, status);
    if (!conversation) {
      return res.status(404).json({ status: 'error', message: 'Conversation not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: `Conversation status updated to ${status}.`,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInbox,
  getConversation,
  sendReply,
  updateStatus,
};

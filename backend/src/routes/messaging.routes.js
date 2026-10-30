const express = require('express');
const {
  getInbox,
  getConversation,
  sendReply,
  updateStatus,
} = require('../controllers/messaging.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect, authorize('admin', 'moderator'));

router.get('/inbox', getInbox);
router.get('/conversations/:id', getConversation);
router.post('/conversations/:id/reply', sendReply);
router.patch('/conversations/:id/status', updateStatus);

module.exports = router;

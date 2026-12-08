const express = require('express');
const {
  getChannels,
  createChannel,
  updateChannel,
  deleteChannel,
  getBroadcasts,
  createBroadcast,
  publishExistingBroadcast,
  deleteBroadcast,
} = require('../controllers/channel.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Channel Management & Broadcasting require Administrator privileges
router.use(protect, authorize('admin'));

router.get('/', getChannels);
router.post('/', createChannel);
router.put('/:id', updateChannel);
router.delete('/:id', deleteChannel);

router.get('/broadcasts', getBroadcasts);
router.post('/broadcast', createBroadcast);
router.post('/broadcasts/:id/send', publishExistingBroadcast);
router.delete('/broadcasts/:id', deleteBroadcast);

module.exports = router;

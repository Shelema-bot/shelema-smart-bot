const express = require('express');
const {
  getResources,
  getResourceById,
  uploadResource,
  downloadResource,
  verifyResource,
} = require('../../controllers/education/resource.controller');
const { protect, optionalProtect, authorize } = require('../../middlewares/auth.middleware');
const { uploadDocument } = require('../../utils/fileUpload');

const router = express.Router();

router.get('/', getResources);
router.get('/download/:id', downloadResource);
router.get('/:id', getResourceById);
router.post('/upload', optionalProtect, uploadDocument.single('document'), uploadResource);
router.patch('/:id/verify', protect, authorize('admin', 'moderator'), verifyResource);

module.exports = router;

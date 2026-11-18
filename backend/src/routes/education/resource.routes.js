const express = require('express');
const {
  getResources,
  getResourceById,
  uploadResource,
  updateResource,
  deleteResource,
  downloadResource,
  verifyResource,
} = require('../../controllers/education/resource.controller');
const { protect, optionalProtect, authorize } = require('../../middlewares/auth.middleware');
const { uploadDocument } = require('../../utils/fileUpload');

const router = express.Router();

router.get('/', getResources);
router.get('/download/:id', downloadResource);
router.get('/:id', getResourceById);
router.post('/upload', protect, uploadDocument.single('document'), uploadResource);
router.put('/:id', protect, authorize('admin', 'moderator'), uploadDocument.single('document'), updateResource);
router.delete('/:id', protect, authorize('admin', 'moderator'), deleteResource);
router.patch('/:id/verify', protect, authorize('admin', 'moderator'), verifyResource);

module.exports = router;

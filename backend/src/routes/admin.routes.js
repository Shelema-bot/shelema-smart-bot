const express = require('express');
const {
  getAdminStats,
  uploadDocumentResource,
  promoteUser,
  changeUserRole,
  toggleUserStatus,
  createUserByAdmin,
  getSystemSettings,
  updateSystemSettings,
  getBusinessStatus,
  updateBusinessConnection,
  draftAiContent,
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { uploadDocument } = require('../utils/fileUpload');

const router = express.Router();

// Require authenticated administrator for all admin routes
router.use(protect, authorize('admin'));

router.get('/stats', getAdminStats);
router.post('/upload', uploadDocument.single('document'), uploadDocumentResource);
router.post('/promote', promoteUser);
router.post('/users', createUserByAdmin);
router.put('/users/:identifier/role', changeUserRole);
router.put('/users/:identifier/status', toggleUserStatus);
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);
router.get('/business', getBusinessStatus);
router.patch('/business/connections/:connectionId', updateBusinessConnection);
router.post('/ai/draft', draftAiContent);

module.exports = router;

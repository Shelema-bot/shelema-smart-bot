const express = require('express');
const {
  getProjects,
  getProjectById,
  createProject,
} = require('../../controllers/education/project.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', protect, authorize('admin', 'moderator'), createProject);

module.exports = router;

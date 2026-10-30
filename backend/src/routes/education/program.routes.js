const express = require('express');
const {
  getPrograms,
  getProgramById,
  createProgram,
} = require('../../controllers/education/program.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getPrograms);
router.get('/:id', getProgramById);
router.post('/', protect, authorize('admin', 'moderator'), createProgram);

module.exports = router;

const express = require('express');
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
} = require('../../controllers/education/course.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getCourses);
router.get('/:id', getCourseById);
router.post('/', protect, authorize('admin', 'moderator'), createCourse);
router.put('/:id', protect, authorize('admin', 'moderator'), updateCourse);
router.delete('/:id', protect, authorize('admin', 'moderator'), deleteCourse);

module.exports = router;

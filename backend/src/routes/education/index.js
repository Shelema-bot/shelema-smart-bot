const express = require('express');
const universityRoutes = require('./university.routes');
const programRoutes = require('./program.routes');
const courseRoutes = require('./course.routes');
const resourceRoutes = require('./resource.routes');
const assessmentRoutes = require('./assessment.routes');
const projectRoutes = require('./project.routes');
const tutorRoutes = require('./tutor.routes');

const router = express.Router();

router.use('/universities', universityRoutes);
router.use('/programs', programRoutes);
router.use('/courses', courseRoutes);
router.use('/resources', resourceRoutes);
router.use('/assessments', assessmentRoutes);
router.use('/projects', projectRoutes);
router.use('/tutor', tutorRoutes);

module.exports = router;

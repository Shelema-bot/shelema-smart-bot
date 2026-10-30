const Project = require('../../models/education/Project');

/**
 * Get worked projects with filtering and search
 * GET /api/education/projects
 */
const getProjects = async (req, res, next) => {
  try {
    const { category, difficulty, courseId, courseCode, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (courseId) filter.course = courseId;
    if (courseCode) filter.courseCode = courseCode.toUpperCase();

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { recommendedTechnologies: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('createdBy', 'username firstName lastName')
        .sort({ difficulty: 1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Project.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      projects,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single project with complete step-by-step instructions and code
 * GET /api/education/projects/:id
 */
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('createdBy', 'username firstName lastName')
      .lean();

    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    res.status(200).json({
      status: 'ok',
      project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new worked project (Admin / Staff)
 * POST /api/education/projects
 */
const createProject = async (req, res, next) => {
  try {
    const {
      title,
      difficulty,
      category,
      description,
      learningObjectives,
      requirements,
      recommendedTechnologies,
      databaseDesign,
      steps,
      sourceCodeUrl,
      downloadableUrl,
      testingInstructions,
      expectedOutput,
      references,
      isAiGenerated,
    } = req.body;

    const project = await Project.create({
      title: title.trim(),
      difficulty: difficulty || 'beginner',
      category,
      description,
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : [],
      requirements: Array.isArray(requirements) ? requirements : [],
      recommendedTechnologies: Array.isArray(recommendedTechnologies) ? recommendedTechnologies : [],
      databaseDesign: databaseDesign || '',
      steps: Array.isArray(steps) ? steps : [],
      sourceCodeUrl: sourceCodeUrl || '',
      downloadableUrl: downloadableUrl || '',
      testingInstructions: testingInstructions || '',
      expectedOutput: expectedOutput || '',
      references: Array.isArray(references) ? references : [],
      isAiGenerated: Boolean(isAiGenerated),
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending_review',
      createdBy: req.user._id,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Project created successfully.',
      project,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
};

const Form = require('../models/Form');
const FormSubmission = require('../models/FormSubmission');

/**
 * Create a new dynamic form (Admin only)
 * POST /api/forms
 */
const createForm = async (req, res, next) => {
  try {
    const { title, description, fields, isActive } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ status: 'error', message: 'Form title is required.' });
    }

    let parsedFields = [];
    if (Array.isArray(fields)) {
      parsedFields = fields.map((f, idx) => ({
        name: f.name || `field_${idx + 1}`,
        label: f.label || f.name || `Question ${idx + 1}`,
        type: ['text', 'textarea', 'number', 'select', 'radio', 'checkbox'].includes(f.type)
          ? f.type
          : 'text',
        options: Array.isArray(f.options) ? f.options : [],
        required: Boolean(f.required),
        placeholder: f.placeholder || '',
      }));
    }

    const form = await Form.create({
      title: title.trim(),
      description: (description || '').trim(),
      creator: req.user ? req.user._id : undefined,
      creatorTelegramId: req.user ? req.user.telegramId : '',
      creatorName: req.user ? req.user.fullName : 'Administrator',
      fields: parsedFields,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Dynamic form created successfully',
      form,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get forms list
 * GET /api/forms
 */
const getForms = async (req, res, next) => {
  try {
    const isAdmin = req.user && (req.user.role === 'admin' || req.user.isAdmin);
    const filter = isAdmin ? {} : { isActive: true };

    const forms = await Form.find(filter)
      .sort({ createdAt: -1 })
      .populate('creator', 'username firstName lastName')
      .lean();

    res.status(200).json({
      status: 'ok',
      count: forms.length,
      forms,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get form by ID
 * GET /api/forms/:id
 */
const getFormById = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id)
      .populate('creator', 'username firstName lastName')
      .lean();

    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    res.status(200).json({
      status: 'ok',
      form,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update form (Admin only)
 * PUT /api/forms/:id
 */
const updateForm = async (req, res, next) => {
  try {
    const { title, description, fields, isActive } = req.body;

    const form = await Form.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    if (title !== undefined) form.title = title.trim();
    if (description !== undefined) form.description = description.trim();
    if (Array.isArray(fields)) form.fields = fields;
    if (isActive !== undefined) form.isActive = Boolean(isActive);

    await form.save();

    res.status(200).json({
      status: 'ok',
      message: 'Form updated successfully',
      form,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a form and its submissions (Admin only)
 * DELETE /api/forms/:id
 */
const deleteForm = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    await Promise.all([
      Form.findByIdAndDelete(req.params.id),
      FormSubmission.deleteMany({ form: req.params.id }),
    ]);

    res.status(200).json({
      status: 'ok',
      message: `Form "${form.title}" and its associated submissions have been deleted.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Submit answers to a form
 * POST /api/forms/:id/submit
 */
const submitForm = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    if (!form.isActive) {
      return res.status(400).json({ status: 'error', message: 'This form is no longer accepting submissions.' });
    }

    const { answers, telegramId, telegramUsername, fullName } = req.body;

    const submission = await FormSubmission.create({
      form: form._id,
      user: req.user ? req.user._id : undefined,
      telegramId: telegramId || (req.user ? req.user.telegramId : 'anonymous'),
      telegramUsername: telegramUsername || (req.user ? req.user.username : ''),
      fullName: fullName || (req.user ? req.user.fullName : 'Web User'),
      answers: answers || {},
    });

    form.submissionsCount += 1;
    await form.save();

    res.status(201).json({
      status: 'ok',
      message: 'Form response submitted successfully.',
      submissionId: submission._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all submissions for a form (Admin only)
 * GET /api/forms/:id/submissions
 */
const getFormSubmissions = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id).lean();
    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    const submissions = await FormSubmission.find({ form: req.params.id })
      .sort({ createdAt: -1 })
      .populate('user', 'username fullName telegramId')
      .lean();

    res.status(200).json({
      status: 'ok',
      formTitle: form.title,
      formFields: form.fields || [],
      totalSubmissions: submissions.length,
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Export form submissions as CSV (Admin only)
 * GET /api/forms/:id/export-csv
 */
const exportFormCsv = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id).lean();
    if (!form) {
      return res.status(404).json({ status: 'error', message: 'Form not found.' });
    }

    const submissions = await FormSubmission.find({ form: req.params.id })
      .sort({ createdAt: -1 })
      .populate('user', 'username fullName telegramId')
      .lean();

    const fields = form.fields || [];
    const headerRow = ['Submission ID', 'Telegram ID', 'Telegram Username', 'Full Name', 'Submitted At'];
    fields.forEach((f) => headerRow.push(`"${(f.label || f.name).replace(/"/g, '""')}"`));

    const csvRows = [headerRow.join(',')];

    submissions.forEach((sub) => {
      const answers = sub.answers instanceof Map ? Object.fromEntries(sub.answers) : (sub.answers || {});
      const row = [
        `"${sub._id}"`,
        `"${sub.telegramId || ''}"`,
        `"${(sub.telegramUsername || '').replace(/"/g, '""')}"`,
        `"${(sub.fullName || '').replace(/"/g, '""')}"`,
        `"${new Date(sub.submittedAt || sub.createdAt).toISOString()}"`,
      ];
      fields.forEach((f) => {
        const val = answers[f.name] !== undefined ? String(answers[f.name]) : '';
        row.push(`"${val.replace(/"/g, '""')}"`);
      });
      csvRows.push(row.join(','));
    });

    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    const safeTitle = (form.title || 'form').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_submissions_${Date.now()}.csv"`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createForm,
  getForms,
  getFormById,
  updateForm,
  deleteForm,
  submitForm,
  getFormSubmissions,
  exportFormCsv,
};

const mongoose = require('mongoose');

const learningResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    program: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    academicYear: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    documentType: {
      type: String,
      enum: [
        'course_outline',
        'lecture_notes',
        'student_handout',
        'reference_material',
        'assignment',
        'lab_manual',
        'project_guide',
        'exam_prep',
      ],
      required: true,
      index: true,
    },
    fileFormat: {
      type: String,
      enum: ['pdf', 'docx', 'doc', 'pptx', 'ppt', 'txt'],
      required: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    originalFileName: {
      type: String,
      required: true,
    },
    fileSizeBytes: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      default: 'application/octet-stream',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    sourceDocument: {
      type: String,
      trim: true,
      default: '',
    },
    provenanceType: {
      type: String,
      enum: ['official_university', 'admin_uploaded', 'ai_generated', 'example_project'],
      default: 'admin_uploaded',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    curriculumVersion: {
      type: String,
      default: '',
    },
    downloadCount: {
      type: Number,
      default: 0,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

learningResourceSchema.index({ course: 1, documentType: 1, verificationStatus: 1 });
learningResourceSchema.index({ title: 'text', description: 'text' });

const LearningResource = mongoose.model('LearningResource', learningResourceSchema);

module.exports = LearningResource;

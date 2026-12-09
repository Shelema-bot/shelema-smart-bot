const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    description: {
      type: String,
      default: '',
    },
    creditHours: {
      type: Number,
      required: true,
      default: 3,
    },
    ects: {
      type: Number,
      default: 5,
    },
    educationLevel: {
      type: String,
      enum: ['grade_9_10', 'remedial', 'freshman', 'university'],
      default: 'university',
      index: true,
    },
    academicYear: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      index: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
      index: true,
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
    prerequisites: [
      {
        type: String,
        trim: true,
      },
    ],
    learningObjectives: [
      {
        type: String,
        trim: true,
      },
    ],
    units: [
      {
        unitNumber: { type: Number, required: true },
        title: { type: String, required: true, trim: true },
        summary: { type: String, default: '' },
        keyConcepts: [{ type: String, trim: true }],
        workedExample: { type: String, default: '' },
        estimatedMinutes: { type: Number, default: 20 },
      },
    ],
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

courseSchema.index({ university: 1, program: 1, courseCode: 1 }, { unique: true });
courseSchema.index({ title: 'text', courseCode: 'text', description: 'text' });
courseSchema.index({ university: 1, academicYear: 1, semester: 1 });

const Course = mongoose.model('Course', courseSchema);

module.exports = Course;

const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    instructions: {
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
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    assessmentType: {
      type: String,
      enum: ['quiz', 'midterm', 'final', 'exit_exam', 'mock_exam', 'assignment'],
      required: true,
      index: true,
    },
    timeLimitMinutes: {
      type: Number,
      default: 30, // 0 or null for untimed
    },
    totalMarks: {
      type: Number,
      default: 100,
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
    },
    provenance: {
      type: String,
      default: 'Community / Practice Materials',
      trim: true,
    },
    isAiGenerated: {
      type: Boolean,
      default: false,
      index: true,
    },
    aiModelUsed: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

assessmentSchema.index({ course: 1, assessmentType: 1, verificationStatus: 1 });

const Assessment = mongoose.model('Assessment', assessmentSchema);

module.exports = Assessment;

const mongoose = require('mongoose');

const programSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'Computer Science',
    },
    code: {
      type: String,
      trim: true,
      default: 'CS',
    },
    degreeLevel: {
      type: String,
      enum: ['BSc', 'MSc', 'PhD', 'Diploma', 'Freshman', 'Remedial', 'HighSchool'],
      default: 'BSc',
    },
    educationLevel: {
      type: String,
      enum: ['grade_9_10', 'remedial', 'freshman', 'university'],
      default: 'university',
      index: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      default: 'Department of Computer Science',
    },
    durationYears: {
      type: Number,
      required: true,
      default: 4,
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    curriculumVersion: {
      type: String,
      default: 'Harmonized Modular Curriculum',
      trim: true,
    },
    effectiveAcademicYear: {
      type: String,
      default: '2021/2022',
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
    },
    sourceUrls: [
      {
        type: String,
        trim: true,
      },
    ],
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    description: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

programSchema.index({ university: 1, name: 1, degreeLevel: 1 }, { unique: true });

const Program = mongoose.model('Program', programSchema);

module.exports = Program;

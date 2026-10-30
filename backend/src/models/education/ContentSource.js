const mongoose = require('mongoose');

const contentSourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    issuingOrganization: {
      type: String,
      required: true,
      trim: true,
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      index: true,
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    documentReference: {
      type: String,
      trim: true,
      default: '',
    },
    documentType: {
      type: String,
      enum: ['curriculum_handbook', 'official_syllabus', 'academic_calendar', 'institutional_guideline', 'exam_archive', 'other'],
      default: 'curriculum_handbook',
    },
    version: {
      type: String,
      default: '1.0',
    },
    checksum: {
      type: String,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const ContentSource = mongoose.model('ContentSource', contentSourceSchema);

module.exports = ContentSource;

const mongoose = require('mongoose');

const universitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    shortCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    officialWebsite: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    region: {
      type: String,
      default: 'Ethiopia',
      trim: true,
    },
    country: {
      type: String,
      default: 'Ethiopia',
    },
    institutionType: {
      type: String,
      enum: ['university', 'secondary_school', 'national_hub'],
      default: 'university',
      index: true,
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
    logoUrl: {
      type: String,
      default: '',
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

universitySchema.index({ name: 'text', shortCode: 'text', location: 'text' });

const University = mongoose.model('University', universitySchema);

module.exports = University;

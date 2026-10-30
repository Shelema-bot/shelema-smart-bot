const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
      index: true,
    },
    category: {
      type: String,
      enum: [
        'web_development',
        'database_systems',
        'data_structures_algorithms',
        'software_engineering',
        'networking',
        'operating_systems',
        'artificial_intelligence',
        'mobile_development',
        'other',
      ],
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      index: true,
    },
    courseCode: {
      type: String,
      default: '',
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    learningObjectives: [
      {
        type: String,
        trim: true,
      },
    ],
    requirements: [
      {
        type: String,
        trim: true,
      },
    ],
    recommendedTechnologies: [
      {
        type: String,
        trim: true,
      },
    ],
    databaseDesign: {
      type: String,
      default: '',
    },
    steps: [
      {
        stepNumber: Number,
        title: String,
        description: String,
        codeSnippet: String,
        language: String,
      },
    ],
    sourceCodeUrl: {
      type: String,
      default: '',
    },
    downloadableUrl: {
      type: String,
      default: '',
    },
    testingInstructions: {
      type: String,
      default: '',
    },
    expectedOutput: {
      type: String,
      default: '',
    },
    references: [
      {
        type: String,
        trim: true,
      },
    ],
    isAiGenerated: {
      type: Boolean,
      default: false,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verified', 'rejected', 'archived'],
      default: 'pending_review',
      index: true,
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

projectSchema.index({ title: 'text', description: 'text', category: 'text' });

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;

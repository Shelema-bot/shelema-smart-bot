const mongoose = require('mongoose');

const courseGradeSchema = new mongoose.Schema(
  {
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    courseName: {
      type: String,
      required: true,
      trim: true,
    },
    creditHours: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      default: 3,
    },
    grade: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    gradePoint: {
      type: Number,
      min: 0,
      max: 4,
    },
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    email: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Student full name is required'],
      trim: true,
    },
    university: {
      type: String,
      trim: true,
      default: 'Haramaya University',
    },
    department: {
      type: String,
      trim: true,
      default: 'Computer Science',
    },
    academicYear: {
      type: String,
      trim: true,
      default: '2025/2026',
    },
    semester: {
      type: String,
      required: true,
      trim: true,
      default: 'Semester 1',
    },
    courses: {
      type: [courseGradeSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'A student result report must contain at least one course grade.',
      },
    },
    gpa: {
      type: Number,
      required: [true, 'Semester GPA is required'],
      min: 0.0,
      max: 4.0,
    },
    cgpa: {
      type: Number,
      min: 0.0,
      max: 4.0,
    },
    status: {
      type: String,
      enum: ['Promoted', 'Pass', 'Warning', 'Academic Dismissal', 'Distinction', 'Great Distinction'],
      default: 'Promoted',
    },
    remarks: {
      type: String,
      default: '',
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast queries
resultSchema.index({ studentId: 1, semester: 1 });

const Result = mongoose.model('Result', resultSchema);

module.exports = Result;

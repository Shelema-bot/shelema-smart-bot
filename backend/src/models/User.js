const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    telegramId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    username: {
      type: String,
      trim: true,
      default: '',
    },
    firstName: {
      type: String,
      trim: true,
      default: '',
    },
    lastName: {
      type: String,
      trim: true,
      default: '',
    },
    language: {
      type: String,
      enum: ['om', 'am', 'en'],
      default: 'en',
    },
    role: {
      type: String,
      enum: ['user', 'moderator', 'admin'],
      default: 'user',
      index: true,
    },
    isAdmin: {
      type: Boolean,
      default: false,
      index: true,
    },
    favouriteClub: {
      type: String,
      default: '',
    },
    // Football Center Live Alert Subscriptions
    footballAlertsEnabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    subscribedLeagues: {
      type: [String],
      default: ['ethiopia', 'epl', 'ucl'],
    },
    // Educational preferences (Computer Science Education Center)
    selectedUniversity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
    },
    selectedProgram: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
    },
    selectedCourse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
    },
    academicYear: {
      type: Number,
      min: 1,
      max: 5,
    },
    semester: {
      type: Number,
      min: 1,
      max: 3,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for full name
userSchema.virtual('fullName').get(function () {
  return [this.firstName, this.lastName].filter(Boolean).join(' ') || this.username || 'Telegram User';
});

// Sync isAdmin boolean with role before save
userSchema.pre('save', function () {
  if (this.role === 'admin') {
    this.isAdmin = true;
  } else if (this.isAdmin && !this.role) {
    this.role = 'admin';
  }
});

// Method to check if user has moderator or admin privileges
userSchema.methods.isStaff = function () {
  return ['admin', 'moderator'].includes(this.role) || this.isAdmin === true;
};

const User = mongoose.model('User', userSchema);

module.exports = User;

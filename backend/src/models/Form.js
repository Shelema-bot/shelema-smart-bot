const mongoose = require('mongoose');

const formFieldSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  label: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['text', 'textarea', 'number', 'select', 'radio', 'checkbox'],
    default: 'text',
  },
  options: [
    {
      type: String,
      trim: true,
    },
  ],
  required: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: '',
  },
});

const formSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Form title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    creatorTelegramId: {
      type: String,
      default: '',
    },
    creatorName: {
      type: String,
      default: 'Administrator',
    },
    fields: [formFieldSchema],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    submissionsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Form = mongoose.model('Form', formSchema);

module.exports = Form;

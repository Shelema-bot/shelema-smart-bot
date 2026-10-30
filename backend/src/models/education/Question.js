const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      required: true,
      index: true,
    },
    questionType: {
      type: String,
      enum: ['multiple_choice', 'true_false', 'short_answer', 'matching', 'fill_in_the_blank'],
      default: 'multiple_choice',
      required: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    options: [
      {
        optionId: {
          type: String,
          required: true,
        },
        text: {
          type: String,
          required: true,
        },
        isCorrect: {
          type: Boolean,
          default: false,
          select: false, // Hidden by default from standard queries to protect answer keys!
        },
        explanation: {
          type: String,
          default: '',
        },
      },
    ],
    correctAnswerText: {
      type: String,
      default: '',
      select: false, // Hidden by default to protect answer keys!
    },
    generalExplanation: {
      type: String,
      default: '',
    },
    points: {
      type: Number,
      default: 1,
    },
    subjectArea: {
      type: String,
      default: '',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ assessment: 1, order: 1 });

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;

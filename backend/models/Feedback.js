const mongoose = require('mongoose');

// User feedback and ratings for ScamCheck
const feedbackSchema = new mongoose.Schema({
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  category: {
    type: String,
    enum: ['General', 'Suggestion', 'Bug Report', 'Detection Accuracy', 'Design & UI', 'Feature Request'],
    default: 'General',
  },
  appVersion: {
    type: String,
    default: '1.0.0',
    maxlength: 25,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 400,
  },
  userName: {
    type: String,
    default: 'Guest User',
    maxlength: 50,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Feedback', feedbackSchema);

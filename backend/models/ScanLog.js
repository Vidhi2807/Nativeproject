const mongoose = require('mongoose');

// Stores lightweight scan summaries in MongoDB when connected
const scanLogSchema = new mongoose.Schema({
  mode: {
    type: String,
    enum: ['message', 'link'],
    default: 'message',
  },
  preview: {
    type: String,
    required: true,
    maxlength: 120,
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  verdict: {
    type: String,
    required: true,
  },
  detectedPatterns: {
    type: [String],
    default: [],
  },
  urlsFound: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('ScanLog', scanLogSchema);

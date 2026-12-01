const mongoose = require('mongoose');

// Stores privacy-safe scan summaries in MongoDB (sensitive details are masked before saving)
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
  severity: {
    type: String,
    enum: ['danger', 'warning', 'safe'],
    default: 'safe',
  },
  detectedPatterns: {
    type: [String],
    default: [],
  },
  urlsFound: {
    type: [String],
    default: [],
  },
  urlCount: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('ScanLog', scanLogSchema);

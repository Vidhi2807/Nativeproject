const mongoose = require('mongoose');

// Community-submitted scam reports (unverified until reviewed; sensitive details masked)
const scamReportSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['SMS', 'WhatsApp', 'Link', 'UPI', 'Call/App', 'Other'],
    default: 'SMS',
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  contentPreview: {
    type: String,
    required: true,
    maxlength: 220,
  },
  urlPreview: {
    type: String,
    default: '',
    maxlength: 180,
  },
  notes: {
    type: String,
    default: '',
    maxlength: 300,
  },
  reporterName: {
    type: String,
    default: 'Anonymous User',
    maxlength: 50,
  },
  contentHash: {
    type: String,
    index: true,
    default: '',
  },
  reportCount: {
    type: Number,
    default: 1,
    min: 1,
  },
  upvotes: {
    type: Number,
    default: 0,
  },
  flagCount: {
    type: Number,
    default: 0,
  },
  moderationStatus: {
    type: String,
    enum: ['unverified', 'reviewed', 'flagged'],
    default: 'unverified',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('ScamReport', scamReportSchema);

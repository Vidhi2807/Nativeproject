const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const { analyzeMessage, isValidLinkInput } = require('./analyzer');
const ScanLog = require('./models/ScanLog');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scamcheck';

// Track whether MongoDB is connected so the server still works even if DB is off
let dbConnected = false;

app.use(cors());
app.use(express.json());

// Connect to MongoDB (optional fallback if MongoDB service is not running)
async function connectDatabase() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnected = true;
    console.log('Connected to MongoDB');
  } catch (error) {
    dbConnected = false;
    console.log('MongoDB not running - continuing in stateless mode:', error.message);
  }
}

// Health check route to verify backend status
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'ScamCheck API',
    version: '1.0.0',
    database: dbConnected ? 'connected' : 'offline-fallback',
  });
});

// Analyze suspicious text or URL
app.post('/api/analyze', async (req, res) => {
  const { text, mode = 'message' } = req.body || {};
  const trimmed = typeof text === 'string' ? text.trim() : '';

  if (!trimmed) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a message or link to analyze.',
    });
  }

  if (mode === 'link' && !isValidLinkInput(trimmed)) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a valid link (for example: https://example.com).',
    });
  }

  const result = analyzeMessage(trimmed, mode);

  // Save a short summary in MongoDB if connected
  if (dbConnected) {
    try {
      await ScanLog.create({
        mode: result.mode,
        preview: trimmed.slice(0, 120),
        score: result.score,
        verdict: result.verdict,
        detectedPatterns: result.detectedPatterns,
        urlsFound: result.urlsFound,
      });
    } catch (error) {
      console.log('Could not save scan log to MongoDB:', error.message);
    }
  }

  return res.json({
    ok: true,
    source: 'backend',
    result,
  });
});

// Basic scan statistics from MongoDB (if connected)
app.get('/api/stats', async (req, res) => {
  if (!dbConnected) {
    return res.json({ ok: true, database: 'offline-fallback', totalScans: 0 });
  }

  try {
    const totalScans = await ScanLog.countDocuments();
    return res.json({ ok: true, database: 'connected', totalScans });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'Could not load stats.' });
  }
});

// Start the server only when this file is run directly
if (require.main === module) {
  connectDatabase().finally(() => {
    app.listen(PORT, () => {
      console.log(`ScamCheck backend running on http://localhost:${PORT}`);
    });
  });
}

module.exports = { app, connectDatabase };

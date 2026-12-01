const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const {
  analyzeMessage,
  isValidLinkInput,
  maskSensitiveInfo,
} = require('./analyzer');
const ScanLog = require('./models/ScanLog');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scamcheck';

// Track whether MongoDB is connected so the server still works in offline fallback mode
let dbConnected = false;

app.use(cors());
app.use(express.json({ limit: '64kb' }));

// Return a clear 400 response if the client sends malformed JSON
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid JSON request body.',
    });
  }
  return next(err);
});

// Connect to MongoDB without exposing connection credentials in logs or responses
async function connectDatabase() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 4000,
    });
    dbConnected = true;
    console.log('Connected to MongoDB');
  } catch {
    dbConnected = false;
    console.log(
      'MongoDB unavailable - starting in offline-fallback mode (server scan history will not be saved).'
    );
  }
}

// Health check route to verify backend and database status
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'ScamCheck API',
    version: '1.0.0',
    database: dbConnected ? 'connected' : 'offline-fallback',
    historySavedToDatabase: dbConnected,
    note: dbConnected
      ? 'MongoDB connected. Masked scan summaries are saved.'
      : 'MongoDB unavailable. Analysis still works, but server scan history will not be saved.',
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

  if (mode !== 'message' && mode !== 'link') {
    return res.status(400).json({
      ok: false,
      error: 'Invalid analysis mode. Use "message" or "link".',
    });
  }

  if (mode === 'link' && !isValidLinkInput(trimmed)) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a valid link (for example: https://example.com).',
    });
  }

  const result = analyzeMessage(trimmed, mode);

  // Save only a masked summary in MongoDB if connected
  if (dbConnected) {
    try {
      const maskedPreview = maskSensitiveInfo(trimmed).slice(0, 120);
      const maskedPatterns = result.detectedPatterns.map((p) => maskSensitiveInfo(p));
      const maskedUrls = result.urlsFound.map((u) => maskSensitiveInfo(u));

      await ScanLog.create({
        mode: result.mode,
        preview: maskedPreview || '[REDACTED]',
        score: result.score,
        verdict: result.verdict,
        severity: result.severity,
        detectedPatterns: maskedPatterns,
        urlsFound: maskedUrls,
        urlCount: result.urlsFound.length,
      });
    } catch {
      console.log('Warning: Could not save scan summary to MongoDB.');
    }
  }

  return res.json({
    ok: true,
    source: 'backend',
    savedToDatabase: dbConnected,
    result,
  });
});

// Basic scan statistics from MongoDB (if connected)
app.get('/api/stats', async (req, res) => {
  if (!dbConnected) {
    return res.json({
      ok: true,
      database: 'offline-fallback',
      totalScans: 0,
      note: 'MongoDB is unavailable, so server scan history is not being saved.',
    });
  }

  try {
    const [totalScans, likelyScamCount, suspiciousCount, noRedFlagsCount] =
      await Promise.all([
        ScanLog.countDocuments(),
        ScanLog.countDocuments({ severity: 'danger' }),
        ScanLog.countDocuments({ severity: 'warning' }),
        ScanLog.countDocuments({ severity: 'safe' }),
      ]);

    return res.json({
      ok: true,
      database: 'connected',
      totalScans,
      breakdown: {
        likelyScam: likelyScamCount,
        suspicious: suspiciousCount,
        noRedFlags: noRedFlagsCount,
      },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not load stats.' });
  }
});

// Start the server only when this file is run directly
if (require.main === module) {
  connectDatabase().finally(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ScamCheck backend running on http://0.0.0.0:${PORT}`);
    });
  });
}

module.exports = { app, connectDatabase };

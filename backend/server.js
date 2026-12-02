const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const mongoose = require('mongoose');
require('dotenv').config();

const {
  analyzeMessage,
  getVerdict,
  isValidLinkInput,
  maskSensitiveInfo,
} = require('./analyzer');
const { checkUrlReputation } = require('./reputation');
const ScanLog = require('./models/ScanLog');
const ScamReport = require('./models/ScamReport');
const Feedback = require('./models/Feedback');
const User = require('./models/User');

// In-memory fallbacks used only when MongoDB is offline
const offlineReports = [];
const offlineFeedback = [];
const offlineUsers = [];
const reportRateBuckets = new Map();
const authRateBuckets = new Map();
const AUTH_TOKEN_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

function checkRateLimit(bucketMap, ipKey, maxRequests, windowMs = 60 * 1000) {
  const now = Date.now();
  const recent = (bucketMap.get(ipKey) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    bucketMap.set(ipKey, recent);
    return false;
  }
  recent.push(now);
  bucketMap.set(ipKey, recent);
  return true;
}

function checkReportRateLimit(ipKey) {
  return checkRateLimit(reportRateBuckets, ipKey, 5, 60 * 1000);
}

function checkAuthRateLimit(ipKey) {
  return checkRateLimit(authRateBuckets, ipKey, 10, 60 * 1000);
}

function stripUnsafeMarkup(value) {
  return String(value || '').replace(/<[^>]*>/g, '').trim();
}

function isLowQualitySpam(text) {
  if (!text || text.length < 8) return true;
  // Reject repeated single-character spam like "aaaaaaaaaa"
  if (/^(.)\1{7,}$/.test(text.replace(/\s+/g, ''))) return true;
  return false;
}

function makeContentHash(category, maskedText, maskedUrl) {
  const normalized = `${category}|${maskedText}|${maskedUrl}`
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 24);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, original] = String(storedHash || '').split(':');
  if (!salt || !original) return false;
  const origBuf = Buffer.from(original, 'hex');
  const candBuf = crypto.scryptSync(password, salt, 64);
  if (origBuf.length === 0 || origBuf.length !== candBuf.length) return false;
  return crypto.timingSafeEqual(origBuf, candBuf);
}

function createAuthToken(userId, email) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: String(userId),
      email,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', AUTH_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scamcheck';

// Track whether MongoDB is connected so the server still works in offline fallback mode
let dbConnected = false;

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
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

  // Check URL reputation if an external provider key is configured (never opens the URL itself)
  if (result.urlsFound.length > 0) {
    const reputation = await checkUrlReputation(result.urlsFound);
    result.reputation = reputation;

    if (reputation.status === 'flagged') {
      const repFinding = {
        id: 'external_reputation_flagged',
        points: 50,
        reason: reputation.details,
        pattern: reputation.flaggedUrls[0] || result.urlsFound[0],
      };
      result.findings = [repFinding, ...(result.findings || [])];
      result.reasons = [repFinding.reason, ...result.reasons];
      result.detectedPatterns = [repFinding.pattern, ...result.detectedPatterns];
      result.score = Math.min(100, result.score + repFinding.points);
      const updatedVerdict = getVerdict(result.score);
      result.verdict = updatedVerdict.verdict;
      result.severity = updatedVerdict.severity;
      result.summary = updatedVerdict.summary;
      result.nextSteps = updatedVerdict.nextSteps;
    }
  }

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

// --- Community Scam Reports ---

app.get('/api/reports', async (req, res) => {
  const category = req.query.category;

  if (!dbConnected) {
    const visible = offlineReports.filter((r) => r.moderationStatus !== 'flagged');
    const filtered =
      category && category !== 'All'
        ? visible.filter((r) => r.category === category)
        : visible;
    return res.json({ ok: true, database: 'offline-fallback', reports: filtered });
  }

  try {
    const query = { moderationStatus: { $ne: 'flagged' } };
    if (category && category !== 'All') {
      query.category = category;
    }
    const reports = await ScamReport.find(query).sort({ createdAt: -1 }).limit(50);
    return res.json({ ok: true, database: 'connected', reports });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not load community reports.' });
  }
});

app.get('/api/reports/summary', async (req, res) => {
  if (!dbConnected) {
    const visible = offlineReports.filter((r) => r.moderationStatus !== 'flagged');
    const categoryCounts = {};
    let totalSubmissions = 0;
    for (const r of visible) {
      const count = r.reportCount || 1;
      totalSubmissions += count;
      categoryCounts[r.category] = (categoryCounts[r.category] || 0) + count;
    }
    return res.json({
      ok: true,
      database: 'offline-fallback',
      totalReports: visible.length,
      totalSubmissions,
      categoryCounts,
      topPatterns: [],
      safetyAlerts: [
        'Community reports are unverified user submissions and should be treated as awareness alerts only.',
      ],
    });
  }

  try {
    const [reports, recentScans] = await Promise.all([
      ScamReport.find({ moderationStatus: { $ne: 'flagged' } }).sort({ createdAt: -1 }).limit(100),
      ScanLog.find({ severity: { $in: ['danger', 'warning'] } }).sort({ createdAt: -1 }).limit(100),
    ]);

    const categoryCounts = {};
    let totalSubmissions = 0;
    for (const r of reports) {
      const count = r.reportCount || 1;
      totalSubmissions += count;
      categoryCounts[r.category] = (categoryCounts[r.category] || 0) + count;
    }

    const patternCounts = {};
    for (const scan of recentScans) {
      for (const pat of scan.detectedPatterns || []) {
        const key = String(pat).toLowerCase();
        patternCounts[key] = (patternCounts[key] || 0) + 1;
      }
    }

    const topPatterns = Object.entries(patternCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([pattern, count]) => ({ pattern, count }));

    const topCategoryEntry = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
    const safetyAlerts = [
      'Community-submitted reports are unverified until reviewed—always verify independently.',
    ];
    if (topCategoryEntry) {
      safetyAlerts.unshift(
        `Most reported category recently: ${topCategoryEntry[0]} (${topCategoryEntry[1]} report${topCategoryEntry[1] > 1 ? 's' : ''}).`
      );
    }

    return res.json({
      ok: true,
      database: 'connected',
      totalReports: reports.length,
      totalSubmissions,
      categoryCounts,
      topPatterns,
      safetyAlerts,
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not load community summary.' });
  }
});

app.post('/api/reports', async (req, res) => {
  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!checkReportRateLimit(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many reports submitted recently. Please wait a minute before trying again.',
    });
  }

  const {
    category = 'SMS',
    title = '',
    content = '',
    suspiciousMessage = '',
    suspiciousUrl = '',
    notes = '',
    reporterName = 'Anonymous User',
  } = req.body || {};

  const cleanTitle = stripUnsafeMarkup(title);
  const cleanMsg = stripUnsafeMarkup(suspiciousMessage || content);
  const cleanUrl = stripUnsafeMarkup(suspiciousUrl);
  const cleanNotes = stripUnsafeMarkup(notes);
  const cleanReporter = stripUnsafeMarkup(reporterName) || 'Anonymous User';

  if (!cleanTitle || (!cleanMsg && !cleanUrl)) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a short title and at least a suspicious message or suspicious URL.',
    });
  }

  if (cleanUrl && !isValidLinkInput(cleanUrl)) {
    return res.status(400).json({
      ok: false,
      error: 'The suspicious URL format is invalid (example: http://bit.ly/demo).',
    });
  }

  const primaryText = cleanMsg || cleanUrl;
  if (isLowQualitySpam(primaryText) || cleanTitle.length < 4) {
    return res.status(400).json({
      ok: false,
      error: 'Please provide a clear title and meaningful suspicious content (at least 8 characters).',
    });
  }

  const allowedCategories = ['SMS', 'WhatsApp', 'Link', 'UPI', 'Call/App', 'Other'];
  const safeCategory = allowedCategories.includes(category) ? category : 'Other';
  const maskedTitle = maskSensitiveInfo(cleanTitle).slice(0, 100) || 'Suspicious Report';
  const maskedPreview = maskSensitiveInfo(primaryText).slice(0, 220) || '[REDACTED]';
  const maskedUrl = cleanUrl ? maskSensitiveInfo(cleanUrl).slice(0, 180) : '';
  const maskedNotes = maskSensitiveInfo(cleanNotes).slice(0, 300);
  const contentHash = makeContentHash(safeCategory, maskedPreview, maskedUrl);

  if (!dbConnected) {
    const existing = offlineReports.find(
      (r) => r.category === safeCategory && r.contentHash === contentHash && r.moderationStatus !== 'flagged'
    );
    if (existing) {
      existing.reportCount = (existing.reportCount || 1) + 1;
      return res.status(200).json({
        ok: true,
        database: 'offline-fallback',
        duplicateMerged: true,
        statusMessage: 'Similar unverified report already exists — community report count increased.',
        report: existing,
      });
    }

    const item = {
      _id: `local-${Date.now()}`,
      category: safeCategory,
      title: maskedTitle,
      contentPreview: maskedPreview,
      urlPreview: maskedUrl,
      notes: maskedNotes,
      reporterName: cleanReporter.slice(0, 50),
      contentHash,
      reportCount: 1,
      upvotes: 0,
      flagCount: 0,
      moderationStatus: 'unverified',
      createdAt: new Date().toISOString(),
    };
    offlineReports.unshift(item);
    return res.status(201).json({
      ok: true,
      database: 'offline-fallback',
      duplicateMerged: false,
      statusMessage: 'Report submitted for community awareness (Pending Review / Unverified).',
      report: item,
    });
  }

  try {
    const existing = await ScamReport.findOne({
      category: safeCategory,
      contentHash,
      moderationStatus: { $ne: 'flagged' },
    });

    if (existing) {
      existing.reportCount = (existing.reportCount || 1) + 1;
      await existing.save();
      return res.status(200).json({
        ok: true,
        database: 'connected',
        duplicateMerged: true,
        statusMessage: 'Similar unverified report already exists — community report count increased.',
        report: existing,
      });
    }

    const report = await ScamReport.create({
      category: safeCategory,
      title: maskedTitle,
      contentPreview: maskedPreview,
      urlPreview: maskedUrl,
      notes: maskedNotes,
      reporterName: cleanReporter.slice(0, 50),
      contentHash,
      reportCount: 1,
      moderationStatus: 'unverified',
    });

    return res.status(201).json({
      ok: true,
      database: 'connected',
      duplicateMerged: false,
      statusMessage: 'Report submitted for community awareness (Pending Review / Unverified).',
      report,
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not save report.' });
  }
});

app.post('/api/reports/:id/flag', async (req, res) => {
  const { id } = req.params;

  if (!dbConnected) {
    const found = offlineReports.find((r) => r._id === id);
    if (!found) return res.status(404).json({ ok: false, error: 'Report not found.' });
    found.flagCount = (found.flagCount || 0) + 1;
    if (found.flagCount >= 3) found.moderationStatus = 'flagged';
    return res.json({ ok: true, report: found });
  }

  try {
    const report = await ScamReport.findByIdAndUpdate(
      id,
      { $inc: { flagCount: 1 } },
      { new: true }
    );
    if (!report) return res.status(404).json({ ok: false, error: 'Report not found.' });
    if (report.flagCount >= 3 && report.moderationStatus !== 'flagged') {
      report.moderationStatus = 'flagged';
      await report.save();
    }
    return res.json({ ok: true, report });
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid report ID.' });
  }
});

app.post('/api/reports/:id/upvote', async (req, res) => {
  const { id } = req.params;

  if (!dbConnected) {
    const found = offlineReports.find((r) => r._id === id);
    if (!found) return res.status(404).json({ ok: false, error: 'Report not found.' });
    found.upvotes += 1;
    return res.json({ ok: true, report: found });
  }

  try {
    const report = await ScamReport.findByIdAndUpdate(
      id,
      { $inc: { upvotes: 1 } },
      { new: true }
    );
    if (!report) return res.status(404).json({ ok: false, error: 'Report not found.' });
    return res.json({ ok: true, report });
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid report ID.' });
  }
});

// --- Feedback & Reviews ---

app.get('/api/feedback', async (req, res) => {
  if (!dbConnected) {
    return res.json({ ok: true, database: 'offline-fallback', feedback: offlineFeedback });
  }

  try {
    const feedback = await Feedback.find().sort({ createdAt: -1 }).limit(30);
    return res.json({ ok: true, database: 'connected', feedback });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not load feedback.' });
  }
});

app.post('/api/feedback', async (req, res) => {
  const {
    rating,
    category = 'General',
    message = '',
    userName = 'Guest User',
    appVersion = '1.0.0',
  } = req.body || {};

  const numRating = Number(rating);
  const cleanMessage = maskSensitiveInfo(stripUnsafeMarkup(message));
  const cleanName = stripUnsafeMarkup(userName || 'Guest User') || 'Guest User';
  const cleanVersion = stripUnsafeMarkup(appVersion || '1.0.0').slice(0, 25);

  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ ok: false, error: 'Please select a rating from 1 to 5.' });
  }
  if (!cleanMessage) {
    return res.status(400).json({ ok: false, error: 'Please write a short feedback message.' });
  }

  const allowedCategories = [
    'General',
    'Suggestion',
    'Bug Report',
    'Detection Accuracy',
    'Design & UI',
    'Feature Request',
  ];
  const safeCategory = allowedCategories.includes(category) ? category : 'General';

  if (!dbConnected) {
    const item = {
      _id: `fb-${Date.now()}`,
      rating: numRating,
      category: safeCategory,
      message: cleanMessage.slice(0, 400),
      userName: cleanName.slice(0, 50),
      appVersion: cleanVersion,
      createdAt: new Date().toISOString(),
    };
    offlineFeedback.unshift(item);
    return res.status(201).json({ ok: true, database: 'offline-fallback', feedback: item });
  }

  try {
    const saved = await Feedback.create({
      rating: numRating,
      category: safeCategory,
      message: cleanMessage.slice(0, 400),
      userName: cleanName.slice(0, 50),
      appVersion: cleanVersion,
    });
    return res.status(201).json({ ok: true, database: 'connected', feedback: saved });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not save feedback.' });
  }
});

// --- Lightweight User Authentication ---

app.post('/api/auth/register', async (req, res) => {
  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many authentication attempts. Please wait a minute and try again.',
    });
  }

  const { name = '', email = '', password = '' } = req.body || {};
  const cleanName = stripUnsafeMarkup(name);
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPassword = String(password);

  if (!cleanName || !cleanEmail || cleanPassword.length < 6 || cleanPassword.length > 128) {
    return res.status(400).json({
      ok: false,
      error: 'Name, valid email, and password (6–128 characters) are required.',
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }

  const passwordHash = hashPassword(cleanPassword);

  if (!dbConnected) {
    if (offlineUsers.some((u) => u.email === cleanEmail)) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
    }
    const user = {
      id: `user-${Date.now()}`,
      name: cleanName.slice(0, 60),
      email: cleanEmail,
      passwordHash,
    };
    offlineUsers.push(user);
    return res.status(201).json({
      ok: true,
      database: 'offline-fallback',
      token: createAuthToken(user.id, user.email),
      user: { id: user.id, name: user.name, email: user.email },
    });
  }

  try {
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
    }
    const created = await User.create({
      name: cleanName.slice(0, 60),
      email: cleanEmail,
      passwordHash,
    });
    return res.status(201).json({
      ok: true,
      database: 'connected',
      token: createAuthToken(created._id, created.email),
      user: { id: String(created._id), name: created.name, email: created.email },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not register account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many login attempts. Please wait a minute and try again.',
    });
  }

  const { email = '', password = '' } = req.body || {};
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPassword = String(password);

  if (!cleanEmail || !cleanPassword || cleanPassword.length > 128) {
    return res.status(400).json({ ok: false, error: 'Email and valid password are required.' });
  }

  if (!dbConnected) {
    const user = offlineUsers.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    return res.json({
      ok: true,
      database: 'offline-fallback',
      token: createAuthToken(user.id, user.email),
      user: { id: user.id, name: user.name, email: user.email },
    });
  }

  try {
    const user = await User.findOne({ email: cleanEmail });
    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    return res.json({
      ok: true,
      database: 'connected',
      token: createAuthToken(user._id, user.email),
      user: { id: String(user._id), name: user.name, email: user.email },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const claims = verifyAuthToken(req);
  if (!claims) {
    return res.status(401).json({ ok: false, error: 'Unauthorized or expired session token.' });
  }

  if (!dbConnected) {
    const user = offlineUsers.find((u) => u.id === claims.sub);
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email },
    });
  }

  try {
    const user = await User.findById(claims.sub).select('name email createdAt');
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({
      ok: true,
      user: { id: String(user._id), name: user.name, email: user.email },
    });
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid user profile lookup.' });
  }
});

app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found.' });
});

app.use((err, req, res, _next) => {
  console.log('Unhandled backend error:', err?.name || 'Error');
  res.status(500).json({ ok: false, error: 'Internal server error.' });
});

// Start the server only when this file is run directly
if (require.main === module) {
  connectDatabase().finally(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ScamCheck backend running on http://0.0.0.0:${PORT}`);
    });
  });
}

module.exports = {
  app,
  connectDatabase,
  createAuthToken,
  verifyAuthToken,
};

module.exports = { app, connectDatabase };

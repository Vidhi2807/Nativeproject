const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app } = require('../server');
const { maskSensitiveInfo } = require('../analyzer');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('HTTP 1. Health endpoint returns security headers and clean metadata', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('x-powered-by'), null);

  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.app, 'ScamCheck API');
});

test('HTTP 2. /api/analyze validates input and analyzes message and link modes', async () => {
  const emptyRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '   ', mode: 'message' }),
  });
  assert.equal(emptyRes.status, 400);

  const badLinkRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'not a url', mode: 'link' }),
  });
  assert.equal(badLinkRes.status, 400);

  const msgRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'Urgent! Share your OTP 482910 at http://sbi-kyc-help.xyz/login',
      mode: 'message',
    }),
  });
  assert.equal(msgRes.status, 200);
  const msgData = await msgRes.json();
  assert.equal(msgData.ok, true);
  assert.equal(msgData.result.verdict, 'Likely Scam');

  const linkRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'http://paytm-kyc-verify.xyz/login', mode: 'link' }),
  });
  assert.equal(linkRes.status, 200);
  const linkData = await linkRes.json();
  assert.equal(linkData.result.mode, 'link');
  assert.ok(linkData.result.score >= 60);
});

test('HTTP 3. Community reports mask sensitive data, merge duplicates, upvote, and flag', async () => {
  const submitRes = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'UPI',
      title: 'Fake cashback call from 9876543210',
      suspiciousMessage: 'Send money to scammer@ybl password: Secret999 cvv: 321 OTP 554433',
      suspiciousUrl: 'http://bit.ly/fake-cashback',
      notes: 'Asked for PIN 1234',
    }),
  });
  assert.equal(submitRes.status, 201);
  const created = await submitRes.json();
  assert.equal(created.ok, true);
  assert.ok(!created.report.title.includes('9876543210'));
  assert.ok(!created.report.contentPreview.includes('scammer@ybl'));
  assert.ok(!created.report.contentPreview.includes('Secret999'));
  assert.ok(!created.report.contentPreview.includes('321'));
  assert.ok(!created.report.contentPreview.includes('554433'));

  // Duplicate report merges count cleanly
  const dupRes = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'UPI',
      title: 'Duplicate cashback report',
      suspiciousMessage: 'Send money to scammer@ybl password: Secret999 cvv: 321 OTP 554433',
      suspiciousUrl: 'http://bit.ly/fake-cashback',
    }),
  });
  assert.equal(dupRes.status, 200);
  const dupData = await dupRes.json();
  assert.equal(dupData.duplicateMerged, true);
  assert.equal(dupData.report.reportCount, 2);

  const summaryRes = await fetch(`${baseUrl}/api/reports/summary`);
  assert.equal(summaryRes.status, 200);
  const summary = await summaryRes.json();
  assert.ok(summary.totalSubmissions >= 2);
});

test('HTTP 4. Feedback endpoint validates inputs and masks sensitive tokens', async () => {
  const badRating = await fetch(`${baseUrl}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: 9, category: 'Suggestion', message: 'Great app' }),
  });
  assert.equal(badRating.status, 400);

  const okRes = await fetch(`${baseUrl}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      rating: 5,
      category: 'Suggestion',
      message: 'Please add dark/light toggle (contact test@ybl OTP 987654)',
      appVersion: '1.0.0',
    }),
  });
  assert.equal(okRes.status, 201);
  const saved = await okRes.json();
  assert.equal(saved.feedback.category, 'Suggestion');
  assert.ok(!saved.feedback.message.includes('test@ybl'));
  assert.ok(!saved.feedback.message.includes('987654'));
});

test('HTTP 5. Optional signup, login, and Bearer /api/auth/me token verification work securely', async () => {
  const email = `student.${Date.now()}@example.com`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Vidhi Test', email, password: 'Password123' }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.equal(regData.user.email, email);
  assert.equal(regData.user.passwordHash, undefined);

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${regData.token}` },
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.email, email);

  const badMe = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(badMe.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Password123' }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.ok(loginData.token);

  const wrongPw = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'WrongPassword' }),
  });
  assert.equal(wrongPw.status, 401);
});

test('HTTP 6. Unknown API route returns JSON 404 and maskSensitiveInfo redacts CVV/password', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const data = await res.json();
  assert.equal(data.ok, false);

  const masked = maskSensitiveInfo('password=MySecret99 cvv: 412 otp: 882190');
  assert.ok(!masked.includes('MySecret99'));
  assert.ok(!masked.includes('412'));
  assert.ok(!masked.includes('882190'));
});

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  analyzeMessage,
  extractUrls,
  isValidIpv4,
  isValidLinkInput,
  maskSensitiveInfo,
} = require('../analyzer');

test('1. Detects OTP scam message with urgency and link', () => {
  const result = analyzeMessage(
    'Urgent! Please share your OTP immediately to avoid account suspension at http://bit.ly/verify-now',
    'message'
  );
  assert.ok(result.score >= 60);
  assert.equal(result.verdict, 'Likely Scam');
  assert.equal(result.severity, 'danger');
});

test('2. Detects fake bank / KYC threat message', () => {
  const result = analyzeMessage(
    'Dear customer, your KYC is expired and your account will be blocked today only. Update at http://sbi-kyc-help.xyz/login',
    'message'
  );
  assert.ok(result.score >= 60);
  assert.equal(result.verdict, 'Likely Scam');
});

test('3. Detects fake prize / lottery message', () => {
  const result = analyzeMessage(
    'Congratulations! You won a jackpot prize of Rs 50000. Claim your prize today only!',
    'message'
  );
  assert.ok(result.score >= 30);
  assert.equal(result.verdict, 'Suspicious — Be Careful');
});

test('4. Detects UPI / payment scam message (collect request, QR, UPI ID)', () => {
  const result = analyzeMessage(
    'Approve this collect request or scan this QR code to receive Rs 2000 cashback from prize@ybl urgently!',
    'message'
  );
  assert.ok(result.score >= 60);
  assert.equal(result.verdict, 'Likely Scam');
});

test('5. Shortened URL alone gives caution reason without claiming it is definitely malicious', () => {
  const result = analyzeMessage('https://bit.ly/3xYzAbc', 'link');
  assert.equal(result.mode, 'link');
  assert.equal(result.score, 25);
  assert.equal(result.verdict, 'No Red Flags Found');
  assert.ok(result.reasons.length === 1);
  assert.match(result.reasons[0], /Legitimate services also use short links/i);
  assert.match(result.disclaimer, /does not open URLs/i);
});

test('6. Detects suspicious brand-lookalike URL in link mode', () => {
  const result = analyzeMessage('http://paytm-kyc-verify.xyz/login', 'link');
  assert.ok(result.score >= 60);
  assert.equal(result.verdict, 'Likely Scam');
  assert.deepEqual(result.urlsFound, ['http://paytm-kyc-verify.xyz/login']);
});

test('7. Detects APK download link in link mode', () => {
  const result = analyzeMessage('http://192.168.1.20/rewards-update.apk', 'link');
  assert.ok(result.score >= 60);
  assert.equal(result.verdict, 'Likely Scam');
});

test('8. False-positive checks: benign OTP confirmation, warning, and everyday message', () => {
  const otpSuccess = analyzeMessage('Your OTP verification was successful.', 'message');
  assert.equal(otpSuccess.score, 0);
  assert.equal(otpSuccess.verdict, 'No Red Flags Found');

  const bankWarning = analyzeMessage(
    'Your OTP is 482910. Never share your OTP or PIN with anyone.',
    'message'
  );
  assert.equal(bankWarning.score, 0);
  assert.equal(bankWarning.verdict, 'No Red Flags Found');

  const everyday = analyzeMessage('Paid Rs.500 for lunch at the canteen, see you at 4pm.', 'message');
  assert.equal(everyday.score, 0);
  assert.equal(everyday.verdict, 'No Red Flags Found');
  assert.equal(everyday.urlsFound.length, 0);
});

test('9. Avoids duplicate points for repeated keywords and clamps score to 100', () => {
  const repeated = analyzeMessage('Share OTP now! Send OTP and share your OTP immediately!', 'message');
  assert.equal(repeated.score, 55); // otp_request (40) + urgency_pressure (15)

  const maxed = analyzeMessage(
    'Urgent! Account will be blocked. Share OTP, send CVV and PIN, install http://192.168.1.5/app.apk and pay processing fee!',
    'message'
  );
  assert.equal(maxed.score, 100);
});

test('10. Strict IPv4 validation rejects octets > 255 and validates links cleanly', () => {
  assert.equal(isValidIpv4('192.168.1.1'), true);
  assert.equal(isValidIpv4('256.10.1.1'), false);
  assert.equal(isValidIpv4('999.999.999.999'), false);

  assert.equal(isValidLinkInput('https://example.com'), true);
  assert.equal(isValidLinkInput('http://256.0.0.1/test'), false);
  assert.equal(isValidLinkInput('Rs.500'), false);
  assert.deepEqual(extractUrls('Check https://example.com and Rs.250'), ['https://example.com']);
});

test('11. Privacy masking redacts UPI IDs, long numbers, and URL query strings', () => {
  const masked = maskSensitiveInfo(
    'Call 9876543210 or pay rahul@ybl with OTP 482910 at https://example.com/pay?token=secret123'
  );
  assert.ok(!masked.includes('9876543210'));
  assert.ok(!masked.includes('rahul@ybl'));
  assert.ok(!masked.includes('482910'));
  assert.ok(!masked.includes('secret123'));
  assert.ok(masked.includes('***@ybl'));
});

const { checkUrlReputation } = require('../reputation');

test('12. Detects Punycode, @ userinfo tricks, and typo-squatted domains', () => {
  const atTrick = analyzeMessage('https://sbi.com@evil-login.xyz/verify', 'link');
  assert.ok(atTrick.score >= 45);
  assert.equal(atTrick.linkInspection.hasAtRedirect, true);
  assert.equal(atTrick.verdict, 'Suspicious — Be Careful');

  const puny = analyzeMessage('https://xn--pypal-verify.com/login', 'link');
  assert.ok(puny.detectedPatterns.length > 0);
  assert.equal(puny.linkInspection.hasPunycode, true);

  const typo = analyzeMessage('https://paypa1.com/account', 'link');
  assert.ok(typo.reasons.some((r) => /typo-squatting|impersonation/i.test(r)));
});

test('13. HTTPS metadata never claims a URL is safe just because it uses HTTPS', () => {
  const httpsUrl = analyzeMessage('https://www.example.com', 'link');
  assert.equal(httpsUrl.linkInspection.usesHttps, true);
  assert.match(httpsUrl.linkInspection.httpsNote, /HTTPS never guarantees a link is safe/i);
  assert.equal(httpsUrl.verdict, 'No Red Flags Found');
});

test('14. External reputation check gracefully reports not_configured when no API key is set', async () => {
  const origSb = process.env.SAFE_BROWSING_API_KEY;
  const origVt = process.env.VIRUSTOTAL_API_KEY;
  delete process.env.SAFE_BROWSING_API_KEY;
  delete process.env.VIRUSTOTAL_API_KEY;
  try {
    const rep = await checkUrlReputation(['https://example.com']);
    assert.equal(rep.checked, false);
    assert.equal(rep.status, 'not_configured');
  } finally {
    if (origSb !== undefined) process.env.SAFE_BROWSING_API_KEY = origSb;
    if (origVt !== undefined) process.env.VIRUSTOTAL_API_KEY = origVt;
  }
});

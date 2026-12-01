// Rule-based scam detection engine for ScamCheck (preliminary educational rules)

const SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'ow.ly',
  'is.gd',
  'tiny.cc',
];

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.click', '.tk', '.ml', '.ga', '.cf', '.buzz', '.loan'];

const BRAND_LOOKALIKE_PATTERNS = [
  /paypa[l1][-_.]?(verify|secure|login|update|support)/i,
  /amaz[o0]n[-_.]?(prize|gift|verify|login|support)/i,
  /g[o0]{2}gle[-_.]?(prize|verify|security|support)/i,
  /(sbi|hdfc|icici|axis|kotak|paytm|phonepe|gpay)[-_.]?(kyc|verify|update|help|support|reward)/i,
  /whatsapp[-_.]?(prize|gift|winner|verify)/i,
  /netfl[i1]x[-_.]?(billing|update|verify)/i,
];

// Extract URLs from any message text (supports http/https, www, IPv4 links, and domain links)
function extractUrls(text) {
  if (!text || typeof text !== 'string') return [];

  const urlRegex =
    /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/[^\s<>()]*)?|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s<>()]*)?/gi;
  const matches = text.match(urlRegex) || [];

  // Clean trailing punctuation like periods or commas and deduplicate
  const cleaned = matches
    .map((item) => item.replace(/[.,!?;:'")]+$/, ''))
    .filter((item) => item.includes('.') && !item.includes('@'));

  return [...new Set(cleaned)];
}

// Validate whether a standalone input looks like a real URL
function isValidLinkInput(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname;
    const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
    const isDomain = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host);
    return isIpv4 || isDomain;
  } catch {
    return false;
  }
}

// Inspect extracted URLs for shortened domains, IP addresses, APK downloads, or brand lookalikes
function inspectUrls(urls) {
  const urlFindings = [];

  for (const rawUrl of urls) {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let hostname = '';
    let pathname = '';

    try {
      const parsed = new URL(normalized);
      hostname = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    } catch {
      continue;
    }

    if (SHORTENER_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`))) {
      urlFindings.push({
        id: 'shortened_url',
        points: 25,
        reason: `Uses a shortened link (${hostname}) that hides the real destination.`,
        pattern: rawUrl,
      });
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      urlFindings.push({
        id: 'ip_url',
        points: 25,
        reason: `Link uses a raw IP address (${hostname}) instead of a trusted domain name.`,
        pattern: rawUrl,
      });
    }

    if (pathname.endsWith('.apk')) {
      urlFindings.push({
        id: 'apk_url',
        points: 35,
        reason: 'Link points directly to an Android APK installer outside the Play Store.',
        pattern: rawUrl,
      });
    }

    if (BRAND_LOOKALIKE_PATTERNS.some((regex) => regex.test(hostname) || regex.test(normalized))) {
      urlFindings.push({
        id: 'brand_lookalike_url',
        points: 25,
        reason: `Domain (${hostname}) mimics a well-known brand or banking portal.`,
        pattern: rawUrl,
      });
    }

    if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
      urlFindings.push({
        id: 'suspicious_tld',
        points: 15,
        reason: `Domain uses a high-risk extension (${hostname.slice(hostname.lastIndexOf('.'))}).`,
        pattern: rawUrl,
      });
    }

    if (/^http:\/\//i.test(rawUrl) && /(login|verify|kyc|bank|upi|otp|claim)/i.test(rawUrl)) {
      urlFindings.push({
        id: 'insecure_http',
        points: 15,
        reason: 'Sensitive verification or payment link uses unencrypted HTTP instead of HTTPS.',
        pattern: rawUrl,
      });
    }
  }

  return urlFindings;
}

const TEXT_RULES = [
  {
    id: 'otp_request',
    points: 40,
    regex: /\b(otp|one[\s-]?time[\s-]?password|verification\s*code|6[\s-]?digit\s*code)\b/i,
    reason: 'Asks for or mentions sharing an OTP / verification code.',
  },
  {
    id: 'credentials_request',
    points: 40,
    regex: /\b(pin|cvv|atm\s*pin|upi\s*pin|password|passcode|mpin|card\s*number)\b/i,
    reason: 'Requests sensitive credentials such as a PIN, CVV, or password.',
  },
  {
    id: 'apk_install',
    points: 35,
    regex: /(\.apk\b|\b(install|download)\s+(this\s+)?(app|apk|file)\b|\b(anydesk|teamviewer|quicksupport)\b)/i,
    reason: 'Asks you to install an unknown APK or remote screen-sharing app.',
  },
  {
    id: 'fake_prize',
    points: 25,
    regex: /\b(won|winner|lottery|jackpot|lucky\s*draw|claim\s*(your\s*)?(prize|reward|cash|gift)|free\s*(iphone|cash)|guaranteed\s*(profit|return))\b/i,
    reason: 'Promises an unexpected prize, lottery win, or unrealistic reward.',
  },
  {
    id: 'account_threat',
    points: 20,
    regex: /\b(account\s*(will\s*be\s*|is\s*)?(blocked|suspended|frozen|closed|deactivated)|kyc\s*(pending|expired|update|verify)|sim\s*(will\s*be\s*)?blocked)\b/i,
    reason: 'Threatens account suspension, SIM deactivation, or urgent KYC blocking.',
  },
  {
    id: 'urgency_pressure',
    points: 15,
    regex: /\b(urgent|immediately|right\s*now|within\s*\d+\s*(min|minute|minutes|hr|hour|hours)|last\s*warning|act\s*fast|today\s*only|expires\s*soon)\b/i,
    reason: 'Creates artificial time pressure to rush your decision.',
  },
  {
    id: 'payment_request',
    points: 20,
    regex: /\b(processing\s*fee|registration\s*fee|pay\s*(rs\.?|inr|\$)?\s*\d+|send\s*money|scan\s*(this\s*)?qr\s*to\s*receive)\b/i,
    reason: 'Asks for an upfront fee or QR scan to release money or a prize.',
  },
];

function getVerdict(score) {
  if (score >= 60) {
    return {
      verdict: 'Likely Scam',
      severity: 'danger',
      summary: 'Multiple high-risk scam patterns were detected in this content.',
      nextSteps: [
        'Do not reply, click any links, or share OTPs, PINs, or card details.',
        'Block and report the sender in your messaging app.',
        'If this claims to be your bank or service, call their official helpline directly.',
      ],
    };
  }

  if (score >= 30) {
    return {
      verdict: 'Suspicious — Be Careful',
      severity: 'warning',
      summary: 'Some warning signs were found. Verify independently before taking action.',
      nextSteps: [
        'Avoid clicking links inside the message; visit the official website or app yourself.',
        'Never send money, fees, or verification codes to unverified contacts.',
        'Double-check the sender number or domain spelling carefully.',
      ],
    };
  }

  return {
    verdict: 'No Red Flags Found',
    severity: 'safe',
    summary: 'Our preliminary rules did not spot common scam patterns, though this is not a 100% safety guarantee.',
    nextSteps: [
      'Still verify who sent the message if it asks for money or personal info.',
      'Check any domain spelling carefully before signing in anywhere.',
      'Remember: new or subtle scams can bypass basic keyword rules.',
    ],
  };
}

function analyzeMessage(rawText, mode = 'message') {
  const text = (rawText || '').trim();
  const urls = extractUrls(text);

  // Use a Map keyed by rule ID so the same warning is never counted twice
  const matchedMap = new Map();

  for (const rule of TEXT_RULES) {
    // Prevent "one-time password" from triggering both OTP and password rules
    const targetText =
      rule.id === 'credentials_request'
        ? text.replace(/one[\s-]?time[\s-]?password/gi, '')
        : text;
    const match = targetText.match(rule.regex);
    if (match && !matchedMap.has(rule.id)) {
      matchedMap.set(rule.id, {
        id: rule.id,
        points: rule.points,
        reason: rule.reason,
        pattern: match[0],
      });
    }
  }

  const urlFindings = inspectUrls(urls);
  for (const finding of urlFindings) {
    if (!matchedMap.has(finding.id)) {
      matchedMap.set(finding.id, finding);
    }
  }

  const findings = Array.from(matchedMap.values());
  const rawScore = findings.reduce((sum, item) => sum + item.points, 0);
  const score = Math.min(100, rawScore);
  const verdictInfo = getVerdict(score);

  return {
    mode,
    score,
    verdict: verdictInfo.verdict,
    severity: verdictInfo.severity,
    summary: verdictInfo.summary,
    reasons: findings.map((item) => item.reason),
    detectedPatterns: findings.map((item) => item.pattern),
    urlsFound: urls,
    nextSteps: verdictInfo.nextSteps,
    disclaimer:
      'Preliminary educational check only. Rule-based detection cannot guarantee that a message or link is 100% safe.',
    analyzedAt: new Date().toISOString(),
  };
}

module.exports = {
  analyzeMessage,
  extractUrls,
  isValidLinkInput,
};

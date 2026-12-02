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
  /paypa[l1][-_.]?(verify|secure|login|update|support)|paypa1/i,
  /amaz[o0]n[-_.]?(prize|gift|verify|login|support)|amaz0n/i,
  /g[o0]{2}gle[-_.]?(prize|verify|security|support)|g00gle/i,
  /micr[o0]s[o0]ft[-_.]?(verify|login|security|support)|micr0soft/i,
  /faceb[o0]{2}k[-_.]?(verify|login|security|appeal)|faceb00k/i,
  /(sbi|hdfc|icici|axis|kotak|paytm|phonepe|gpay|bhim|npci|jio|airtel|irctc|fedex|dhl)[-_.]?(kyc|verify|update|help|support|reward|refund|claim)/i,
  /whatsapp[-_.]?(prize|gift|winner|verify)/i,
  /netfl[i1]x[-_.]?(billing|update|verify)|netfl1x/i,
];

// Validate IPv4 address strictly so every octet is between 0 and 255
function isValidIpv4(host) {
  if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host || '')) {
    return false;
  }
  const octets = host.split('.');
  return octets.every((part) => {
    const num = Number(part);
    return Number.isInteger(num) && num >= 0 && num <= 255;
  });
}

// Extract URLs from any message text (supports http/https, www, IPv4 links, and domain links)
function extractUrls(text) {
  if (!text || typeof text !== 'string') return [];

  const urlRegex =
    /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/[^\s<>()]*)?|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s<>()]*)?/gi;
  const matches = text.match(urlRegex) || [];

  const cleaned = matches
    .map((item) => item.replace(/[.,!?;:'")]+$/, ''))
    .filter((item) => item.includes('.') && !item.includes('@'));

  return [...new Set(cleaned)];
}

// Validate whether a standalone input looks like a real HTTP/HTTPS URL
function isValidLinkInput(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return false;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname;
    if (isValidIpv4(host)) return true;
    return /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host);
  } catch {
    return false;
  }
}

// Build structured domain & HTTPS inspection summary for the primary URL
function buildLinkInspection(urls) {
  if (!urls || urls.length === 0) return null;

  const rawUrl = urls[0];
  const hasExplicitHttp = /^http:\/\//i.test(rawUrl);
  const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;

  try {
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();
    const usesHttps = !hasExplicitHttp && parsed.protocol === 'https:';
    const parts = hostname.split('.').filter(Boolean);
    const tld = isValidIpv4(hostname) ? 'IPv4' : parts.length >= 2 ? `.${parts[parts.length - 1]}` : '';

    return {
      url: rawUrl,
      hostname,
      protocol: usesHttps ? 'https' : 'http',
      usesHttps,
      httpsNote: usesHttps
        ? 'Uses HTTPS encryption in transit only. Phishing sites can also use HTTPS, so HTTPS never guarantees a link is safe.'
        : 'Uses unencrypted HTTP. Avoid entering OTPs, passwords, or payment details.',
      tld,
      subdomainCount: isValidIpv4(hostname) ? 0 : Math.max(0, parts.length - 2),
      isShortened: SHORTENER_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`)),
      isIpAddress: isValidIpv4(hostname),
      isApkLink: pathname.endsWith('.apk'),
      hasPunycode: hostname.startsWith('xn--') || hostname.includes('.xn--'),
      hasAtRedirect: Boolean(parsed.username || parsed.password),
    };
  } catch {
    return null;
  }
}

// Inspect URLs using pattern-based checks (never opens URLs)
function inspectUrls(urls) {
  const urlFindings = [];

  for (const rawUrl of urls) {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let hostname = '';
    let pathname = '';
    let fullUrl = '';
    let hasUserinfo = false;

    try {
      const parsed = new URL(normalized);
      hostname = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
      fullUrl = parsed.href.toLowerCase();
      hasUserinfo = Boolean(parsed.username || parsed.password);
    } catch {
      continue;
    }

    if (hasUserinfo) {
      urlFindings.push({
        id: 'at_userinfo_redirect',
        points: 30,
        reason: `URL uses "@" before the real domain (${hostname}), a classic trick to disguise the true destination.`,
        pattern: rawUrl,
      });
    }

    if (hostname.startsWith('xn--') || hostname.includes('.xn--')) {
      urlFindings.push({
        id: 'punycode_url',
        points: 25,
        reason: `Domain (${hostname}) uses Punycode encoding (xn--), which can imitate familiar letters in spoofed links.`,
        pattern: rawUrl,
      });
    }

    if (SHORTENER_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`))) {
      urlFindings.push({
        id: 'shortened_url',
        points: 25,
        reason: `Uses a shortened link (${hostname}) that hides the final destination. Legitimate services also use short links, so verify the sender before opening.`,
        pattern: rawUrl,
      });
    }

    if (isValidIpv4(hostname)) {
      urlFindings.push({
        id: 'ip_url',
        points: 25,
        reason: `Link uses a raw IPv4 address (${hostname}) instead of a recognizable domain name.`,
        pattern: rawUrl,
      });
    }

    if (pathname.endsWith('.apk')) {
      urlFindings.push({
        id: 'apk_url',
        points: 35,
        reason: 'Link points directly to an Android APK installer outside official app stores.',
        pattern: rawUrl,
      });
    }

    if (BRAND_LOOKALIKE_PATTERNS.some((regex) => regex.test(hostname) || regex.test(fullUrl))) {
      urlFindings.push({
        id: 'brand_lookalike_url',
        points: 30,
        reason: `Domain (${hostname}) resembles a banking or popular brand impersonation/typo-squatting pattern.`,
        pattern: rawUrl,
      });
    }

    const hostParts = hostname.split('.').filter(Boolean);
    if (!isValidIpv4(hostname) && hostParts.length >= 4 && /(login|verify|secure|bank|kyc|account|update)/i.test(hostname)) {
      urlFindings.push({
        id: 'deep_subdomain_impersonation',
        points: 20,
        reason: `Uses deeply nested subdomains (${hostname}) alongside verification/login keywords.`,
        pattern: rawUrl,
      });
    }

    if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
      urlFindings.push({
        id: 'suspicious_tld',
        points: 15,
        reason: `Domain uses an uncommon extension (${hostname.slice(hostname.lastIndexOf('.'))}) sometimes seen in spam. This alone does not prove it is malicious.`,
        pattern: rawUrl,
      });
    }

    if (/^http:\/\//i.test(rawUrl) && /(login|verify|kyc|bank|upi|otp|claim|pay)/i.test(rawUrl)) {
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

// Detect actual requests to share or submit an OTP (reduces false positives on confirmations/warnings)
function checkOtpRule(text) {
  const safeOtpNotice =
    /\b(otp\s+(verification|verified)\s+(was\s+)?(successful|completed)|never\s+share\s+(your\s+)?otp|do\s+not\s+share\s+(your\s+)?otp)\b/i;

  const otpRequestRegex =
    /\b(?:(share|send|enter|submit|provide|tell|give|confirm|verify|forward|reply\s+with|type)\s+(?:your\s+|the\s+|this\s+|me\s+)?(otp|one[\s-]?time[\s-]?password|verification\s*code|6[\s-]?digit\s*code)|(otp|one[\s-]?time[\s-]?password|verification\s*code)\s+(?:is\s+)?(required|needed|to\s+(?:unlock|verify|claim|complete)))\b/i;

  const match = text.match(otpRequestRegex);
  if (!match) return null;

  // If the text only warns the user NOT to share their OTP or confirms success without asking for an OTP
  if (safeOtpNotice.test(text) && !/\b(send|enter|submit|provide|forward)\s+(?:your\s+|the\s+)?otp\b/i.test(text)) {
    return null;
  }

  return {
    id: 'otp_request',
    points: 40,
    reason: 'Requests you to share, send, or enter an OTP / verification code.',
    pattern: match[0],
  };
}

// Detect actual requests for PIN, CVV, password, or card details
function checkCredentialsRule(text) {
  // Strip "one-time password" so it doesn't falsely trigger the password rule
  const cleaned = text.replace(/one[\s-]?time[\s-]?password/gi, '');

  const safeCredNotice =
    /\b(never\s+share\s+(your\s+)?(pin|cvv|password|mpin)|do\s+not\s+share\s+(your\s+)?(pin|cvv|password|mpin)|(password|pin)\s+(was\s+)?(changed|updated|reset)\s+successfully)\b/i;

  const credRequestRegex =
    /\b(?:(share|send|enter|submit|provide|give|tell|confirm|verify|type|update)\s+(?:your\s+|the\s+)?(atm\s*pin|upi\s*pin|pin|cvv|password|passcode|mpin|card\s*number|bank\s*login)|(atm\s*pin|upi\s*pin|cvv|mpin|card\s*number)\s*(?:is\s+)?(?:required|needed|:))\b/i;

  const match = cleaned.match(credRequestRegex);
  if (!match) return null;

  if (safeCredNotice.test(cleaned) && !/\b(send|enter|submit|provide)\s+(?:your\s+|the\s+)?(pin|cvv|password|mpin)\b/i.test(cleaned)) {
    return null;
  }

  return {
    id: 'credentials_request',
    points: 40,
    reason: 'Requests sensitive credentials such as a PIN, CVV, MPIN, or password.',
    pattern: match[0],
  };
}

const GENERAL_TEXT_RULES = [
  {
    id: 'apk_install',
    points: 35,
    regex: /(\.apk\b|\b(install|download)\s+(this\s+|the\s+)?(app|apk|file)\b|\b(anydesk|teamviewer|quicksupport)\b)/i,
    reason: 'Asks you to install an unknown APK or remote screen-sharing app.',
  },
  {
    id: 'fake_prize',
    points: 25,
    regex: /\b(you\s+(?:have\s+)?won|winner\s+of|lottery|jackpot|lucky\s*draw|claim\s*(your\s*)?(prize|reward|cashback|gift)|free\s*(iphone|cash)|guaranteed\s*(profit|return))\b/i,
    reason: 'Promises an unexpected prize, lottery win, or unrealistic reward.',
  },
  {
    id: 'account_threat',
    points: 25,
    regex: /\b(account\s*(will\s*be\s*|is\s*)?(blocked|suspended|frozen|closed|deactivated)|kyc\s*(pending|expired|update|verify|verification)|sim\s*(will\s*be\s*)?blocked)\b/i,
    reason: 'Threatens account suspension, SIM deactivation, or urgent KYC blocking.',
  },
  {
    id: 'urgency_pressure',
    points: 15,
    regex: /\b(urgent(?:ly)?|immediately|right\s*now|within\s*\d+\s*(min|minute|minutes|hr|hour|hours)|last\s*warning|act\s*fast|today\s*only|expires\s*soon)\b/i,
    reason: 'Creates artificial time pressure to rush your decision.',
  },
  {
    id: 'upi_payment_scam',
    points: 30,
    regex: /\b(processing\s*fee|registration\s*fee|delivery\s*fee|customs\s*fee|advance\s*fee|approve\s*(the\s*)?(collect|payment)\s*request|collect\s*request|accept\s*(upi|payment)\s*request|scan\s*(this\s*)?qr\s*(code\s*)?to\s*(receive|get|claim)|pay\s*(rs\.?|inr|\$)?\s*\d+\s*(to\s*(claim|receive|unlock|verify))|send\s*(money|payment)\s*(to\s*)?(?:this\s*)?upi)\b/i,
    reason: 'Contains UPI or payment scam cues such as advance fees, collect requests, or scanning a QR code to receive money.',
  },
  {
    id: 'upi_handle_pressure',
    points: 20,
    regex: /\b[a-z0-9._-]{2,}@(okicici|okhdfcbank|okaxis|oksbi|ybl|ibl|axl|paytm|upi)\b/i,
    onlyWhenCombinedWith: /\b(pay|send|transfer|fee|claim|prize|urgent|refund|collect)\b/i,
    reason: 'Mentions a UPI ID alongside a payment, refund, or prize claim request.',
  },
];

function getVerdict(score) {
  if (score >= 60) {
    return {
      verdict: 'Likely Scam',
      severity: 'danger',
      summary: 'Multiple high-risk scam patterns were detected in this content.',
      avoidActions: [
        'Do not share OTP, PIN, CVV, passwords, or banking details.',
        'Do not pay any processing fee or approve UPI collect requests.',
        'Do not click suspicious links or install APK or screen-sharing apps.',
      ],
      nextSteps: [
        'Delete or ignore the message and block the sender.',
        'If this claims to be your bank, call the official number on the back of your card.',
        'Report the scam to warn others or dial 1930 if money was already sent.',
      ],
    };
  }

  if (score >= 30) {
    return {
      verdict: 'Suspicious — Be Careful',
      severity: 'warning',
      summary: 'Some warning signs were found. Verify independently before taking action.',
      avoidActions: [
        'Avoid tapping links directly inside the message.',
        'Avoid sending advance fees, personal IDs, or verification codes.',
        'Do not rush because of fake deadlines or threats.',
      ],
      nextSteps: [
        'Open the official app or website yourself to verify any account notice.',
        'Double-check the sender details and domain spelling carefully.',
        'Ask a trusted friend or family member if you are unsure.',
      ],
    };
  }

  return {
    verdict: 'No Red Flags Found',
    severity: 'safe',
    summary: 'Our preliminary rules did not spot common scam patterns, though this is not a 100% safety guarantee.',
    avoidActions: [
      'Avoid assuming any unknown message is 100% safe.',
      'Never share OTPs, PINs, or passwords even if the sender sounds polite.',
    ],
    nextSteps: [
      'Still verify who sent the message if it asks for money or personal info.',
      'Check domain spelling carefully before signing in anywhere.',
      'Remember: new or subtle scams can bypass basic keyword rules.',
    ],
  };
}

// Mask sensitive personal details before storing summaries in MongoDB
function maskSensitiveInfo(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';

  return rawText
    // Strip URL query strings to avoid storing personal tokens
    .replace(/(https?:\/\/[^\s?]+)\?[^\s]+/gi, '$1?[QUERY_REDACTED]')
    // Mask explicit password, passcode, mpin, pin, otp, or secret credentials
    .replace(/\b(password|passcode|mpin|pin|otp|secret)\s*(?:is|:|=|-)\s*([^\s,;]{3,})/gi, '$1: [REDACTED]')
    // Mask 3-4 digit CVV/CVC security codes
    .replace(/\b(cvv|cvc)\s*(?:is|:|=|-)?\s*\d{3,4}\b/gi, '$1: [REDACTED]')
    // Mask UPI IDs and email addresses (e.g., rahul@ybl -> ***@ybl)
    .replace(/\b[a-z0-9._-]+@([a-z0-9.-]+)/gi, '***@$1')
    // Mask spaced or hyphenated card/account numbers
    .replace(/\b(?:\d{4}[\s-]){2,3}\d{3,4}\b/g, '[REDACTED]')
    // Mask numeric sequences >= 4 digits (phone numbers, card numbers, OTPs)
    .replace(/\b\d{4,}\b/g, '[REDACTED]');
}

function analyzeMessage(rawText, mode = 'message') {
  const text = (rawText || '').trim();
  const matchedMap = new Map();

  if (mode === 'link') {
    const urls = isValidLinkInput(text) ? [text] : extractUrls(text);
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
      mode: 'link',
      score,
      verdict: verdictInfo.verdict,
      severity: verdictInfo.severity,
      summary: verdictInfo.summary,
      reasons: findings.map((item) => item.reason),
      detectedPatterns: findings.map((item) => item.pattern),
      findings: findings.map(({ id, points, reason, pattern }) => ({
        id,
        points,
        reason,
        pattern,
      })),
      urlsFound: urls,
      linkInspection: buildLinkInspection(urls),
      avoidActions: verdictInfo.avoidActions,
      nextSteps: verdictInfo.nextSteps,
      disclaimer:
        'Pattern-based educational check only. ScamCheck does not open URLs or check live threat-intelligence databases, and cannot guarantee any link is 100% safe.',
      analyzedAt: new Date().toISOString(),
    };
  }

  // Message mode: analyze both message text rules and any embedded URLs
  const urls = extractUrls(text);

  const otpFinding = checkOtpRule(text);
  if (otpFinding) {
    matchedMap.set(otpFinding.id, otpFinding);
  }

  const credFinding = checkCredentialsRule(text);
  if (credFinding) {
    matchedMap.set(credFinding.id, credFinding);
  }

  for (const rule of GENERAL_TEXT_RULES) {
    if (rule.onlyWhenCombinedWith && !rule.onlyWhenCombinedWith.test(text)) {
      continue;
    }
    const match = text.match(rule.regex);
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
    mode: 'message',
    score,
    verdict: verdictInfo.verdict,
    severity: verdictInfo.severity,
    summary: verdictInfo.summary,
    reasons: findings.map((item) => item.reason),
    detectedPatterns: findings.map((item) => item.pattern),
    findings: findings.map(({ id, points, reason, pattern }) => ({
      id,
      points,
      reason,
      pattern,
    })),
    urlsFound: urls,
    linkInspection: buildLinkInspection(urls),
    avoidActions: verdictInfo.avoidActions,
    nextSteps: verdictInfo.nextSteps,
    disclaimer:
      'Preliminary educational check only. Rule-based and pattern-based detection cannot guarantee that a message or link is 100% safe.',
    analyzedAt: new Date().toISOString(),
  };
}

module.exports = {
  analyzeMessage,
  extractUrls,
  getVerdict,
  isValidIpv4,
  isValidLinkInput,
  maskSensitiveInfo,
};

// Optional external URL reputation lookup (Google Safe Browsing v4 or VirusTotal v3).
// Never opens or fetches the target URL itself; only queries the reputation API if configured.

async function checkWithGoogleSafeBrowsing(urls, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const response = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          client: { clientId: 'scamcheck-app', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: urls.map((u) => ({ url: u })),
          },
        }),
      }
    );

    if (!response.ok) {
      return {
        checked: false,
        provider: 'Google Safe Browsing',
        status: 'unavailable',
        flaggedUrls: [],
        details: `Reputation API returned status ${response.status}; using local URL pattern analysis.`,
      };
    }

    const data = await response.json();
    const matches = Array.isArray(data.matches) ? data.matches : [];
    const flaggedUrls = [...new Set(matches.map((m) => m.threat?.url).filter(Boolean))];

    return {
      checked: true,
      provider: 'Google Safe Browsing',
      status: flaggedUrls.length > 0 ? 'flagged' : 'clean',
      flaggedUrls,
      details:
        flaggedUrls.length > 0
          ? `Flagged by Google Safe Browsing (${matches.map((m) => m.threatType).join(', ')}).`
          : 'No threat matches found in Google Safe Browsing (note: brand-new scams may not yet be listed).',
    };
  } catch {
    return {
      checked: false,
      provider: 'Google Safe Browsing',
      status: 'unavailable',
      flaggedUrls: [],
      details: 'Could not reach Google Safe Browsing; falling back to local URL pattern analysis.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function checkWithVirusTotal(urls, apiKey) {
  const targetUrl = urls[0];
  if (!targetUrl) {
    return {
      checked: false,
      provider: 'VirusTotal',
      status: 'skipped',
      flaggedUrls: [],
      details: 'No URL provided for reputation lookup.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const urlId = Buffer.from(targetUrl).toString('base64').replace(/=+$/, '');
    const response = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      method: 'GET',
      headers: { 'x-apikey': apiKey },
      signal: controller.signal,
    });

    if (response.status === 404) {
      return {
        checked: true,
        provider: 'VirusTotal',
        status: 'unknown',
        flaggedUrls: [],
        details: 'URL has no prior VirusTotal report yet; rely on local pattern checks.',
      };
    }

    if (!response.ok) {
      return {
        checked: false,
        provider: 'VirusTotal',
        status: 'unavailable',
        flaggedUrls: [],
        details: `VirusTotal returned status ${response.status}; using local URL pattern analysis.`,
      };
    }

    const data = await response.json();
    const stats = data?.data?.attributes?.last_analysis_stats || {};
    const maliciousCount = (stats.malicious || 0) + (stats.suspicious || 0);

    return {
      checked: true,
      provider: 'VirusTotal',
      status: maliciousCount > 0 ? 'flagged' : 'clean',
      flaggedUrls: maliciousCount > 0 ? [targetUrl] : [],
      details:
        maliciousCount > 0
          ? `Flagged by ${maliciousCount} security engine(s) on VirusTotal.`
          : 'No malicious engines flagged this URL on VirusTotal (not a guarantee against newly created links).',
    };
  } catch {
    return {
      checked: false,
      provider: 'VirusTotal',
      status: 'unavailable',
      flaggedUrls: [],
      details: 'Could not reach VirusTotal; falling back to local URL pattern analysis.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function checkUrlReputation(urls = []) {
  const normalizedUrls = (urls || [])
    .filter(Boolean)
    .map((u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`));

  if (normalizedUrls.length === 0) {
    return {
      checked: false,
      provider: null,
      status: 'no_urls',
      flaggedUrls: [],
      details: 'No URL found to check.',
    };
  }

  const safeBrowsingKey = (process.env.SAFE_BROWSING_API_KEY || '').trim();
  if (safeBrowsingKey) {
    return checkWithGoogleSafeBrowsing(normalizedUrls, safeBrowsingKey);
  }

  const virusTotalKey = (process.env.VIRUSTOTAL_API_KEY || '').trim();
  if (virusTotalKey) {
    return checkWithVirusTotal(normalizedUrls, virusTotalKey);
  }

  return {
    checked: false,
    provider: null,
    status: 'not_configured',
    flaggedUrls: [],
    details:
      'External reputation API not configured (optional: set SAFE_BROWSING_API_KEY or VIRUSTOTAL_API_KEY in backend/.env). Using local domain & pattern analysis.',
  };
}

module.exports = {
  checkUrlReputation,
};

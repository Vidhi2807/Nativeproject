
import { analyzeMessageLocally } from '../utils/scamAnalyzer';

// Render deployed backend URL
export const DEFAULT_API_URL = 'https://nativeproject-b6w9.onrender.com';

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    const data = await response.json();
    return { response, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Analyze message or link
export async function analyzeContent({
  text,
  mode = 'message',
  useBackend = true,
  apiUrl = DEFAULT_API_URL,
}) {
  if (!useBackend) {
    return {
      source: 'local',
      result: analyzeMessageLocally(text, mode),
    };
  }

  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/analyze`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, mode }),
      }
    );

    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Analysis request failed');
    }

    return {
      source: 'backend',
      result: data.result,
    };
  } catch (error) {
    return {
      source: 'local',
      fallbackReason: error.message,
      result: analyzeMessageLocally(text, mode),
    };
  }
}

// Check backend health
export async function fetchServerHealth(apiUrl = DEFAULT_API_URL) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/health`,
      {},
      5000
    );

    if (!response.ok || !data.ok) {
      return { ok: false, database: 'unreachable' };
    }

    return data;
  } catch {
    return { ok: false, database: 'unreachable' };
  }
}

// Fetch server statistics
export async function fetchServerStats(apiUrl = DEFAULT_API_URL) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/stats`
    );

    if (!response.ok || !data.ok) return null;
    return data;
  } catch {
    return null;
  }
}

// Fetch community reports
export async function fetchCommunityReports(
  apiUrl = DEFAULT_API_URL,
  category = 'All'
) {
  try {
    const query =
      category && category !== 'All'
        ? `?category=${encodeURIComponent(category)}`
        : '';

    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/reports${query}`
    );

    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Failed to load reports');
    }

    return {
      ok: true,
      reports: data.reports || [],
      source: 'backend',
    };
  } catch {
    return { ok: false, reports: [], source: 'local' };
  }
}

// Fetch community summary
export async function fetchCommunitySummary(apiUrl = DEFAULT_API_URL) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/reports/summary`
    );

    if (!response.ok || !data.ok) return null;
    return data;
  } catch {
    return null;
  }
}

// Submit community report
export async function submitCommunityReport(
  apiUrl = DEFAULT_API_URL,
  payload
) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/reports`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        status: response.status,
        error: data.error || 'Could not submit report',
      };
    }

    return {
      ok: true,
      report: data.report,
      duplicateMerged: Boolean(data.duplicateMerged),
      statusMessage: data.statusMessage,
      source: 'backend',
    };
  } catch (error) {
    return {
      ok: false,
      networkError: true,
      error: error.message,
    };
  }
}

// Flag community report
export async function flagCommunityReport(
  apiUrl = DEFAULT_API_URL,
  id
) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/reports/${encodeURIComponent(id)}/flag`,
      { method: 'POST' }
    );

    if (!response.ok || !data.ok) return null;
    return data.report;
  } catch {
    return null;
  }
}

// Upvote community report
export async function upvoteCommunityReport(
  apiUrl = DEFAULT_API_URL,
  id
) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/reports/${encodeURIComponent(id)}/upvote`,
      { method: 'POST' }
    );

    if (!response.ok || !data.ok) return null;
    return data.report;
  } catch {
    return null;
  }
}

// Fetch feedback
export async function fetchFeedbackList(apiUrl = DEFAULT_API_URL) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/feedback`
    );

    if (!response.ok || !data.ok) {
      throw new Error('Failed to load feedback');
    }

    return {
      ok: true,
      feedback: data.feedback || [],
      source: 'backend',
    };
  } catch {
    return { ok: false, feedback: [], source: 'local' };
  }
}

// Submit user feedback
export async function submitUserFeedback(
  apiUrl = DEFAULT_API_URL,
  payload
) {
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/feedback`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Could not submit feedback');
    }

    return {
      ok: true,
      feedback: data.feedback,
      source: 'backend',
    };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

// Register user
export async function registerUserAccount(
  apiUrl = DEFAULT_API_URL,
  payload
) {
  const { response, data } = await fetchJsonWithTimeout(
    `${apiUrl}/api/auth/register`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    15000
  );

  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Registration failed');
  }

  return data.token ? { ...data.user, token: data.token } : data.user;
}

// Login user
export async function loginUserAccount(
  apiUrl = DEFAULT_API_URL,
  payload
) {
  const { response, data } = await fetchJsonWithTimeout(
    `${apiUrl}/api/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    15000
  );

  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Login failed');
  }

  return data.token ? { ...data.user, token: data.token } : data.user;
}

// Verify stored session token with existing backend auth endpoint
export async function verifyUserSession(
  apiUrl = DEFAULT_API_URL,
  token
) {
  if (!token) return null;
  try {
    const { response, data } = await fetchJsonWithTimeout(
      `${apiUrl}/api/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      8000
    );

    if (!response.ok || !data.ok) {
      return null;
    }
    return data.user;
  } catch {
    return null;
  }
}

import en from './en.js';
import hi from './hi.js';
import gu from './gu.js';
import mr from './mr.js';
import te from './te.js';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', englishName: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', englishName: 'Hindi' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', englishName: 'Gujarati' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', englishName: 'Marathi' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', englishName: 'Telugu' },
];

const DICTIONARIES = { en, hi, gu, mr, te };

// Resolve nested key like "nav.home" with English fallback
export function translate(language = 'en', key) {
  const dict = DICTIONARIES[language] || en;
  const parts = String(key || '').split('.');

  let value = dict;
  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part];
    } else {
      value = undefined;
      break;
    }
  }

  if (typeof value === 'string') return value;

  // Fallback to English if missing in selected language
  let fallback = en;
  for (const part of parts) {
    if (fallback && typeof fallback === 'object' && part in fallback) {
      fallback = fallback[part];
    } else {
      return key;
    }
  }
  return typeof fallback === 'string' ? fallback : key;
}

// Localize scan result verdicts, rule explanations, avoid actions, and recommendations
export function localizeAnalysis(analysis, language = 'en') {
  if (!analysis || language === 'en') return analysis;
  const dict = DICTIONARIES[language];
  if (!dict) return analysis;

  const sev = analysis.severity || 'safe';
  const localizedVerdict = dict.verdicts?.[analysis.verdict] || analysis.verdict;
  const localizedSummary = dict.verdictSummaries?.[sev] || analysis.summary;

  const localizedFindings = (analysis.findings || []).map((f) => ({
    ...f,
    reason: dict.ruleReasons?.[f.id] || f.reason,
  }));

  const localizedReasons =
    localizedFindings.length > 0
      ? localizedFindings.map((f) => f.reason)
      : analysis.reasons || [];

  const localizedAvoid = dict.avoidBySeverity?.[sev] || analysis.avoidActions;
  const localizedNext = dict.nextStepsBySeverity?.[sev] || analysis.nextSteps;

  const localizedLinkInspection = analysis.linkInspection
    ? {
        ...analysis.linkInspection,
        httpsNote: analysis.linkInspection.usesHttps
          ? dict.httpsNotes?.https || analysis.linkInspection.httpsNote
          : dict.httpsNotes?.http || analysis.linkInspection.httpsNote,
      }
    : null;

  return {
    ...analysis,
    verdict: localizedVerdict,
    summary: localizedSummary,
    findings: localizedFindings,
    reasons: localizedReasons,
    avoidActions: localizedAvoid,
    nextSteps: localizedNext,
    linkInspection: localizedLinkInspection,
    disclaimer: dict.disclaimerText || analysis.disclaimer,
  };
}

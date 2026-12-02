import { isValidLinkInput } from '../utils/scamAnalyzer.js';

export const APP_LANG_TO_SPEECH_LOCALE = {
  en: 'en-IN',
  hi: 'hi-IN',
  gu: 'gu-IN',
  mr: 'mr-IN',
  te: 'te-IN',
};

export const FALLBACK_LOCALES = {
  en: ['en-IN', 'en-US', 'en-GB', 'en'],
  hi: ['hi-IN', 'hi'],
  gu: ['gu-IN', 'gu'],
  mr: ['mr-IN', 'mr'],
  te: ['te-IN', 'te'],
};

export function getSpeechLocaleForLanguage(language = 'en') {
  return APP_LANG_TO_SPEECH_LOCALE[language] || 'en-IN';
}

const STOP_SPEAKING_PATTERNS = [
  /^(stop speaking|stop reading|stop voice|stop talking|be quiet|quiet|mute)$/i,
  /बोलना बंद|शांत|आवाज बंद/i,
  /બોલવાનું બંધ|શાંત/i,
  /बोलणे थांबवा|शांत/i,
  /మాట్లాడటం ఆపు|ఆపు/i,
];

const REPEAT_RESULT_PATTERNS = [
  /\b(repeat|replay|read|speak)\b.*\b(result|report|analysis|score|verdict)\b/i,
  /\btell me why\b.*\bsuspicious\b/i,
  /^(repeat|replay|repeat result|read result)$/i,
  /परिणाम दोहरा|रिपोर्ट पढ़|પરિણામ ફરી|निकाल पुन्हा|ఫలితం మళ్ళీ/i,
];

const OPEN_HISTORY_PATTERNS = [
  /\b(open|show|go to)\b.*\b(scan history|history)\b/i,
  /इतिहास खोल|ઇતિહાસ ખોલો|इतिहास उघडा|చరిత్ర తెరవండి/i,
];

const OPEN_REPORT_PATTERNS = [
  /\b(open|go to)\b.*\breport\b/i,
  /^(report scam|report a scam)$/i,
  /रिपोर्ट खोल|ફરિયાદ ખોલો|तक्रार उघडा|నివేదిక తెరవండి/i,
];

const OPEN_DASHBOARD_PATTERNS = [
  /\b(open|go to|back to)\b.*\b(dashboard|home)\b/i,
  /होम खोल|डैशबोर्ड खोल|ડેશબોર્ડ ખોલો|डॅशबोर्ड उघडा|డాష్‌బోర్డ్ తెరవండి/i,
];

const LINK_TRIGGER_PATTERNS = [
  /^(is this link safe|check this link|analyze this link|analyze link|check link|scan link)\b[.?!]?$/i,
  /^(लिंक जांचें|लिंक तपासा|લિંક તપાસો|లింక్ తనిఖీ)$/i,
];

const MESSAGE_TRIGGER_PATTERNS = [
  /^(check this message for scam|check this message|analyze this message|analyze this sms|check this sms|analyze message|check message|scan this message|scan message)\b[.?!]?$/i,
  /^(संदेश जांचें|संदेश तपासा|મેસેજ તપાસો|సందేశం తనిఖీ)$/i,
];

/**
 * Parses spoken text into safe predefined voice commands or text to analyze.
 * When `hasContextText` is true and the user speaks a trigger phrase like
 * "Analyze this message" or "Is this link safe?", reuses the shared/clipboard text.
 */
export function parseVoiceCommand(rawTranscript, { hasContextText = false } = {}) {
  const transcript = typeof rawTranscript === 'string' ? rawTranscript.trim() : '';
  if (!transcript) {
    return { type: 'empty', transcript: '' };
  }

  if (STOP_SPEAKING_PATTERNS.some((re) => re.test(transcript))) {
    return { type: 'stop_speaking', transcript };
  }

  if (REPEAT_RESULT_PATTERNS.some((re) => re.test(transcript))) {
    return { type: 'repeat_result', transcript };
  }

  if (OPEN_HISTORY_PATTERNS.some((re) => re.test(transcript))) {
    return {
      type: 'navigate',
      target: 'ScanHistory',
      requiresConfirm: true,
      transcript,
    };
  }

  if (OPEN_REPORT_PATTERNS.some((re) => re.test(transcript))) {
    return {
      type: 'navigate',
      target: 'ReportScam',
      requiresConfirm: true,
      transcript,
    };
  }

  if (OPEN_DASHBOARD_PATTERNS.some((re) => re.test(transcript))) {
    return {
      type: 'navigate',
      target: 'HomeDashboard',
      requiresConfirm: false,
      transcript,
    };
  }

  if (LINK_TRIGGER_PATTERNS.some((re) => re.test(transcript))) {
    return {
      type: hasContextText ? 'analyze_context' : 'prompt_for_input',
      mode: 'link',
      transcript,
    };
  }

  if (MESSAGE_TRIGGER_PATTERNS.some((re) => re.test(transcript))) {
    return {
      type: hasContextText ? 'analyze_context' : 'prompt_for_input',
      mode: 'message',
      transcript,
    };
  }

  // Otherwise treat spoken content as text or URL to review/analyze
  const isSingleUrl = !/\s/.test(transcript) && isValidLinkInput(transcript);
  return {
    type: 'analyze_transcript',
    mode: isSingleUrl ? 'link' : 'message',
    text: transcript,
    transcript,
  };
}

/**
 * Builds a concise, human-friendly spoken summary of an analysis result in the active app language.
 * Keeps output short and clear (severity headline + score + top reasons + key safety tip).
 */
export function buildSpokenResultSummary(analysis, language = 'en') {
  if (!analysis) return '';

  const score = Number.isFinite(analysis.score) ? analysis.score : 0;
  const severity = analysis.severity || 'safe';
  const topReasons = (analysis.reasons || []).slice(0, 2).join(' ');
  const keyAvoid = (analysis.avoidActions || [])[0] || '';

  if (language === 'hi') {
    const headline =
      severity === 'danger'
        ? 'चेतावनी! यह संदेश धोखाधड़ी हो सकता है।'
        : severity === 'warning'
        ? 'सावधान! इसमें कुछ संदिग्ध संकेत मिले हैं।'
        : 'प्राथमिक नियमों में कोई सामान्य खतरा नहीं मिला।';
    return [headline, `जोखिम स्कोर 100 में से ${score} है।`, topReasons, keyAvoid]
      .filter(Boolean)
      .join(' ');
  }

  if (language === 'gu') {
    const headline =
      severity === 'danger'
        ? 'ચેતવણી! આ મેસેજ છેતરપિંડી હોઈ શકે છે.'
        : severity === 'warning'
        ? 'સાવચેત રહો! આમાં કેટલાક શંકાસ્પદ સંકેતો મળ્યા છે.'
        : 'પ્રાથમિક નિયમોમાં કોઈ સામાન્ય જોખમ મળ્યું નથી.';
    return [headline, `જોખમ સ્કોર 100 માંથી ${score} છે.`, topReasons, keyAvoid]
      .filter(Boolean)
      .join(' ');
  }

  if (language === 'mr') {
    const headline =
      severity === 'danger'
        ? 'सावधान! हा संदेश फसवणूक असण्याची शक्यता आहे.'
        : severity === 'warning'
        ? 'काळजी घ्या! यामध्ये काही संशयित संकेत आढळले आहेत.'
        : 'प्राथमिक नियमांमध्ये कोणताही सामान्य धोका आढळला नाही.';
    return [headline, `धोका गुण 100 पैकी ${score} आहेत.`, topReasons, keyAvoid]
      .filter(Boolean)
      .join(' ');
  }

  if (language === 'te') {
    const headline =
      severity === 'danger'
        ? 'హెచ్చరిక! ఈ సందేశం మోసం కావచ్చు.'
        : severity === 'warning'
        ? 'జాగ్రత్త! ఇందులో కొన్ని అనుమానాస్పద సంకేతాలు కనిపించాయి.'
        : 'ప్రాథమిక నియమాలలో సాధారణ ప్రమాదం కనిపించలేదు.';
    return [headline, `ప్రమాద స్కోరు 100 కు ${score}.`, topReasons, keyAvoid]
      .filter(Boolean)
      .join(' ');
  }

  // English default
  const headline =
    severity === 'danger'
      ? 'Warning! This content is likely a scam.'
      : severity === 'warning'
      ? 'Caution! Some suspicious warning signs were detected.'
      : 'No common scam red flags were found in preliminary rules.';

  return [
    headline,
    `Your risk score is ${score} out of 100.`,
    topReasons,
    keyAvoid,
  ]
    .filter(Boolean)
    .join(' ');
}

import { isValidLinkInput } from '../utils/scamAnalyzer.js';

/**
 * Classifies plain text or URL input (from Clipboard or Share Intent)
 * into 'link' or 'message' mode while preserving the original text untouched.
 */
export function classifyInputContent(rawText) {
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
  if (!trimmed) {
    return { ok: false, reason: 'empty', text: '', mode: 'message' };
  }

  const isSingleUrl = !/\s/.test(trimmed) && isValidLinkInput(trimmed);
  return {
    ok: true,
    reason: null,
    text: trimmed,
    mode: isSingleUrl ? 'link' : 'message',
  };
}

/**
 * Inspects an incoming payload from expo-share-intent.
 * Handles plain text, URLs, empty values, and unsupported file/media shares safely.
 */
export function parseIncomingSharePayload(shareIntent) {
  if (!shareIntent) {
    return { ok: false, reason: 'empty', text: '', mode: 'message', signature: '' };
  }

  const candidateText =
    (typeof shareIntent.text === 'string' && shareIntent.text.trim()) ||
    (typeof shareIntent.webUrl === 'string' && shareIntent.webUrl.trim()) ||
    '';

  if (!candidateText) {
    const hasFiles = Array.isArray(shareIntent.files) && shareIntent.files.length > 0;
    return {
      ok: false,
      reason: hasFiles ? 'unsupported_file' : 'empty',
      text: '',
      mode: 'message',
      signature: hasFiles ? `files:${shareIntent.files.length}` : 'empty',
    };
  }

  const classified = classifyInputContent(candidateText);
  if (!classified.ok) {
    return { ...classified, signature: 'empty' };
  }

  // If OS specifically marked a standalone URL as weburl, use link mode
  const mode =
    shareIntent.type === 'weburl' &&
    shareIntent.webUrl &&
    classified.text === shareIntent.webUrl.trim()
      ? 'link'
      : classified.mode;

  return {
    ok: true,
    reason: null,
    text: classified.text,
    mode,
    signature: `${mode}::${classified.text}`,
  };
}

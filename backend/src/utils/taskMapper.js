import { resolveDeadline } from './dateResolver.js';

const MISSING_OWNER_VALUES = new Set([
  '',
  'unassigned',
  'none',
  'null',
  'n/a',
  'na',
  'unknown',
  'tbd',
  'tba',
  'not specified',
  'unspecified',
  'someone',
  'anyone',
  'somebody',
  'anybody',
  'nobody',
  'no one',
  'everyone',
  'everybody',
  'the team',
  'team',
]);

/**
 * Normalizes an owner string, defaulting missing or placeholder values to "Unassigned".
 *
 * @param {unknown} owner
 * @returns {string}
 */
export function normalizeOwner(owner) {
  if (typeof owner !== 'string') {
    return 'Unassigned';
  }
  const trimmed = owner.trim();
  if (MISSING_OWNER_VALUES.has(trimmed.toLowerCase())) {
    return 'Unassigned';
  }
  return trimmed;
}

/**
 * Normalizes whitespace and casing for fallback sentence matching.
 *
 * @param {string} text
 * @returns {string}
 */
function normalizeSentenceKey(text) {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Resolves the exact original sentence for an extracted task item using sentence_id
 * first, then falling back to text matching against the preprocessed sentences.
 *
 * @param {{ sentence_id?: unknown, original_sentence?: unknown }} item
 * @param {Map<number, string>} sentenceMap
 * @param {Array<{ id: number, text: string }>} sentences
 * @returns {string}
 */
export function resolveOriginalSentence(item, sentenceMap, sentences) {
  const rawId =
    typeof item?.sentence_id === 'number'
      ? item.sentence_id
      : typeof item?.sentence_id === 'string' && /^\d+$/.test(item.sentence_id.trim())
        ? Number.parseInt(item.sentence_id.trim(), 10)
        : null;

  if (rawId !== null && Number.isInteger(rawId) && sentenceMap.has(rawId)) {
    return sentenceMap.get(rawId);
  }

  const candidate =
    typeof item?.original_sentence === 'string' ? item.original_sentence.trim() : '';
  if (!candidate) {
    return '';
  }

  const normalizedCandidate = normalizeSentenceKey(candidate);

  // Exact normalized text match
  const exactMatch = sentences.find((s) => normalizeSentenceKey(s.text) === normalizedCandidate);
  if (exactMatch) {
    return exactMatch.text;
  }

  // Unique substring match (handles partial sentence quote returned by LLM)
  if (normalizedCandidate.length >= 8) {
    const partialMatches = sentences.filter((s) => {
      const normalizedSource = normalizeSentenceKey(s.text);
      return (
        normalizedSource.includes(normalizedCandidate) ||
        normalizedCandidate.includes(normalizedSource)
      );
    });
    if (partialMatches.length === 1) {
      return partialMatches[0].text;
    }
  }

  return candidate;
}

/**
 * Maps, normalizes, and deduplicates raw LLM task items into the Phase 2 task schema,
 * resolving relative deadlines deterministically against meetingDate.
 *
 * @param {unknown[]} rawTasks
 * @param {Array<{ id: number, text: string }>} sentences
 * @param {string | null | undefined} meetingDate
 * @returns {Array<{
 *   task: string,
 *   owner: string,
 *   deadline: string,
 *   deadline_text: string,
 *   deadline_status: string,
 *   needs_review: boolean,
 *   review_reason: string | null,
 *   original_sentence: string,
 * }>}
 */
export function mapExtractedTasks(rawTasks, sentences = [], meetingDate = null) {
  if (!Array.isArray(rawTasks) || rawTasks.length === 0) {
    return [];
  }

  const validSentences = Array.isArray(sentences) ? sentences : [];
  const sentenceMap = new Map(validSentences.map((s) => [s.id, s.text]));
  const seenKeys = new Set();
  const mapped = [];

  for (const item of rawTasks) {
    if (!item || typeof item.task !== 'string' || item.task.trim().length === 0) {
      continue;
    }

    const task = item.task.trim();
    const owner = normalizeOwner(item.owner);
    const originalSentence = resolveOriginalSentence(item, sentenceMap, validSentences);
    const resolvedDeadline = resolveDeadline(item.deadline_text, meetingDate);

    const dedupeKey = [
      task.toLowerCase(),
      owner.toLowerCase(),
      resolvedDeadline.deadline_text.toLowerCase(),
      originalSentence,
    ].join('\u0000');

    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    mapped.push({
      task,
      owner,
      deadline: resolvedDeadline.deadline,
      deadline_text: resolvedDeadline.deadline_text,
      deadline_status: resolvedDeadline.deadline_status,
      needs_review: resolvedDeadline.needs_review,
      review_reason: resolvedDeadline.review_reason,
      original_sentence: originalSentence,
    });
  }

  return mapped;
}

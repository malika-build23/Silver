const sentenceSegmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

const LEADING_BULLET_REGEX = /^(?:[-*•‣◦]+|\d+[.)])\s+/;
const TRAILING_ABBREVIATION_REGEX =
  /(?:^|\s)(?:Dr|Mr|Mrs|Ms|Prof|Sr|Jr|St|Inc|Ltd|vs|etc|approx|est|e\.g|i\.e|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\.$/i;

/**
 * Cleans and segments raw meeting notes into individual sentences while
 * preserving the exact original sentence text for downstream mapping.
 *
 * @param {string} rawNotes
 * @returns {{ sentences: Array<{ id: number, text: string }>, cleanedNotes: string }}
 */
export function preprocessNotes(rawNotes) {
  if (typeof rawNotes !== 'string') {
    return { sentences: [], cleanedNotes: '' };
  }

  const normalizedNewlines = rawNotes.replace(/\r\n?/g, '\n');
  const lines = normalizedNewlines.split('\n');

  const sentences = [];
  let nextId = 0;

  for (const rawLine of lines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) {
      continue;
    }

    // Strip leading list/bullet markers (e.g. "- ", "* ", "1. ") while keeping sentence text intact.
    const withoutBullet = trimmedLine.replace(LEADING_BULLET_REGEX, '').trim();
    if (!withoutBullet) {
      continue;
    }

    const lineSentences = [];
    for (const { segment } of sentenceSegmenter.segment(withoutBullet)) {
      const sentenceText = segment.replace(/\s+/g, ' ').trim();
      if (!sentenceText) {
        continue;
      }

      const previous = lineSentences[lineSentences.length - 1];
      if (previous && TRAILING_ABBREVIATION_REGEX.test(previous)) {
        lineSentences[lineSentences.length - 1] = `${previous} ${sentenceText}`;
      } else {
        lineSentences.push(sentenceText);
      }
    }

    for (const text of lineSentences) {
      sentences.push({
        id: nextId++,
        text,
      });
    }
  }

  const cleanedNotes = sentences.map((s) => s.text).join('\n');

  return { sentences, cleanedNotes };
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { preprocessNotes } from '../src/utils/preprocess.js';

describe('preprocessNotes', () => {
  it('segments multi-sentence text while preserving exact original sentences', () => {
    const raw =
      'Rahul will complete the frontend by Friday. Priya will review the PR next week.';
    const { sentences } = preprocessNotes(raw);

    assert.deepEqual(sentences, [
      { id: 0, text: 'Rahul will complete the frontend by Friday.' },
      { id: 1, text: 'Priya will review the PR next week.' },
    ]);
  });

  it('handles bulleted and numbered lists and normalizes line breaks', () => {
    const raw = [
      '- Rahul will complete the frontend by Friday.',
      '* Update the API docs by tomorrow',
      '1. Deploy staging build.',
      '',
      '   ',
      '2) Send weekly report',
    ].join('\r\n');

    const { sentences } = preprocessNotes(raw);

    assert.deepEqual(sentences, [
      { id: 0, text: 'Rahul will complete the frontend by Friday.' },
      { id: 1, text: 'Update the API docs by tomorrow' },
      { id: 2, text: 'Deploy staging build.' },
      { id: 3, text: 'Send weekly report' },
    ]);
  });

  it('does not split sentences on common abbreviations or month names', () => {
    const raw = 'Check e.g. logs by Jan. 5. Email Dr. Patel tomorrow.';
    const { sentences } = preprocessNotes(raw);

    assert.deepEqual(sentences, [
      { id: 0, text: 'Check e.g. logs by Jan. 5.' },
      { id: 1, text: 'Email Dr. Patel tomorrow.' },
    ]);
  });

  it('returns empty results for empty or non-string input', () => {
    assert.deepEqual(preprocessNotes(''), { sentences: [], cleanedNotes: '' });
    assert.deepEqual(preprocessNotes('   \n\t  '), { sentences: [], cleanedNotes: '' });
    assert.deepEqual(preprocessNotes(null), { sentences: [], cleanedNotes: '' });
  });
});

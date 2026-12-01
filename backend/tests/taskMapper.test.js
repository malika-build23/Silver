import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mapExtractedTasks, normalizeOwner } from '../src/utils/taskMapper.js';

describe('normalizeOwner', () => {
  it('defaults missing and placeholder owners to Unassigned', () => {
    for (const value of ['', '  ', null, undefined, 'N/A', 'none', 'TBD', 'someone', 'unknown']) {
      assert.equal(normalizeOwner(value), 'Unassigned');
    }
  });

  it('preserves real person and team names', () => {
    assert.equal(normalizeOwner('  Rahul  '), 'Rahul');
    assert.equal(normalizeOwner('Frontend team'), 'Frontend team');
    assert.equal(normalizeOwner('Rahul and Priya'), 'Rahul and Priya');
  });
});

describe('mapExtractedTasks', () => {
  it('maps multiple tasks and multiple dates in one sentence while preserving original_sentence', () => {
    const sentence = 'Rahul will complete the frontend by Friday and submit documentation by Monday.';
    const sentences = [{ id: 0, text: sentence }];

    const rawTasks = [
      {
        task: 'Complete frontend',
        owner: 'Rahul',
        deadline_text: 'by Friday',
        sentence_id: 0,
        original_sentence: 'paraphrased text',
      },
      {
        task: 'Submit documentation',
        owner: 'Rahul',
        deadline_text: 'by Monday',
        sentence_id: 0,
        original_sentence: 'paraphrased text',
      },
    ];

    const mapped = mapExtractedTasks(rawTasks, sentences, '2026-12-01');
    assert.deepEqual(mapped, [
      {
        task: 'Complete frontend',
        owner: 'Rahul',
        deadline: '2026-12-04',
        deadline_text: 'by Friday',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence: sentence,
      },
      {
        task: 'Submit documentation',
        owner: 'Rahul',
        deadline: '2026-12-07',
        deadline_text: 'by Monday',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence: sentence,
      },
    ]);
  });

  it('handles multiple owners, shared deadlines, missing fields, and past/ambiguous deadlines', () => {
    const sentences = [
      { id: 0, text: 'Rahul will build the API and Priya will write tests by Friday.' },
      { id: 1, text: 'Audit cloud permissions soon.' },
      { id: 2, text: 'Archive deprecated logs.' },
      { id: 3, text: 'Anita should have updated the billing config yesterday.' },
    ];

    const rawTasks = [
      {
        task: 'Build the API',
        owner: 'Rahul',
        deadline_text: 'by Friday',
        sentence_id: 0,
        original_sentence: sentences[0].text,
      },
      {
        task: 'Write tests',
        owner: 'Priya',
        deadline_text: 'by Friday',
        sentence_id: 0,
        original_sentence: sentences[0].text,
      },
      {
        task: 'Audit cloud permissions',
        owner: 'N/A',
        deadline_text: 'soon',
        sentence_id: 1,
        original_sentence: sentences[1].text,
      },
      {
        task: 'Archive deprecated logs',
        owner: '',
        deadline_text: '',
        sentence_id: 2,
        original_sentence: sentences[2].text,
      },
      {
        task: 'Update billing config',
        owner: 'Anita',
        deadline_text: 'yesterday',
        sentence_id: 3,
        original_sentence: sentences[3].text,
      },
    ];

    const mapped = mapExtractedTasks(rawTasks, sentences, '2026-12-01');
    assert.equal(mapped.length, 5);

    // Shared deadline
    assert.equal(mapped[0].owner, 'Rahul');
    assert.equal(mapped[0].deadline, '2026-12-04');
    assert.equal(mapped[1].owner, 'Priya');
    assert.equal(mapped[1].deadline, '2026-12-04');

    // Ambiguous deadline + missing owner
    assert.equal(mapped[2].owner, 'Unassigned');
    assert.equal(mapped[2].deadline, 'Needs review');
    assert.equal(mapped[2].deadline_status, 'ambiguous');
    assert.equal(mapped[2].needs_review, true);

    // Missing owner + missing deadline
    assert.equal(mapped[3].owner, 'Unassigned');
    assert.equal(mapped[3].deadline, 'Not specified');
    assert.equal(mapped[3].deadline_status, 'not_specified');
    assert.equal(mapped[3].needs_review, false);

    // Past deadline
    assert.equal(mapped[4].owner, 'Anita');
    assert.equal(mapped[4].deadline, '2026-11-30');
    assert.equal(mapped[4].deadline_status, 'past');
    assert.equal(mapped[4].needs_review, true);
  });

  it('falls back to text matching when sentence_id is invalid and deduplicates identical tasks', () => {
    const sentences = [{ id: 0, text: 'Deploy staging build tomorrow.' }];
    const rawTasks = [
      {
        task: 'Deploy staging build',
        owner: 'DevOps',
        deadline_text: 'tomorrow',
        sentence_id: 99,
        original_sentence: '  deploy staging build tomorrow. ',
      },
      {
        task: 'Deploy staging build',
        owner: 'DevOps',
        deadline_text: 'tomorrow',
        sentence_id: 0,
        original_sentence: 'Deploy staging build tomorrow.',
      },
    ];

    const mapped = mapExtractedTasks(rawTasks, sentences, '2026-12-01');
    assert.equal(mapped.length, 1);
    assert.equal(mapped[0].original_sentence, 'Deploy staging build tomorrow.');
    assert.equal(mapped[0].deadline, '2026-12-02');
  });

  it('flags relative deadlines when meetingDate is missing', () => {
    const sentences = [{ id: 0, text: 'Send weekly report tomorrow.' }];
    const mapped = mapExtractedTasks(
      [
        {
          task: 'Send weekly report',
          owner: 'Unassigned',
          deadline_text: 'tomorrow',
          sentence_id: 0,
          original_sentence: sentences[0].text,
        },
      ],
      sentences,
      undefined,
    );

    assert.equal(mapped[0].deadline, 'Needs review');
    assert.equal(mapped[0].deadline_status, 'missing_reference');
    assert.equal(mapped[0].needs_review, true);
  });
});

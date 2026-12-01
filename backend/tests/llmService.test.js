import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractActionItems } from '../src/services/llmService.js';
import { AppError } from '../src/utils/errors.js';

describe('extractActionItems', () => {
  it('resolves multiple tasks and multiple dates in one sentence while preserving original_sentence', async () => {
    const sentences = [
      {
        id: 0,
        text: 'Rahul will complete the frontend by Friday and submit documentation by Monday.',
      },
    ];

    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Complete frontend',
                  owner: 'Rahul',
                  deadline_text: 'by Friday',
                  sentence_id: 0,
                  original_sentence: 'paraphrased should be overridden',
                },
                {
                  task: 'Submit documentation',
                  owner: 'Rahul',
                  deadline_text: 'by Monday',
                  sentence_id: 0,
                  original_sentence: 'paraphrased should be overridden',
                },
              ],
            }),
          };
        },
      },
    };

    const result = await extractActionItems({
      sentences,
      meetingDate: '2026-12-01',
      client: mockClient,
    });

    assert.deepEqual(result, [
      {
        task: 'Complete frontend',
        owner: 'Rahul',
        deadline_text: 'by Friday',
        deadline: '2026-12-04',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Rahul will complete the frontend by Friday and submit documentation by Monday.',
      },
      {
        task: 'Submit documentation',
        owner: 'Rahul',
        deadline_text: 'by Monday',
        deadline: '2026-12-07',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Rahul will complete the frontend by Friday and submit documentation by Monday.',
      },
    ]);
  });

  it('handles multiple owners, shared deadlines, missing info, and unrelated dates', async () => {
    const sentences = [
      {
        id: 0,
        text: 'Rahul will draft the proposal and Priya will review the budget within two weeks.',
      },
      {
        id: 1,
        text: 'Following our Nov 20 retro, clean up the staging database.',
      },
      {
        id: 2,
        text: 'Send client update ASAP.',
      },
    ];

    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Draft the proposal',
                  owner: 'Rahul',
                  deadline_text: 'within two weeks',
                  sentence_id: 0,
                  original_sentence: sentences[0].text,
                },
                {
                  task: 'Review the budget',
                  owner: 'Priya',
                  deadline_text: 'within two weeks',
                  sentence_id: 0,
                  original_sentence: sentences[0].text,
                },
                {
                  task: 'Clean up the staging database',
                  owner: 'N/A',
                  deadline_text: 'Not specified',
                  sentence_id: 1,
                  original_sentence: sentences[1].text,
                },
                {
                  task: 'Send client update',
                  owner: '',
                  deadline_text: 'ASAP',
                  sentence_id: 2,
                  original_sentence: sentences[2].text,
                },
              ],
            }),
          };
        },
      },
    };

    const result = await extractActionItems({
      sentences,
      meetingDate: '2026-12-01',
      client: mockClient,
    });

    assert.equal(result[0].owner, 'Rahul');
    assert.equal(result[0].deadline, '2026-12-15');
    assert.equal(result[1].owner, 'Priya');
    assert.equal(result[1].deadline, '2026-12-15');

    assert.equal(result[2].owner, 'Unassigned');
    assert.equal(result[2].deadline_text, 'Not specified');
    assert.equal(result[2].deadline, 'Not specified');
    assert.equal(result[2].needs_review, false);

    assert.equal(result[3].owner, 'Unassigned');
    assert.equal(result[3].deadline, null);
    assert.equal(result[3].deadline_status, 'ambiguous');
    assert.equal(result[3].needs_review, true);
  });

  it('returns empty array without calling LLM when sentences are empty', async () => {
    const result = await extractActionItems({
      sentences: [],
      meetingDate: '2026-12-01',
    });
    assert.deepEqual(result, []);
  });

  it('throws 500 AppError when GEMINI_API_KEY is missing and no client is provided', async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      await assert.rejects(
        () =>
          extractActionItems({
            sentences: [{ id: 0, text: 'Do something.' }],
            meetingDate: '2026-12-01',
          }),
        (err) => err instanceof AppError && err.statusCode === 500,
      );
    } finally {
      if (previousKey !== undefined) {
        process.env.GEMINI_API_KEY = previousKey;
      }
    }
  });

  it('throws 502 AppError when LLM returns invalid JSON', async () => {
    const mockClient = {
      models: {
        async generateContent() {
          return { text: 'not-valid-json' };
        },
      },
    };

    await assert.rejects(
      () =>
        extractActionItems({
          sentences: [{ id: 0, text: 'Do something.' }],
          meetingDate: '2026-12-01',
          client: mockClient,
        }),
      (err) => err instanceof AppError && err.statusCode === 502,
    );
  });
});

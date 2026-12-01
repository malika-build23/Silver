import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildExtractionPrompt, extractActionItems } from '../src/services/llmService.js';
import { AppError } from '../src/utils/errors.js';

describe('buildExtractionPrompt', () => {
  it('includes instructions for multi-task, multi-date, shared deadline, and unrelated dates', () => {
    const prompt = buildExtractionPrompt(
      [{ id: 0, text: 'Rahul will complete the frontend by Friday and submit documentation by Monday.' }],
      '2026-12-01',
    );

    assert.match(prompt, /Meeting date context: 2026-12-01/);
    assert.match(prompt, /multiple independent tasks/i);
    assert.match(prompt, /share one deadline/i);
    assert.match(prompt, /Ignore dates that are NOT task deadlines/i);
    assert.match(prompt, /Do NOT invent owners or deadlines/i);
  });

  it('renders "Not provided" when meetingDate is missing', () => {
    const prompt = buildExtractionPrompt([{ id: 0, text: 'Send report.' }], undefined);
    assert.match(prompt, /Meeting date context: Not provided/);
  });
});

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
        deadline: '2026-12-04',
        deadline_text: 'by Friday',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Rahul will complete the frontend by Friday and submit documentation by Monday.',
      },
      {
        task: 'Submit documentation',
        owner: 'Rahul',
        deadline: '2026-12-07',
        deadline_text: 'by Monday',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Rahul will complete the frontend by Friday and submit documentation by Monday.',
      },
    ]);
  });

  it('parses fenced JSON, normalizes missing deadlines to "Not specified", and handles missing owners', async () => {
    const sentences = [
      {
        id: 0,
        text: 'Alice will prepare the slides tomorrow and someone should clean up the staging DB.',
      },
    ];

    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: [
              '```json',
              JSON.stringify({
                tasks: [
                  {
                    task: 'Prepare the slides',
                    owner: 'Alice',
                    deadline_text: 'tomorrow',
                    sentence_id: 0,
                    original_sentence: 'ignored',
                  },
                  {
                    task: 'Clean up the staging DB',
                    owner: '',
                    deadline_text: 'none',
                    sentence_id: 0,
                    original_sentence: 'ignored',
                  },
                ],
              }),
              '```',
            ].join('\n'),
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
        task: 'Prepare the slides',
        owner: 'Alice',
        deadline: '2026-12-02',
        deadline_text: 'tomorrow',
        deadline_status: 'resolved',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Alice will prepare the slides tomorrow and someone should clean up the staging DB.',
      },
      {
        task: 'Clean up the staging DB',
        owner: 'Unassigned',
        deadline: 'Not specified',
        deadline_text: '',
        deadline_status: 'not_specified',
        needs_review: false,
        review_reason: null,
        original_sentence:
          'Alice will prepare the slides tomorrow and someone should clean up the staging DB.',
      },
    ]);
  });

  it('handles multiple owners, shared deadlines, unrelated dates, past deadlines, and ambiguous deadlines', async () => {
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
      {
        id: 3,
        text: 'DevOps should have rotated keys yesterday.',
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
                {
                  task: 'Rotate keys',
                  owner: 'DevOps',
                  deadline_text: 'yesterday',
                  sentence_id: 3,
                  original_sentence: sentences[3].text,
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

    assert.equal(result.length, 5);
    assert.equal(result[0].owner, 'Rahul');
    assert.equal(result[0].deadline, '2026-12-15');
    assert.equal(result[1].owner, 'Priya');
    assert.equal(result[1].deadline, '2026-12-15');

    assert.equal(result[2].owner, 'Unassigned');
    assert.equal(result[2].deadline, 'Not specified');
    assert.equal(result[2].deadline_status, 'not_specified');
    assert.equal(result[2].needs_review, false);

    assert.equal(result[3].owner, 'Unassigned');
    assert.equal(result[3].deadline, 'Needs review');
    assert.equal(result[3].deadline_status, 'ambiguous');
    assert.equal(result[3].needs_review, true);

    assert.equal(result[4].owner, 'DevOps');
    assert.equal(result[4].deadline, '2026-11-30');
    assert.equal(result[4].deadline_status, 'past');
    assert.equal(result[4].needs_review, true);
  });

  it('flags relative deadlines without falling back to system date when meetingDate is missing', async () => {
    const sentences = [{ id: 0, text: 'Submit invoice in three days.' }];
    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Submit invoice',
                  owner: '',
                  deadline_text: 'in three days',
                  sentence_id: 0,
                  original_sentence: sentences[0].text,
                },
              ],
            }),
          };
        },
      },
    };

    const result = await extractActionItems({
      sentences,
      meetingDate: '',
      client: mockClient,
    });

    assert.equal(result[0].owner, 'Unassigned');
    assert.equal(result[0].deadline, 'Needs review');
    assert.equal(result[0].deadline_status, 'missing_reference');
    assert.equal(result[0].needs_review, true);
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

  it('throws 502 AppError when LLM returns invalid JSON or missing tasks array', async () => {
    const badJsonClient = {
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
          client: badJsonClient,
        }),
      (err) => err instanceof AppError && err.statusCode === 502,
    );

    const badShapeClient = {
      models: {
        async generateContent() {
          return { text: JSON.stringify({ items: [] }) };
        },
      },
    };

    await assert.rejects(
      () =>
        extractActionItems({
          sentences: [{ id: 0, text: 'Do something.' }],
          meetingDate: '2026-12-01',
          client: badShapeClient,
        }),
      (err) => err instanceof AppError && err.statusCode === 502,
    );
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractActionItems } from '../src/services/llmService.js';
import { AppError } from '../src/utils/errors.js';

describe('extractActionItems', () => {
  it('extracts tasks, maps missing owners to Unassigned, and preserves raw deadlines and original sentences', async () => {
    const sentences = [
      { id: 0, text: 'Rahul will complete the frontend by Friday.' },
      { id: 1, text: 'Update the API documentation next week.' },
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
                  deadline_text: 'Friday',
                  sentence_id: 0,
                  original_sentence: 'paraphrased sentence should be overridden by sentence_id',
                },
                {
                  task: 'Update the API documentation',
                  owner: 'N/A',
                  deadline_text: 'next week',
                  sentence_id: 1,
                  original_sentence: 'Update the API documentation next week.',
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
        deadline_text: 'Friday',
        original_sentence: 'Rahul will complete the frontend by Friday.',
      },
      {
        task: 'Update the API documentation',
        owner: 'Unassigned',
        deadline_text: 'next week',
        original_sentence: 'Update the API documentation next week.',
      },
    ]);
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

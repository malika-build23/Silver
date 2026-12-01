import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { extractActionItems } from '../src/services/llmService.js';

let server;

async function startTestServer(options) {
  const app = createApp(options);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  return `http://127.0.0.1:${port}`;
}

afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = undefined;
  }
});

describe('POST /api/extract', () => {
  it('processes multi-task sentence through preprocessing + LLM extraction + deterministic date resolution', async () => {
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
                  original_sentence:
                    'Rahul will complete the frontend by Friday and submit documentation by Monday.',
                },
                {
                  task: 'Submit documentation',
                  owner: 'Rahul',
                  deadline_text: 'by Monday',
                  sentence_id: 0,
                  original_sentence:
                    'Rahul will complete the frontend by Friday and submit documentation by Monday.',
                },
              ],
            }),
          };
        },
      },
    };

    const baseUrl = await startTestServer({
      extractor: (params) => extractActionItems({ ...params, client: mockClient }),
    });

    const response = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: '- Rahul will complete the frontend by Friday and submit documentation by Monday.',
        meetingDate: '2026-12-01',
      }),
    });

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(body, {
      tasks: [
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
      ],
    });
  });

  it('handles missing meetingDate by flagging relative deadlines for review without inventing dates', async () => {
    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Prepare demo',
                  owner: 'Rahul',
                  deadline_text: 'tomorrow',
                  sentence_id: 0,
                  original_sentence: 'Rahul will prepare demo tomorrow.',
                },
              ],
            }),
          };
        },
      },
    };

    const baseUrl = await startTestServer({
      extractor: (params) => extractActionItems({ ...params, client: mockClient }),
    });

    const response = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: 'Rahul will prepare demo tomorrow.',
      }),
    });

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.tasks[0].deadline, 'Needs review');
    assert.equal(body.tasks[0].deadline_status, 'missing_reference');
    assert.equal(body.tasks[0].needs_review, true);
  });

  it('normalizes natural-language meetingDate and handles shared, missing, past, and ambiguous deadlines', async () => {
    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Build UI',
                  owner: 'Rahul',
                  deadline_text: 'in three days',
                  sentence_id: 0,
                  original_sentence: '',
                },
                {
                  task: 'Write tests',
                  owner: 'Priya',
                  deadline_text: 'in three days',
                  sentence_id: 0,
                  original_sentence: '',
                },
                {
                  task: 'Review security checklist',
                  owner: '',
                  deadline_text: '',
                  sentence_id: 1,
                  original_sentence: '',
                },
                {
                  task: 'Schedule pen test',
                  owner: 'Security',
                  deadline_text: 'maybe Friday',
                  sentence_id: 2,
                  original_sentence: '',
                },
                {
                  task: 'Close expired ticket',
                  owner: 'Ops',
                  deadline_text: 'Nov 20',
                  sentence_id: 3,
                  original_sentence: '',
                },
              ],
            }),
          };
        },
      },
    };

    const baseUrl = await startTestServer({
      extractor: (params) => extractActionItems({ ...params, client: mockClient }),
    });

    const response = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: [
          'Rahul will build UI and Priya will write tests in three days.',
          'Review security checklist.',
          'Security will schedule pen test maybe Friday.',
          'Ops should have closed the expired ticket by Nov 20.',
        ].join('\n'),
        meetingDate: 'December 1, 2026',
      }),
    });

    assert.equal(response.status, 200);
    const { tasks } = await response.json();
    assert.equal(tasks.length, 5);
    assert.equal(tasks[0].deadline, '2026-12-04');
    assert.equal(tasks[1].deadline, '2026-12-04');
    assert.equal(tasks[2].owner, 'Unassigned');
    assert.equal(tasks[2].deadline, 'Not specified');
    assert.equal(tasks[3].deadline, 'Needs review');
    assert.equal(tasks[3].needs_review, true);
    assert.equal(tasks[4].deadline, '2026-11-20');
    assert.equal(tasks[4].deadline_status, 'past');
    assert.equal(tasks[4].needs_review, true);
  });

  it('returns 400 when notes, malformed meetingDate, or payload format is invalid', async () => {
    const baseUrl = await startTestServer({
      extractor: async () => [],
    });

    const missingNotes = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: '   ', meetingDate: '2026-12-01' }),
    });
    assert.equal(missingNotes.status, 400);

    const invalidDate = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: 'Ship release.', meetingDate: 'not-a-date' }),
    });
    assert.equal(invalidDate.status, 400);

    const impossibleCalendarDate = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: 'Ship release.', meetingDate: '2026-02-30' }),
    });
    assert.equal(impossibleCalendarDate.status, 400);

    const nonStringDate = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: 'Ship release.', meetingDate: 20261201 }),
    });
    assert.equal(nonStringDate.status, 400);

    const arrayBody = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(['not', 'an', 'object']),
    });
    assert.equal(arrayBody.status, 400);

    const malformedJson = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    assert.equal(malformedJson.status, 400);
  });

  it('extracts all 6 tasks from the Section 8 validation notes with accurate owners and dates', async () => {
    const notes =
      'Rahul will complete the landing page by Friday. Priya should submit the report tomorrow. The team must finalize the database schema by December 10. Amit will submit the UI design by December 5 and complete testing by December 12. Someone should update the documentation by Monday.';

    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              tasks: [
                {
                  task: 'Complete landing page',
                  owner: 'Rahul',
                  deadline_text: 'by Friday',
                  sentence_id: 0,
                  original_sentence: 'Rahul will complete the landing page by Friday.',
                },
                {
                  task: 'Submit report',
                  owner: 'Priya',
                  deadline_text: 'tomorrow',
                  sentence_id: 1,
                  original_sentence: 'Priya should submit the report tomorrow.',
                },
                {
                  task: 'Finalize database schema',
                  owner: 'The team',
                  deadline_text: 'by December 10',
                  sentence_id: 2,
                  original_sentence: 'The team must finalize the database schema by December 10.',
                },
                {
                  task: 'Submit UI design',
                  owner: 'Amit',
                  deadline_text: 'by December 5',
                  sentence_id: 3,
                  original_sentence:
                    'Amit will submit the UI design by December 5 and complete testing by December 12.',
                },
                {
                  task: 'Complete testing',
                  owner: 'Amit',
                  deadline_text: 'by December 12',
                  sentence_id: 3,
                  original_sentence:
                    'Amit will submit the UI design by December 5 and complete testing by December 12.',
                },
                {
                  task: 'Update documentation',
                  owner: 'Someone',
                  deadline_text: 'by Monday',
                  sentence_id: 4,
                  original_sentence: 'Someone should update the documentation by Monday.',
                },
              ],
            }),
          };
        },
      },
    };

    const baseUrl = await startTestServer({
      extractor: (params) => extractActionItems({ ...params, client: mockClient }),
    });

    const response = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes,
        meetingDate: '2026-12-01',
      }),
    });

    assert.equal(response.status, 200);
    const { tasks } = await response.json();
    assert.equal(tasks.length, 6);
    assert.deepEqual(
      tasks.map((t) => ({ task: t.task, owner: t.owner, deadline: t.deadline })),
      [
        { task: 'Complete landing page', owner: 'Rahul', deadline: '2026-12-04' },
        { task: 'Submit report', owner: 'Priya', deadline: '2026-12-02' },
        { task: 'Finalize database schema', owner: 'Unassigned', deadline: '2026-12-10' },
        { task: 'Submit UI design', owner: 'Amit', deadline: '2026-12-05' },
        { task: 'Complete testing', owner: 'Amit', deadline: '2026-12-12' },
        { task: 'Update documentation', owner: 'Unassigned', deadline: '2026-12-07' },
      ],
    );
    assert.equal(
      tasks[3].original_sentence,
      'Amit will submit the UI design by December 5 and complete testing by December 12.',
    );
    assert.equal(
      tasks[4].original_sentence,
      'Amit will submit the UI design by December 5 and complete testing by December 12.',
    );
  });

  it('returns 404 for unknown routes and 200 for /health', async () => {
    const baseUrl = await startTestServer({
      extractor: async () => [],
    });

    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const unknown = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(unknown.status, 404);
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveDeadline } from '../src/utils/dateResolver.js';

// 2026-12-01 is a Tuesday
const MEETING_DATE = '2026-12-01';

describe('resolveDeadline', () => {
  it('resolves common relative date expressions using meetingDate as reference', () => {
    assert.equal(resolveDeadline('Today', MEETING_DATE).deadline, '2026-12-01');
    assert.equal(resolveDeadline('Tomorrow', MEETING_DATE).deadline, '2026-12-02');
    assert.equal(resolveDeadline('By Friday', MEETING_DATE).deadline, '2026-12-04');
    assert.equal(resolveDeadline('by Monday', MEETING_DATE).deadline, '2026-12-07');
    assert.equal(resolveDeadline('Next Monday', MEETING_DATE).deadline, '2026-12-07');
    assert.equal(resolveDeadline('In three days', MEETING_DATE).deadline, '2026-12-04');
    assert.equal(resolveDeadline('Within two weeks', MEETING_DATE).deadline, '2026-12-15');
    assert.equal(resolveDeadline('EOM', MEETING_DATE).deadline, '2026-12-31');
    assert.equal(resolveDeadline('Dec 18', MEETING_DATE).deadline, '2026-12-18');
  });

  it('handles missing deadlines without flagging for review', () => {
    const res = resolveDeadline('', MEETING_DATE);
    assert.deepEqual(res, {
      deadline_text: 'Not specified',
      deadline: 'Not specified',
      deadline_status: 'not_specified',
      needs_review: false,
      review_reason: null,
    });
  });

  it('flags past deadlines for review', () => {
    const res = resolveDeadline('2026-11-28', MEETING_DATE);
    assert.equal(res.deadline, '2026-11-28');
    assert.equal(res.deadline_status, 'past');
    assert.equal(res.needs_review, true);
    assert.match(res.review_reason, /earlier than meeting date/);

    const yesterday = resolveDeadline('yesterday', MEETING_DATE);
    assert.equal(yesterday.deadline, '2026-11-30');
    assert.equal(yesterday.deadline_status, 'past');
    assert.equal(yesterday.needs_review, true);
  });

  it('flags ambiguous deadlines for review', () => {
    for (const expr of ['soon', 'ASAP', 'sometime next quarter', 'Q1']) {
      const res = resolveDeadline(expr, MEETING_DATE);
      assert.equal(res.deadline, null);
      assert.equal(res.deadline_status, 'ambiguous');
      assert.equal(res.needs_review, true);
    }
  });

  it('flags relative deadlines when meetingDate is missing, while resolving explicit ISO dates', () => {
    const rel = resolveDeadline('by Friday', null);
    assert.equal(rel.deadline, null);
    assert.equal(rel.deadline_status, 'ambiguous');
    assert.equal(rel.needs_review, true);
    assert.match(rel.review_reason, /Missing or invalid meeting date/);

    const abs = resolveDeadline('2026-12-20', null);
    assert.equal(abs.deadline, '2026-12-20');
    assert.equal(abs.deadline_status, 'resolved');
    assert.equal(abs.needs_review, false);

    const none = resolveDeadline('Not specified', null);
    assert.equal(none.deadline, 'Not specified');
    assert.equal(none.needs_review, false);
  });
});

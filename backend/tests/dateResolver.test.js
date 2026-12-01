import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseReferenceDate, resolveDeadline } from '../src/utils/dateResolver.js';

describe('parseReferenceDate', () => {
  it('parses ISO and explicit full-year date strings accurately', () => {
    assert.deepEqual(parseReferenceDate('2026-12-01')?.iso, '2026-12-01');
    assert.deepEqual(parseReferenceDate('2026-12-01T14:30:00Z')?.iso, '2026-12-01');
    assert.deepEqual(parseReferenceDate('2026/12/01')?.iso, '2026-12-01');
    assert.deepEqual(parseReferenceDate('December 1, 2026')?.iso, '2026-12-01');
    assert.deepEqual(parseReferenceDate('1st Dec 2026')?.iso, '2026-12-01');
  });

  it('rejects invalid calendar dates and non-date strings', () => {
    assert.equal(parseReferenceDate('2026-02-30'), null);
    assert.equal(parseReferenceDate('2026-13-01'), null);
    assert.equal(parseReferenceDate('not-a-date'), null);
    assert.equal(parseReferenceDate('12345'), null);
    assert.equal(parseReferenceDate(''), null);
    assert.equal(parseReferenceDate(null), null);
  });
});

describe('resolveDeadline', () => {
  const REF = '2026-12-01'; // Tuesday

  it('resolves core relative expressions using meetingDate, not system date', () => {
    assert.equal(resolveDeadline('Today', REF).deadline, '2026-12-01');
    assert.equal(resolveDeadline('Tomorrow', REF).deadline, '2026-12-02');
    assert.equal(resolveDeadline('By Friday', REF).deadline, '2026-12-04');
    assert.equal(resolveDeadline('by Monday', REF).deadline, '2026-12-07');
    assert.equal(resolveDeadline('Next Monday', REF).deadline, '2026-12-07');
    assert.equal(resolveDeadline('In three days', REF).deadline, '2026-12-04');
    assert.equal(resolveDeadline('Within two weeks', REF).deadline, '2026-12-15');

    // Verify independence from current system clock using a leap-year historical date
    assert.equal(resolveDeadline('Tomorrow', '2020-02-28').deadline, '2020-02-29');
    assert.equal(resolveDeadline('Tomorrow', '2026-12-31').deadline, '2027-01-01');
  });

  it('resolves additional natural-language expressions cleanly', () => {
    assert.equal(resolveDeadline('EOD', REF).deadline, '2026-12-01');
    assert.equal(resolveDeadline('by 5pm today', REF).deadline, '2026-12-01');
    assert.equal(resolveDeadline('tomorrow morning', REF).deadline, '2026-12-02');
    assert.equal(resolveDeadline('day after tomorrow', REF).deadline, '2026-12-03');
    assert.equal(resolveDeadline('next Friday', REF).deadline, '2026-12-11');
    assert.equal(resolveDeadline('next Monday', '2026-11-30').deadline, '2026-12-07');
    assert.equal(resolveDeadline('this Monday', '2026-11-30').deadline, '2026-11-30');
    assert.equal(resolveDeadline('in a week', REF).deadline, '2026-12-08');
    assert.equal(resolveDeadline('in 5 business days', '2026-12-04').deadline, '2026-12-11');
    assert.equal(resolveDeadline('in twenty one days', REF).deadline, '2026-12-22');
    assert.equal(resolveDeadline('in 1 month', '2026-01-31').deadline, '2026-02-28');
    assert.equal(resolveDeadline('in 1 month', '2024-01-31').deadline, '2024-02-29');
    assert.equal(resolveDeadline('end of week', REF).deadline, '2026-12-04');
    assert.equal(resolveDeadline('end of next week', REF).deadline, '2026-12-11');
    assert.equal(resolveDeadline('EOM', REF).deadline, '2026-12-31');
    assert.equal(resolveDeadline('end of year', REF).deadline, '2026-12-31');
    assert.equal(resolveDeadline('on Dec 10', REF).deadline, '2026-12-10');
    assert.equal(resolveDeadline('15th December', REF).deadline, '2026-12-15');
    assert.equal(resolveDeadline('by 15/12/2026', REF).deadline, '2026-12-15');
    assert.equal(resolveDeadline('by 12/15/2026', REF).deadline, '2026-12-15');
    assert.equal(resolveDeadline('Jan 5', '2026-12-20').deadline, '2027-01-05');
    assert.equal(resolveDeadline('by the 20th', REF).deadline, '2026-12-20');
    assert.equal(resolveDeadline('by the 2nd', '2026-12-10').deadline, '2027-01-02');
  });

  it('returns Not specified when deadline is missing without flagging for review', () => {
    for (const missing of ['', '   ', null, undefined, 'None', 'N/A', 'not specified']) {
      const res = resolveDeadline(missing, REF);
      assert.deepEqual(res, {
        deadline: 'Not specified',
        deadline_text: '',
        deadline_status: 'not_specified',
        needs_review: false,
        review_reason: null,
      });
    }
  });

  it('resolves past deadlines and flags them for review', () => {
    const explicitIsoPast = resolveDeadline('2026-11-28', REF);
    assert.equal(explicitIsoPast.deadline, '2026-11-28');
    assert.equal(explicitIsoPast.deadline_status, 'past');
    assert.equal(explicitIsoPast.needs_review, true);
    assert.match(explicitIsoPast.review_reason, /before the meeting date/);

    const yesterday = resolveDeadline('yesterday', REF);
    assert.equal(yesterday.deadline, '2026-11-30');
    assert.equal(yesterday.deadline_status, 'past');
    assert.equal(yesterday.needs_review, true);

    const lastFri = resolveDeadline('last Friday', REF);
    assert.equal(lastFri.deadline, '2026-11-27');
    assert.equal(lastFri.deadline_status, 'past');
    assert.equal(lastFri.needs_review, true);

    const twoDaysAgo = resolveDeadline('two days ago', REF);
    assert.equal(twoDaysAgo.deadline, '2026-11-29');
    assert.equal(twoDaysAgo.deadline_status, 'past');
    assert.equal(twoDaysAgo.needs_review, true);

    const explicitPast = resolveDeadline('Nov 20', REF);
    assert.equal(explicitPast.deadline, '2026-11-20');
    assert.equal(explicitPast.deadline_status, 'past');
    assert.equal(explicitPast.needs_review, true);
  });

  it('flags ambiguous or unresolvable deadlines for review without inventing dates', () => {
    const ambiguousCases = [
      'soon',
      'ASAP',
      'next week',
      'in a few days',
      'maybe Friday',
      'around Monday',
      'Friday or Monday',
      '04/05/2026',
      'Q1',
      'sometime next quarter',
      'TBD',
      '2026-02-30',
      'after the client demo',
    ];

    for (const expr of ambiguousCases) {
      const res = resolveDeadline(expr, REF);
      assert.equal(res.deadline, 'Needs review', `Expected Needs review for "${expr}"`);
      assert.equal(res.deadline_status, 'ambiguous', `Expected ambiguous status for "${expr}"`);
      assert.equal(res.needs_review, true, `Expected needs_review=true for "${expr}"`);
      assert.ok(res.review_reason, `Expected review_reason for "${expr}"`);
    }
  });

  it('does not fall back to system date when meetingDate is missing or invalid', () => {
    const relMissing = resolveDeadline('tomorrow', null);
    assert.equal(relMissing.deadline, 'Needs review');
    assert.equal(relMissing.deadline_status, 'missing_reference');
    assert.equal(relMissing.needs_review, true);

    const weekdayMissing = resolveDeadline('by Friday', '');
    assert.equal(weekdayMissing.deadline, 'Needs review');
    assert.equal(weekdayMissing.deadline_status, 'missing_reference');
    assert.equal(weekdayMissing.needs_review, true);

    const explicit = resolveDeadline('2026-12-20', null);
    assert.equal(explicit.deadline, '2026-12-20');
    assert.equal(explicit.deadline_status, 'resolved');
    assert.equal(explicit.needs_review, false);

    const none = resolveDeadline('Not specified', null);
    assert.equal(none.deadline, 'Not specified');
    assert.equal(none.needs_review, false);
  });
});

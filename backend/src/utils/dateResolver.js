const MS_PER_DAY = 24 * 60 * 60 * 1000;

const MONTH_MAP = new Map([
  ['january', 1],
  ['jan', 1],
  ['february', 2],
  ['feb', 2],
  ['march', 3],
  ['mar', 3],
  ['april', 4],
  ['apr', 4],
  ['may', 5],
  ['june', 6],
  ['jun', 6],
  ['july', 7],
  ['jul', 7],
  ['august', 8],
  ['aug', 8],
  ['september', 9],
  ['sep', 9],
  ['sept', 9],
  ['october', 10],
  ['oct', 10],
  ['november', 11],
  ['nov', 11],
  ['december', 12],
  ['dec', 12],
]);

const WEEKDAY_MAP = new Map([
  ['sunday', 0],
  ['sun', 0],
  ['monday', 1],
  ['mon', 1],
  ['tuesday', 2],
  ['tue', 2],
  ['tues', 2],
  ['wednesday', 3],
  ['wed', 3],
  ['thursday', 4],
  ['thu', 4],
  ['thur', 4],
  ['thurs', 4],
  ['friday', 5],
  ['fri', 5],
  ['saturday', 6],
  ['sat', 6],
]);

const ONES_WORDS = new Map([
  ['zero', 0],
  ['a', 1],
  ['an', 1],
  ['one', 1],
  ['two', 2],
  ['three', 3],
  ['four', 4],
  ['five', 5],
  ['six', 6],
  ['seven', 7],
  ['eight', 8],
  ['nine', 9],
  ['ten', 10],
  ['eleven', 11],
  ['twelve', 12],
  ['thirteen', 13],
  ['fourteen', 14],
  ['fifteen', 15],
  ['sixteen', 16],
  ['seventeen', 17],
  ['eighteen', 18],
  ['nineteen', 19],
]);

const TENS_WORDS = new Map([
  ['twenty', 20],
  ['thirty', 30],
  ['forty', 40],
  ['fifty', 50],
  ['sixty', 60],
  ['seventy', 70],
  ['eighty', 80],
  ['ninety', 90],
]);

const MISSING_DEADLINE_VALUES = new Set([
  '',
  'none',
  'null',
  'n/a',
  'na',
  'not specified',
  'unspecified',
  'not mentioned',
  'no deadline',
]);

const AMBIGUOUS_EXACT_VALUES = new Set([
  'soon',
  'asap',
  'a.s.a.p',
  'a.s.a.p.',
  'immediately',
  'urgent',
  'urgently',
  'later',
  'eventually',
  'shortly',
  'sometime',
  'some time',
  'whenever',
  'tbd',
  'tba',
  'tbc',
  'to be decided',
  'to be determined',
  'to be confirmed',
  'pending',
  'when possible',
  'when ready',
  'at the earliest',
  'earliest',
  'this week',
  'next week',
  'following week',
  'the following week',
  'last week',
  'this month',
  'next month',
  'last month',
  'this year',
  'next year',
  'last year',
  'this weekend',
  'next weekend',
  'the weekend',
  'weekend',
  'this quarter',
  'next quarter',
  'end of sprint',
  'next sprint',
  'mid-week',
  'midweek',
  'mid-month',
  'midmonth',
]);

const UNCERTAINTY_PREFIX_REGEX =
  /^(?:maybe|perhaps|probably|possibly|roughly|approximately|approx\.?|circa|around|about|tentatively|ideally|preferably|sometime)\b/i;

const VAGUE_QUANTIFIER_REGEX = /\b(?:few|several|couple|some|many|multiple)\b/i;

const ALTERNATIVE_OR_RANGE_REGEX =
  /\b(?:or|between)\b|\b(?:early|mid|late)\s+(?:this|next|last)?\s*(?:week|month|year|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/i;

const QUARTER_REGEX = /^(?:by\s+|in\s+|end\s+of\s+)?q[1-4](?:\s+\d{4})?$/i;

const MONTH_PATTERN =
  '(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\\.?';

const WEEKDAY_PATTERN =
  '(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat)';

/**
 * Returns the number of days in a given calendar month (1-12).
 *
 * @param {number} year
 * @param {number} month
 * @returns {number}
 */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Validates that (year, month, day) represents an actual Gregorian calendar date.
 *
 * @param {number} year
 * @param {number} month
 * @param {number} day
 * @returns {boolean}
 */
function isValidCalendarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  return day <= daysInMonth(year, month);
}

/**
 * Creates a UTC-backed date descriptor from validated year, month (1-12), and day (1-31).
 *
 * @param {number} year
 * @param {number} month
 * @param {number} day
 * @returns {{ year: number, month: number, day: number, iso: string, dayOfWeek: number, utcMs: number } | null}
 */
function buildDateRecord(year, month, day) {
  if (!isValidCalendarDate(year, month, day)) {
    return null;
  }
  const utcMs = Date.UTC(year, month - 1, day);
  const dt = new Date(utcMs);
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return {
    year,
    month,
    day,
    iso,
    dayOfWeek: dt.getUTCDay(),
    utcMs,
  };
}

/**
 * Adds calendar days to a date record using UTC arithmetic.
 *
 * @param {{ year: number, month: number, day: number, utcMs: number }} dateRecord
 * @param {number} deltaDays
 */
function addDays(dateRecord, deltaDays) {
  const dt = new Date(dateRecord.utcMs + deltaDays * MS_PER_DAY);
  return buildDateRecord(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Adds business days (Monday-Friday) to a date record.
 *
 * @param {{ year: number, month: number, day: number, utcMs: number }} dateRecord
 * @param {number} count
 */
function addBusinessDays(dateRecord, count) {
  if (count === 0) {
    return buildDateRecord(dateRecord.year, dateRecord.month, dateRecord.day);
  }
  const step = count > 0 ? 1 : -1;
  let remaining = Math.abs(count);
  let cursor = dateRecord;

  while (remaining > 0) {
    cursor = addDays(cursor, step);
    if (cursor.dayOfWeek !== 0 && cursor.dayOfWeek !== 6) {
      remaining -= 1;
    }
  }
  return cursor;
}

/**
 * Adds calendar months to a date record, clamping the day to the target month's length.
 *
 * @param {{ year: number, month: number, day: number }} dateRecord
 * @param {number} deltaMonths
 */
function addMonths(dateRecord, deltaMonths) {
  const totalMonths = dateRecord.year * 12 + (dateRecord.month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  const targetDay = Math.min(dateRecord.day, daysInMonth(targetYear, targetMonth));
  return buildDateRecord(targetYear, targetMonth, targetDay);
}

/**
 * Parses an integer or English number word (e.g., "3", "three", "a", "twenty-one") up to 999.
 *
 * @param {string} raw
 * @returns {number | null}
 */
function parseNumberToken(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const cleaned = raw.trim().toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ');
  if (/^\d+$/.test(cleaned)) {
    const val = Number.parseInt(cleaned, 10);
    return Number.isFinite(val) ? val : null;
  }
  if (ONES_WORDS.has(cleaned)) {
    return ONES_WORDS.get(cleaned);
  }
  if (TENS_WORDS.has(cleaned)) {
    return TENS_WORDS.get(cleaned);
  }
  const parts = cleaned.split(' ');
  if (parts.length === 2 && TENS_WORDS.has(parts[0]) && ONES_WORDS.has(parts[1])) {
    const ones = ONES_WORDS.get(parts[1]);
    if (ones >= 1 && ones <= 9) {
      return TENS_WORDS.get(parts[0]) + ones;
    }
  }
  return null;
}

/**
 * Parses an explicit full-year calendar date string (ISO YYYY-MM-DD, YYYY/MM/DD,
 * ISO datetime prefix, Month D YYYY, or D Month YYYY). Returns null if invalid or ambiguous.
 *
 * @param {string} input
 */
export function parseReferenceDate(input) {
  if (typeof input !== 'string') {
    return null;
  }
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // ISO date or ISO datetime prefix: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    return buildDateRecord(year, month, day);
  }

  // Month D, YYYY (e.g., "December 1, 2026" or "Dec 1st, 2026")
  const monthFirstMatch = trimmed.match(
    new RegExp(`^${MONTH_PATTERN}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})$`, 'i'),
  );
  if (monthFirstMatch) {
    const month = MONTH_MAP.get(monthFirstMatch[1].toLowerCase());
    const day = Number.parseInt(monthFirstMatch[2], 10);
    const year = Number.parseInt(monthFirstMatch[3], 10);
    return buildDateRecord(year, month, day);
  }

  // D Month YYYY (e.g., "1 December 2026" or "1st Dec, 2026")
  const dayFirstMatch = trimmed.match(
    new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_PATTERN},?\\s+(\\d{4})$`, 'i'),
  );
  if (dayFirstMatch) {
    const day = Number.parseInt(dayFirstMatch[1], 10);
    const month = MONTH_MAP.get(dayFirstMatch[2].toLowerCase());
    const year = Number.parseInt(dayFirstMatch[3], 10);
    return buildDateRecord(year, month, day);
  }

  return null;
}

/**
 * Strips leading deadline prepositions and trailing time-of-day qualifiers.
 *
 * @param {string} expr
 * @returns {string}
 */
function stripPrepositionsAndTime(expr) {
  let cleaned = expr
    .trim()
    .replace(/^[`"']|[`"']$/g, '')
    .replace(/[.,;:!?]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip leading deadline prepositions (do NOT strip "in", "within", "after" used for durations)
  cleaned = cleaned.replace(
    /^(?:no later than|on or before|due by|due on|latest by|due|by|on|before|until|till|for)\s+/i,
    '',
  );

  // Strip trailing time-of-day qualifiers (e.g., "Friday by 5pm", "tomorrow morning", "Monday EOD")
  cleaned = cleaned.replace(
    /\s+(?:by|at|around|before)?\s*(?:\d{1,2}(?::\d{2})?\s*(?:am|pm)|noon|midnight)$/i,
    '',
  );
  cleaned = cleaned.replace(/\s+(?:morning|afternoon|evening|night|eod|cob)$/i, '');

  // Strip leading time-of-day qualifier followed by date (e.g., "5pm today", "eod tomorrow")
  cleaned = cleaned.replace(
    /^(?:\d{1,2}(?::\d{2})?\s*(?:am|pm)|eod|cob|end of day|end of the day)\s+(?:on\s+)?/i,
    '',
  );

  return cleaned.trim();
}

/**
 * Formats a resolved date record against the reference meeting date,
 * flagging past dates for review.
 *
 * @param {{ iso: string }} resolvedRecord
 * @param {{ iso: string } | null} refDate
 * @param {string} rawDeadlineText
 */
function formatResolvedResult(resolvedRecord, refDate, rawDeadlineText) {
  if (refDate && resolvedRecord.iso < refDate.iso) {
    return {
      deadline: resolvedRecord.iso,
      deadline_text: rawDeadlineText,
      deadline_status: 'past',
      needs_review: true,
      review_reason: `Resolved deadline (${resolvedRecord.iso}) is before the meeting date (${refDate.iso}).`,
    };
  }

  return {
    deadline: resolvedRecord.iso,
    deadline_text: rawDeadlineText,
    deadline_status: 'resolved',
    needs_review: false,
    review_reason: null,
  };
}

/**
 * Builds an ambiguous / needs-review result without inventing a date.
 *
 * @param {string} rawDeadlineText
 * @param {string} reason
 */
function buildAmbiguousResult(rawDeadlineText, reason) {
  return {
    deadline: 'Needs review',
    deadline_text: rawDeadlineText,
    deadline_status: 'ambiguous',
    needs_review: true,
    review_reason: reason,
  };
}

/**
 * Parses an explicit date expression (ISO, Month+Day, or Slash numeric) when it may omit year.
 *
 * @param {string} normalized
 * @param {{ year: number, month: number, day: number, utcMs: number } | null} refDate
 * @returns {{ status: 'resolved', date: object } | { status: 'ambiguous', reason: string } | { status: 'missing_reference', reason: string } | null}
 */
function tryParseExplicitDate(normalized, refDate) {
  // 1. Full explicit date (YYYY-MM-DD, YYYY/MM/DD, Month D YYYY, D Month YYYY)
  const fullExplicit = parseReferenceDate(normalized);
  if (fullExplicit) {
    return { status: 'resolved', date: fullExplicit };
  }

  // Catch invalid YYYY-MM-DD / YYYY/MM/DD like 2026-02-30 so it isn't misread
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(normalized)) {
    return { status: 'ambiguous', reason: `Invalid calendar date "${normalized}".` };
  }

  // 2. Numeric slash/dash date with 4-digit year: MM/DD/YYYY or DD/MM/YYYY
  const numericYearMatch = normalized.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (numericYearMatch) {
    const first = Number.parseInt(numericYearMatch[1], 10);
    const second = Number.parseInt(numericYearMatch[2], 10);
    const year = Number.parseInt(numericYearMatch[3], 10);

    if (first <= 12 && second <= 12 && first !== second) {
      return {
        status: 'ambiguous',
        reason: `Ambiguous numeric date "${normalized}" (could be MM/DD or DD/MM).`,
      };
    }

    const month = first > 12 ? second : first;
    const day = first > 12 ? first : second;
    const record = buildDateRecord(year, month, day);
    if (!record) {
      return { status: 'ambiguous', reason: `Invalid calendar date "${normalized}".` };
    }
    return { status: 'resolved', date: record };
  }

  // 3. Month + Day without year (e.g., "Dec 5", "December 5th", "5 Dec", "the 5th of December")
  let month = null;
  let day = null;

  const monthDayMatch = normalized.match(
    new RegExp(`^(?:the\\s+)?${MONTH_PATTERN}\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i'),
  );
  if (monthDayMatch) {
    month = MONTH_MAP.get(monthDayMatch[1].toLowerCase());
    day = Number.parseInt(monthDayMatch[2], 10);
  } else {
    const dayMonthMatch = normalized.match(
      new RegExp(`^(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_PATTERN}$`, 'i'),
    );
    if (dayMonthMatch) {
      day = Number.parseInt(dayMonthMatch[1], 10);
      month = MONTH_MAP.get(dayMonthMatch[2].toLowerCase());
    }
  }

  if (month !== null && day !== null) {
    if (!refDate) {
      return {
        status: 'missing_reference',
        reason: `Cannot infer year for "${normalized}" without a valid meetingDate.`,
      };
    }

    const candidate = buildDateRecord(refDate.year, month, day);
    if (!candidate) {
      return { status: 'ambiguous', reason: `Invalid calendar date "${normalized}".` };
    }

    // Wrap into next year only when the date in the meeting year is >180 days in the past (e.g. Dec -> Jan).
    const diffDays = (candidate.utcMs - refDate.utcMs) / MS_PER_DAY;
    if (diffDays < -180) {
      const nextYearCandidate = buildDateRecord(refDate.year + 1, month, day);
      if (nextYearCandidate) {
        return { status: 'resolved', date: nextYearCandidate };
      }
    }
    return { status: 'resolved', date: candidate };
  }

  // 4. Numeric Month/Day without year (e.g. "12/15", "15/12", "04/05")
  const shortNumericMatch = normalized.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (shortNumericMatch) {
    const first = Number.parseInt(shortNumericMatch[1], 10);
    const second = Number.parseInt(shortNumericMatch[2], 10);
    if (first <= 12 && second <= 12 && first !== second) {
      return {
        status: 'ambiguous',
        reason: `Ambiguous numeric date "${normalized}" (could be MM/DD or DD/MM).`,
      };
    }
    if (!refDate) {
      return {
        status: 'missing_reference',
        reason: `Cannot infer year for "${normalized}" without a valid meetingDate.`,
      };
    }
    const m = first > 12 ? second : first;
    const d = first > 12 ? first : second;
    const candidate = buildDateRecord(refDate.year, m, d);
    if (!candidate) {
      return { status: 'ambiguous', reason: `Invalid calendar date "${normalized}".` };
    }
    return { status: 'resolved', date: candidate };
  }

  return null;
}

/**
 * Applies a signed duration offset (e.g. +3 days, -2 weeks, +5 business days) to a reference date.
 *
 * @param {{ year: number, month: number, day: number, utcMs: number }} refDate
 * @param {number} signedCount
 * @param {string} rawUnit
 */
function applyDurationOffset(refDate, signedCount, rawUnit) {
  const unit = rawUnit.toLowerCase().replace(/\s+/g, ' ');
  if (
    unit.startsWith('business') ||
    unit.startsWith('working') ||
    unit.startsWith('workday') ||
    unit.startsWith('weekday')
  ) {
    return addBusinessDays(refDate, signedCount);
  }
  if (unit.startsWith('day')) {
    return addDays(refDate, signedCount);
  }
  if (unit.startsWith('week')) {
    return addDays(refDate, signedCount * 7);
  }
  if (unit.startsWith('fortnight')) {
    return addDays(refDate, signedCount * 14);
  }
  if (unit.startsWith('month')) {
    return addMonths(refDate, signedCount);
  }
  if (unit.startsWith('year')) {
    return addMonths(refDate, signedCount * 12);
  }
  return null;
}

/**
 * Deterministically resolves a raw deadline expression into a YYYY-MM-DD date
 * relative to the meetingDate, or classifies it as Not specified / Ambiguous / Past.
 * Never falls back to the current system date.
 *
 * @param {unknown} deadlineText
 * @param {string | null | undefined} meetingDate
 * @returns {{
 *   deadline: string,
 *   deadline_text: string,
 *   deadline_status: 'resolved' | 'not_specified' | 'ambiguous' | 'past' | 'missing_reference',
 *   needs_review: boolean,
 *   review_reason: string | null,
 * }}
 */
export function resolveDeadline(deadlineText, meetingDate) {
  const raw = typeof deadlineText === 'string' ? deadlineText.trim() : '';
  const strippedCheck = raw.replace(/[.,;:!?]+$/, '').trim().toLowerCase();

  if (MISSING_DEADLINE_VALUES.has(strippedCheck)) {
    return {
      deadline: 'Not specified',
      deadline_text: '',
      deadline_status: 'not_specified',
      needs_review: false,
      review_reason: null,
    };
  }

  const refDate = parseReferenceDate(meetingDate);

  // Check explicit ambiguity markers before stripping prepositions
  if (
    AMBIGUOUS_EXACT_VALUES.has(strippedCheck) ||
    UNCERTAINTY_PREFIX_REGEX.test(strippedCheck) ||
    VAGUE_QUANTIFIER_REGEX.test(strippedCheck) ||
    ALTERNATIVE_OR_RANGE_REGEX.test(strippedCheck) ||
    QUARTER_REGEX.test(strippedCheck)
  ) {
    return buildAmbiguousResult(raw, `Ambiguous deadline expression: "${raw}".`);
  }

  const normalized = stripPrepositionsAndTime(raw);
  const lower = normalized.toLowerCase();

  if (AMBIGUOUS_EXACT_VALUES.has(lower)) {
    return buildAmbiguousResult(raw, `Ambiguous deadline expression: "${raw}".`);
  }

  // Try explicit calendar dates first (full-year dates can resolve even without meetingDate)
  const explicit = tryParseExplicitDate(normalized, refDate);
  if (explicit) {
    if (explicit.status === 'resolved') {
      return formatResolvedResult(explicit.date, refDate, raw);
    }
    if (explicit.status === 'missing_reference') {
      return {
        deadline: 'Needs review',
        deadline_text: raw,
        deadline_status: 'missing_reference',
        needs_review: true,
        review_reason: explicit.reason,
      };
    }
    return buildAmbiguousResult(raw, explicit.reason);
  }

  // All remaining expressions are relative and require a valid meetingDate
  if (!refDate) {
    return {
      deadline: 'Needs review',
      deadline_text: raw,
      deadline_status: 'missing_reference',
      needs_review: true,
      review_reason: `Cannot resolve relative deadline "${raw}" without a valid meetingDate.`,
    };
  }

  // Today / EOD / COB / Tonight
  if (/^(?:today|tonight|eod|cob|end of day|end of the day|close of business)$/i.test(lower)) {
    return formatResolvedResult(refDate, refDate, raw);
  }

  // Tomorrow / Day after tomorrow / Yesterday / Day before yesterday
  if (/^(?:tomorrow|tmrw|tom)$/i.test(lower)) {
    return formatResolvedResult(addDays(refDate, 1), refDate, raw);
  }
  if (/^(?:the\s+)?day after tomorrow$|^overmorrow$/i.test(lower)) {
    return formatResolvedResult(addDays(refDate, 2), refDate, raw);
  }
  if (/^yesterday$/i.test(lower)) {
    return formatResolvedResult(addDays(refDate, -1), refDate, raw);
  }
  if (/^(?:the\s+)?day before yesterday$/i.test(lower)) {
    return formatResolvedResult(addDays(refDate, -2), refDate, raw);
  }

  // Next business/working day
  if (/^next\s+(?:business|working)\s+day$|^next\s+workday$/i.test(lower)) {
    return formatResolvedResult(addBusinessDays(refDate, 1), refDate, raw);
  }

  // Relative duration: "in three days", "within two weeks", "in 5 business days", "2 days from now"
  const futureDurationMatch = lower.match(
    /^(?:in|within|after)?\s*([a-z0-9-]+(?:\s+[a-z0-9-]+)??)\s+(business\s+days?|working\s+days?|workdays?|weekdays?|days?|weeks?|fortnights?|months?|years?)(?:\s+(?:from\s+(?:now|today)|later))?$/i,
  );
  if (futureDurationMatch) {
    const count = parseNumberToken(futureDurationMatch[1]);
    if (count !== null && count >= 0) {
      const target = applyDurationOffset(refDate, count, futureDurationMatch[2]);
      if (target) {
        return formatResolvedResult(target, refDate, raw);
      }
    }
  }

  // Past relative duration: "2 days ago", "three weeks ago"
  const pastDurationMatch = lower.match(
    /^([a-z0-9-]+(?:\s+[a-z0-9-]+)??)\s+(business\s+days?|working\s+days?|workdays?|days?|weeks?|fortnights?|months?|years?)\s+ago$/i,
  );
  if (pastDurationMatch) {
    const count = parseNumberToken(pastDurationMatch[1]);
    if (count !== null && count >= 0) {
      const target = applyDurationOffset(refDate, -count, pastDurationMatch[2]);
      if (target) {
        return formatResolvedResult(target, refDate, raw);
      }
    }
  }

  // End/Start of week, month, year
  if (/^(?:eow|end\s+of\s+(?:the\s+|this\s+)?week)$/i.test(lower)) {
    // Business end of week (Friday) when meeting is Mon-Fri; ambiguous on weekend
    if (refDate.dayOfWeek === 0 || refDate.dayOfWeek === 6) {
      return buildAmbiguousResult(raw, `Ambiguous deadline expression "${raw}" on a weekend.`);
    }
    return formatResolvedResult(addDays(refDate, 5 - refDate.dayOfWeek), refDate, raw);
  }
  if (/^end\s+of\s+next\s+week$/i.test(lower)) {
    const currentIsoDay = refDate.dayOfWeek === 0 ? 7 : refDate.dayOfWeek;
    return formatResolvedResult(addDays(refDate, 7 - currentIsoDay + 5), refDate, raw);
  }
  if (/^(?:start|beginning)\s+of\s+next\s+week$/i.test(lower)) {
    const currentIsoDay = refDate.dayOfWeek === 0 ? 7 : refDate.dayOfWeek;
    return formatResolvedResult(addDays(refDate, 7 - currentIsoDay + 1), refDate, raw);
  }
  if (/^(?:eom|end\s+of\s+(?:the\s+|this\s+)?month)$/i.test(lower)) {
    const lastDay = daysInMonth(refDate.year, refDate.month);
    return formatResolvedResult(buildDateRecord(refDate.year, refDate.month, lastDay), refDate, raw);
  }
  if (/^end\s+of\s+next\s+month$/i.test(lower)) {
    const nextMonth = addMonths(buildDateRecord(refDate.year, refDate.month, 1), 1);
    const lastDay = daysInMonth(nextMonth.year, nextMonth.month);
    return formatResolvedResult(buildDateRecord(nextMonth.year, nextMonth.month, lastDay), refDate, raw);
  }
  if (/^(?:start|beginning)\s+of\s+next\s+month$/i.test(lower)) {
    const nextMonth = addMonths(buildDateRecord(refDate.year, refDate.month, 1), 1);
    return formatResolvedResult(nextMonth, refDate, raw);
  }
  if (/^(?:eoy|end\s+of\s+(?:the\s+|this\s+)?year)$/i.test(lower)) {
    return formatResolvedResult(buildDateRecord(refDate.year, 12, 31), refDate, raw);
  }

  // Weekday expressions: "Friday", "this Friday", "next Monday", "last Friday"
  const weekdayMatch = lower.match(
    new RegExp(`^(?:(this|coming|upcoming|next|last|past|previous)\\s+)?${WEEKDAY_PATTERN}$`, 'i'),
  );
  if (weekdayMatch) {
    const modifier = weekdayMatch[1]?.toLowerCase() || '';
    const targetDay = WEEKDAY_MAP.get(weekdayMatch[2].toLowerCase());

    if (modifier === 'last' || modifier === 'past' || modifier === 'previous') {
      const diff = (refDate.dayOfWeek - targetDay + 7) % 7 || 7;
      return formatResolvedResult(addDays(refDate, -diff), refDate, raw);
    }

    if (modifier === 'next') {
      const currentIsoDay = refDate.dayOfWeek === 0 ? 7 : refDate.dayOfWeek;
      const targetIsoDay = targetDay === 0 ? 7 : targetDay;
      const offset = 7 - currentIsoDay + targetIsoDay;
      return formatResolvedResult(addDays(refDate, offset), refDate, raw);
    }

    // Bare weekday or "this/coming/upcoming <weekday>": upcoming occurrence on or after meetingDate
    const offset = (targetDay - refDate.dayOfWeek + 7) % 7;
    return formatResolvedResult(addDays(refDate, offset), refDate, raw);
  }

  // Ordinal day of month only (e.g., "the 15th", "15th")
  const ordinalDayMatch = lower.match(/^(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)$/i);
  if (ordinalDayMatch) {
    const day = Number.parseInt(ordinalDayMatch[1], 10);
    if (day >= 1 && day <= 31) {
      if (day >= refDate.day) {
        const candidate = buildDateRecord(refDate.year, refDate.month, day);
        if (candidate) {
          return formatResolvedResult(candidate, refDate, raw);
        }
      } else {
        const nextMonthBase = addMonths(buildDateRecord(refDate.year, refDate.month, 1), 1);
        const candidate = buildDateRecord(nextMonthBase.year, nextMonthBase.month, day);
        if (candidate) {
          return formatResolvedResult(candidate, refDate, raw);
        }
      }
      return buildAmbiguousResult(raw, `Invalid day of month in deadline "${raw}".`);
    }
  }

  // Any unrecognized non-empty expression is conservatively flagged for review
  return buildAmbiguousResult(raw, `Unrecognized or ambiguous deadline expression: "${raw}".`);
}

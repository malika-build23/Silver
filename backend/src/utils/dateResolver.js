const WEEKDAYS = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

const MONTHS = {
  january: 0,
  jan: 0,
  february: 1,
  feb: 1,
  march: 2,
  mar: 2,
  april: 3,
  apr: 3,
  may: 4,
  june: 5,
  jun: 5,
  july: 6,
  jul: 6,
  august: 7,
  aug: 7,
  september: 8,
  sep: 8,
  sept: 8,
  october: 9,
  oct: 9,
  november: 10,
  nov: 10,
  december: 11,
  dec: 11,
};

const NUMBER_WORDS = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  couple: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
};

const MISSING_DEADLINE_VALUES = new Set([
  '',
  'not specified',
  'none',
  'null',
  'n/a',
  'na',
  'no deadline',
]);

/**
 * Parses a YYYY-MM-DD or valid date string into a UTC midnight Date.
 * Returns null if missing or invalid.
 *
 * @param {unknown} dateInput
 * @returns {Date | null}
 */
export function parseReferenceDate(dateInput) {
  if (typeof dateInput !== 'string' || !dateInput.trim()) {
    return null;
  }

  const trimmed = dateInput.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(Date.UTC(year, month, day));
    if (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month &&
      d.getUTCDate() === day
    ) {
      return d;
    }
    return null;
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) {
    return null;
  }
  const parsed = new Date(parsedMs);
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/**
 * Formats a UTC Date as YYYY-MM-DD.
 *
 * @param {Date} date
 * @returns {string}
 */
export function formatISODate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysUTC(date, days) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

function addMonthsUTC(date, months) {
  const targetMonth = date.getUTCMonth() + months;
  const year = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDayOfMonth = new Date(Date.UTC(year, normalizedMonth + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDayOfMonth);
  return new Date(Date.UTC(year, normalizedMonth, day));
}

function parseQuantity(token) {
  const lower = token.toLowerCase();
  if (/^\d+$/.test(lower)) {
    return Number(lower);
  }
  return NUMBER_WORDS[lower] ?? null;
}

/**
 * Attempts to parse an explicit calendar date (e.g. "2026-12-15", "Dec 15", "December 15, 2026").
 *
 * @param {string} expr
 * @param {Date | null} refDate
 * @returns {Date | null}
 */
function tryParseExplicitDate(expr, refDate) {
  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(expr);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(Date.UTC(year, month, day));
    if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
      return d;
    }
    return null;
  }

  // Month Day(, Year) e.g. "Dec 15", "December 15, 2026", "15 Dec 2026"
  const monthFirstMatch = /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?$/i.exec(expr);
  if (monthFirstMatch) {
    const month = MONTHS[monthFirstMatch[1].toLowerCase()];
    const day = Number(monthFirstMatch[2]);
    const year = monthFirstMatch[3] ? Number(monthFirstMatch[3]) : refDate?.getUTCFullYear();
    if (month !== undefined && year !== undefined) {
      const d = new Date(Date.UTC(year, month, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
        return d;
      }
    }
    return null;
  }

  const dayFirstMatch = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)(?:,?\s*(\d{4}))?$/i.exec(expr);
  if (dayFirstMatch) {
    const day = Number(dayFirstMatch[1]);
    const month = MONTHS[dayFirstMatch[2].toLowerCase()];
    const year = dayFirstMatch[3] ? Number(dayFirstMatch[3]) : refDate?.getUTCFullYear();
    if (month !== undefined && year !== undefined) {
      const d = new Date(Date.UTC(year, month, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
        return d;
      }
    }
    return null;
  }

  // MM/DD/YYYY or MM/DD
  const slashMatch = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(expr);
  if (slashMatch) {
    const month = Number(slashMatch[1]) - 1;
    const day = Number(slashMatch[2]);
    const year = slashMatch[3] ? Number(slashMatch[3]) : refDate?.getUTCFullYear();
    if (year !== undefined) {
      const d = new Date(Date.UTC(year, month, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
        return d;
      }
    }
    return null;
  }

  return null;
}

/**
 * Deterministically resolves a natural-language deadline expression relative to meetingDate.
 *
 * @param {unknown} deadlineText
 * @param {string | null | undefined} meetingDate
 * @returns {{
 *   deadline_text: string,
 *   deadline: string | null,
 *   deadline_status: 'resolved' | 'not_specified' | 'ambiguous' | 'past',
 *   needs_review: boolean,
 *   review_reason: string | null
 * }}
 */
export function resolveDeadline(deadlineText, meetingDate) {
  const raw = typeof deadlineText === 'string' ? deadlineText.trim() : '';

  if (MISSING_DEADLINE_VALUES.has(raw.toLowerCase())) {
    return {
      deadline_text: 'Not specified',
      deadline: 'Not specified',
      deadline_status: 'not_specified',
      needs_review: false,
      review_reason: null,
    };
  }

  const refDate = parseReferenceDate(meetingDate);

  // Strip common leading prepositions like "by ", "on ", "before ", "due "
  const cleaned = raw
    .replace(/^(?:by|on|before|due(?:\s+by)?|until)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = cleaned.toLowerCase();

  // Check explicit calendar dates first (some work even without refDate if year is present)
  const explicitDate = tryParseExplicitDate(cleaned, refDate);
  if (explicitDate) {
    return buildResolvedResult(raw, explicitDate, refDate);
  }

  // Everything below requires a valid reference meetingDate
  if (!refDate) {
    return {
      deadline_text: raw,
      deadline: null,
      deadline_status: 'ambiguous',
      needs_review: true,
      review_reason: 'Missing or invalid meeting date for relative deadline resolution.',
    };
  }

  // Today / EOD / End of day
  if (/^(?:today|eod|end of (?:the )?day)$/i.test(lower)) {
    return buildResolvedResult(raw, refDate, refDate);
  }

  // Yesterday
  if (lower === 'yesterday') {
    return buildResolvedResult(raw, addDaysUTC(refDate, -1), refDate);
  }

  // Tomorrow
  if (lower === 'tomorrow') {
    return buildResolvedResult(raw, addDaysUTC(refDate, 1), refDate);
  }

  // Day after tomorrow
  if (lower === 'day after tomorrow') {
    return buildResolvedResult(raw, addDaysUTC(refDate, 2), refDate);
  }

  // Next week / End of week / EOW
  if (/^(?:next week|in a week)$/.test(lower)) {
    return buildResolvedResult(raw, addDaysUTC(refDate, 7), refDate);
  }
  if (/^(?:this week|eow|end of (?:the )?week)$/.test(lower)) {
    const currentDay = refDate.getUTCDay();
    const daysUntilFriday = (5 - currentDay + 7) % 7;
    return buildResolvedResult(raw, addDaysUTC(refDate, daysUntilFriday), refDate);
  }

  // Next month / End of month / EOM
  if (lower === 'next month') {
    return buildResolvedResult(raw, addMonthsUTC(refDate, 1), refDate);
  }
  if (/^(?:eom|end of (?:the )?month)$/.test(lower)) {
    const endOfMonth = new Date(
      Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth() + 1, 0),
    );
    return buildResolvedResult(raw, endOfMonth, refDate);
  }

  // "in N days/weeks/months" or "within N days/weeks/months" or "N days/weeks/months ago"
  const relativeOffsetMatch =
    /^(?:(?:in|within)\s+)?([a-z0-9]+)\s+(day|days|week|weeks|month|months)(?:\s+(ago))?$/i.exec(
      lower,
    );
  if (relativeOffsetMatch && (lower.startsWith('in ') || lower.startsWith('within ') || relativeOffsetMatch[3])) {
    const qty = parseQuantity(relativeOffsetMatch[1]);
    const unit = relativeOffsetMatch[2].toLowerCase();
    const sign = relativeOffsetMatch[3] ? -1 : 1;

    if (qty !== null) {
      if (unit.startsWith('day')) {
        return buildResolvedResult(raw, addDaysUTC(refDate, sign * qty), refDate);
      }
      if (unit.startsWith('week')) {
        return buildResolvedResult(raw, addDaysUTC(refDate, sign * qty * 7), refDate);
      }
      if (unit.startsWith('month')) {
        return buildResolvedResult(raw, addMonthsUTC(refDate, sign * qty), refDate);
      }
    }
  }

  // Weekday expressions: "Friday", "this Friday", "next Monday", "last Friday"
  const weekdayMatch = /^(?:(this|next|last)\s+)?([a-z]+)$/i.exec(lower);
  if (weekdayMatch) {
    const modifier = weekdayMatch[1]?.toLowerCase() ?? null;
    const targetDay = WEEKDAYS[weekdayMatch[2].toLowerCase()];

    if (targetDay !== undefined) {
      const currentDay = refDate.getUTCDay();
      let delta;

      if (modifier === 'last') {
        delta = -((currentDay - targetDay + 7) % 7 || 7);
      } else if (modifier === 'next') {
        delta = (targetDay - currentDay + 7) % 7 || 7;
      } else {
        // Bare weekday or "this <weekday>": upcoming occurrence (including today if same day for "this", or next week if bare?)
        delta = (targetDay - currentDay + 7) % 7;
        if (delta === 0 && modifier !== 'this') {
          delta = 0;
        }
      }

      return buildResolvedResult(raw, addDaysUTC(refDate, delta), refDate);
    }
  }

  // Anything unrecognized (e.g. "soon", "ASAP", "Q1", "sometime next quarter") is ambiguous
  return {
    deadline_text: raw,
    deadline: null,
    deadline_status: 'ambiguous',
    needs_review: true,
    review_reason: `Ambiguous deadline expression: "${raw}".`,
  };
}

function buildResolvedResult(raw, resolvedDate, refDate) {
  const iso = formatISODate(resolvedDate);

  if (refDate && resolvedDate.getTime() < refDate.getTime()) {
    return {
      deadline_text: raw,
      deadline: iso,
      deadline_status: 'past',
      needs_review: true,
      review_reason: `Resolved deadline (${iso}) is earlier than meeting date (${formatISODate(refDate)}).`,
    };
  }

  return {
    deadline_text: raw,
    deadline: iso,
    deadline_status: 'resolved',
    needs_review: false,
    review_reason: null,
  };
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats a YYYY-MM-DD date string into a readable label (e.g. "Dec 4, 2026")
 * without timezone drift.
 *
 * @param {string | null | undefined} isoDate
 * @returns {string}
 */
export function formatDisplayDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') {
    return '';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTH_NAMES[monthIndex];
  if (!monthName) {
    return isoDate;
  }
  return `${monthName} ${day}, ${year}`;
}

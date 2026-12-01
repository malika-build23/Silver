import { AppError } from '../utils/errors.js';
import { parseReferenceDate } from '../utils/dateResolver.js';

const MAX_NOTES_LENGTH = 20000;

/**
 * Validates the request body for POST /api/extract.
 * Expects `{ notes: string, meetingDate?: string | null }`.
 * If `meetingDate` is omitted or empty, it is normalized to `null` so relative
 * deadlines are flagged for review rather than invented from the system clock.
 */
export function validateExtractRequest(req, _res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(new AppError('Request body must be a JSON object.', 400));
  }

  const { notes, meetingDate } = req.body;

  if (typeof notes !== 'string' || notes.trim().length === 0) {
    return next(new AppError('Field "notes" is required and must be a non-empty string.', 400));
  }

  if (notes.length > MAX_NOTES_LENGTH) {
    return next(
      new AppError(`Field "notes" must not exceed ${MAX_NOTES_LENGTH} characters.`, 400),
    );
  }

  if (meetingDate === undefined || meetingDate === null) {
    req.body.notes = notes;
    req.body.meetingDate = null;
    return next();
  }

  if (typeof meetingDate !== 'string') {
    return next(
      new AppError(
        'Field "meetingDate" must be a valid calendar date string (e.g. YYYY-MM-DD).',
        400,
      ),
    );
  }

  const trimmedDate = meetingDate.trim();
  if (!trimmedDate) {
    req.body.notes = notes;
    req.body.meetingDate = null;
    return next();
  }

  const parsedDate = parseReferenceDate(trimmedDate);
  if (!parsedDate) {
    return next(
      new AppError(
        'Field "meetingDate" must be a valid calendar date (e.g. YYYY-MM-DD).',
        400,
      ),
    );
  }

  req.body.notes = notes;
  req.body.meetingDate = parsedDate.iso;
  return next();
}

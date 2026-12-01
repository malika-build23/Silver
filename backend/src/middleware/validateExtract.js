import { AppError } from '../utils/errors.js';
import { parseReferenceDate } from '../utils/dateResolver.js';

/**
 * Validates the request body for POST /api/extract.
 * Expects `{ notes: string, meetingDate?: string }`.
 * If `meetingDate` is omitted or empty, it is normalized to `null` so relative
 * deadlines are flagged for review rather than failing the request.
 */
export function validateExtractRequest(req, _res, next) {
  const { notes, meetingDate } = req.body ?? {};

  if (typeof notes !== 'string' || notes.trim().length === 0) {
    return next(new AppError('Field "notes" is required and must be a non-empty string.', 400));
  }

  if (meetingDate === undefined || meetingDate === null || meetingDate === '') {
    req.body.notes = notes;
    req.body.meetingDate = null;
    return next();
  }

  if (typeof meetingDate !== 'string') {
    return next(new AppError('Field "meetingDate" must be a valid date string.', 400));
  }

  const trimmedDate = meetingDate.trim();
  if (!trimmedDate) {
    req.body.notes = notes;
    req.body.meetingDate = null;
    return next();
  }

  if (!parseReferenceDate(trimmedDate)) {
    return next(new AppError('Field "meetingDate" must be a valid date string.', 400));
  }

  req.body.notes = notes;
  req.body.meetingDate = trimmedDate;
  return next();
}

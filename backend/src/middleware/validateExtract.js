import { AppError } from '../utils/errors.js';

/**
 * Validates the request body for POST /api/extract.
 * Expects `{ notes: string, meetingDate: string }`.
 */
export function validateExtractRequest(req, _res, next) {
  const { notes, meetingDate } = req.body ?? {};

  if (typeof notes !== 'string' || notes.trim().length === 0) {
    return next(new AppError('Field "notes" is required and must be a non-empty string.', 400));
  }

  if (typeof meetingDate !== 'string' || meetingDate.trim().length === 0) {
    return next(
      new AppError('Field "meetingDate" is required and must be a non-empty string.', 400),
    );
  }

  if (Number.isNaN(Date.parse(meetingDate.trim()))) {
    return next(new AppError('Field "meetingDate" must be a valid date string.', 400));
  }

  req.body.notes = notes;
  req.body.meetingDate = meetingDate.trim();
  return next();
}

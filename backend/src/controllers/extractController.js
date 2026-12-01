import { preprocessNotes } from '../utils/preprocess.js';
import { extractActionItems } from '../services/llmService.js';

/**
 * Factory for the extract controller to allow dependency injection in tests.
 *
 * @param {typeof extractActionItems} [extractor]
 */
export function createExtractController(extractor = extractActionItems) {
  return async function extractTasks(req, res, next) {
    try {
      const { notes, meetingDate } = req.body;
      const { sentences } = preprocessNotes(notes);
      const tasks = await extractor({ sentences, meetingDate });

      return res.status(200).json({ tasks });
    } catch (err) {
      return next(err);
    }
  };
}

export const extractTasks = createExtractController();

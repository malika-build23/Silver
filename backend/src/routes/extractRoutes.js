import { Router } from 'express';
import { createExtractController } from '../controllers/extractController.js';
import { validateExtractRequest } from '../middleware/validateExtract.js';

/**
 * Creates the /api router.
 *
 * @param {{ extractor?: Function }} [options]
 */
export function createExtractRouter(options = {}) {
  const router = Router();
  const extractTasks = createExtractController(options.extractor);

  router.post('/extract', validateExtractRequest, extractTasks);

  return router;
}

import express from 'express';
import cors from 'cors';
import { createExtractRouter } from './routes/extractRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Builds and configures the Express application.
 *
 * @param {{ extractor?: Function }} [options]
 */
export function createApp(options = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api', createExtractRouter(options));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

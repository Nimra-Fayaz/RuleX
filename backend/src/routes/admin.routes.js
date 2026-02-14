/**
 * Admin Routes
 * Bull Board dashboard, system status, and admin management endpoints
 */

const express = require('express');
const router = express.Router();
const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');
const { getQueue } = require('../queues/ruleQueue');
const { getWorkerStatus, resetMetrics } = require('../workers/ruleWorker');
const { healthCheck: redisHealthCheck, getConnectionState } = require('../queues/connection');
const logger = require('../utils/logger');

let serverAdapter = null;

/**
 * Initialize Bull Board dashboard
 * @returns {ExpressAdapter} Express adapter for Bull Board UI
 */
function initBullBoard() {
  if (serverAdapter) {
    return serverAdapter;
  }

  serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/admin/queues');

  const queue = getQueue();

  createBullBoard({
    queues: [new BullMQAdapter(queue)],
    serverAdapter,
  });

  logger.info('Bull Board initialized at /admin/queues');
  return serverAdapter;
}

/**
 * GET /admin/status
 * Get comprehensive system status (worker, queue, redis, engine)
 */
router.get('/status', async (req, res) => {
  try {
    const timeService = require('../services/time');
    const ruleEngine = require('../core/ruleEngine');

    const [workerStatus, queueStats, redisStatus, engineStatus] = await Promise.all([
      getWorkerStatus(),
      timeService.getStats(),
      redisHealthCheck(),
      ruleEngine.getStatus(),
    ]);

    res.json({
      status: redisStatus.healthy ? 'healthy' : 'degraded',
      redis: redisStatus,
      worker: workerStatus,
      queue: queueStats,
      ruleEngine: engineStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Admin status check failed');
    res.status(500).json({
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /admin/redis
 * Get Redis connection details and health
 */
router.get('/redis', async (req, res) => {
  try {
    const health = await redisHealthCheck();
    const state = getConnectionState();

    res.json({ ...health, ...state });
  } catch (error) {
    res.status(500).json({ healthy: false, error: error.message });
  }
});

/**
 * POST /admin/metrics/reset
 * Reset worker execution metrics
 */
router.post('/metrics/reset', (req, res) => {
  resetMetrics();
  res.json({ message: 'Worker metrics reset successfully' });
});

/**
 * Setup Bull Board routes on the Express app
 * @param {express.Application} app - Express app
 */
function setupBullBoard(app) {
  const adapter = initBullBoard();
  app.use('/admin/queues', adapter.getRouter());
  logger.info('Bull Board routes mounted at /admin/queues');
}

module.exports = {
  router,
  setupBullBoard,
};

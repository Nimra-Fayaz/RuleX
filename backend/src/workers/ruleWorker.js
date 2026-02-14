/**
 * Rule Execution Worker
 * Processes scheduled rule execution jobs from the BullMQ queue
 */

const { Worker } = require('bullmq');
const { getConnection } = require('../queues/connection');
const logger = require('../utils/logger');

const QUEUE_NAME = 'rule-execution';
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY, 10) || 5;

let worker = null;

/** Simple metrics counter */
const metrics = {
  processed: 0,
  succeeded: 0,
  failed: 0,
  lastProcessedAt: null,
  startedAt: null,
};

/**
 * Process a rule execution job
 * @param {Object} job - BullMQ Job
 * @returns {Promise<Object>} Execution result
 */
async function processJob(job) {
  const { ruleId, scheduleType } = job.data;
  const startTime = Date.now();

  logger.info(
    {
      jobId: job.id,
      ruleId,
      scheduleType,
      attempt: job.attemptsMade + 1,
    },
    'Processing scheduled rule'
  );

  try {
    // Lazy import to avoid circular dependencies
    const ruleExecutor = require('../core/ruleExecutor');
    const result = await ruleExecutor.executeRule(ruleId);
    const duration = Date.now() - startTime;

    metrics.processed++;
    metrics.succeeded++;
    metrics.lastProcessedAt = new Date().toISOString();

    logger.info(
      {
        jobId: job.id,
        ruleId,
        success: result.success,
        durationMs: duration,
      },
      'Rule execution completed'
    );

    return result;
  } catch (error) {
    metrics.processed++;
    metrics.failed++;
    metrics.lastProcessedAt = new Date().toISOString();

    logger.error(
      {
        jobId: job.id,
        ruleId,
        error: error.message,
        attempt: job.attemptsMade + 1,
        maxAttempts: job.opts?.attempts || 3,
      },
      'Rule execution failed'
    );

    throw error;
  }
}

/**
 * Start the worker process
 * @returns {Worker} BullMQ Worker instance
 */
function startWorker() {
  if (worker) {
    logger.warn('Worker already running');
    return worker;
  }

  worker = new Worker(QUEUE_NAME, processJob, {
    connection: getConnection(),
    concurrency: CONCURRENCY,
    stalledInterval: 30000, // Check for stalled jobs every 30s
    maxStalledCount: 2, // Allow 2 stalls before marking as failed
  });

  // Job lifecycle events
  worker.on('completed', (job, result) => {
    logger.debug(
      {
        jobId: job.id,
        ruleId: job.data.ruleId,
        success: result?.success,
      },
      'Job completed'
    );
  });

  worker.on('failed', (job, err) => {
    logger.error(
      {
        jobId: job?.id,
        ruleId: job?.data?.ruleId,
        error: err.message,
        attempts: job?.attemptsMade,
      },
      'Job failed'
    );
  });

  worker.on('stalled', (jobId) => {
    logger.warn({ jobId }, 'Job stalled - may be reprocessed');
  });

  worker.on('error', (err) => {
    logger.error({ error: err.message }, 'Worker error');
  });

  metrics.startedAt = new Date().toISOString();

  logger.info({ queueName: QUEUE_NAME, concurrency: CONCURRENCY }, 'Rule worker started');

  return worker;
}

/**
 * Stop the worker gracefully
 */
async function stopWorker() {
  if (worker) {
    await worker.close();
    worker = null;
    logger.info('Rule worker stopped');
  }
}

/**
 * Get worker status and metrics
 * @returns {Object} Worker status with metrics
 */
function getWorkerStatus() {
  return {
    running: !!worker,
    queueName: QUEUE_NAME,
    concurrency: CONCURRENCY,
    metrics: { ...metrics },
  };
}

/**
 * Reset worker metrics
 */
function resetMetrics() {
  metrics.processed = 0;
  metrics.succeeded = 0;
  metrics.failed = 0;
  metrics.lastProcessedAt = null;
}

module.exports = {
  startWorker,
  stopWorker,
  getWorkerStatus,
  resetMetrics,
};

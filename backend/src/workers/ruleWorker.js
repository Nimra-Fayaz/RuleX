const { Worker } = require('bullmq');
const { getConnection } = require('../queues/connection');
const { removeRuleSchedule } = require('../queues/ruleQueue');
const logger = require('../utils/logger');

const QUEUE_NAME = 'rule-execution';
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY, 10) || 5;

let worker = null;

const metrics = {
  processed: 0,
  succeeded: 0,
  failed: 0,
  lastProcessedAt: null,
  startedAt: null,
};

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
    const ruleExecutor = require('../core/ruleExecutor'); // lazy to avoid circular deps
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

    if (error.message && error.message.includes('not found')) {
      logger.warn(
        { ruleId },
        'Rule not found — removing orphaned schedule from queue'
      );
      try {
        await removeRuleSchedule(ruleId);
      } catch (cleanupErr) {
        logger.warn({ ruleId, error: cleanupErr.message }, 'Failed to cleanup orphaned schedule');
      }
      return { success: false, error: error.message, cleaned: true }; // don't rethrow = no retry
    }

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

function startWorker() {
  if (worker) {
    logger.warn('Worker already running');
    return worker;
  }

  worker = new Worker(QUEUE_NAME, processJob, {
    connection: getConnection(),
    concurrency: CONCURRENCY,
    stalledInterval: 30000,
    maxStalledCount: 2,
  });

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

async function stopWorker() {
  if (worker) {
    await worker.close();
    worker = null;
    logger.info('Rule worker stopped');
  }
}

function getWorkerStatus() {
  return {
    running: !!worker,
    queueName: QUEUE_NAME,
    concurrency: CONCURRENCY,
    metrics: { ...metrics },
  };
}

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

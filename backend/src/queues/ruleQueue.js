/**
 * Rule Execution Queue
 * Handles scheduled rule execution using BullMQ
 */

const { Queue } = require('bullmq');
const { getConnection } = require('./connection');
const logger = require('../utils/logger');

const QUEUE_NAME = 'rule-execution';
const JOB_PREFIX = 'rule';

/** Configurable job retention from env */
const COMPLETED_JOB_RETENTION = parseInt(process.env.QUEUE_COMPLETED_RETENTION, 10) || 100;
const FAILED_JOB_RETENTION = parseInt(process.env.QUEUE_FAILED_RETENTION, 10) || 50;
const MAX_ATTEMPTS = parseInt(process.env.QUEUE_MAX_ATTEMPTS, 10) || 3;

let queue = null;

/**
 * Build a consistent job ID for a rule
 * @param {string} ruleId - Rule UUID
 * @returns {string} Job ID
 */
function buildJobId(ruleId) {
  return `${JOB_PREFIX}-${ruleId}`;
}

/**
 * Get or create the rule execution queue (singleton)
 * @returns {Queue} BullMQ Queue instance
 */
function getQueue() {
  if (!queue) {
    queue = new Queue(QUEUE_NAME, {
      connection: getConnection(),
      defaultJobOptions: {
        removeOnComplete: { count: COMPLETED_JOB_RETENTION },
        removeOnFail: { count: FAILED_JOB_RETENTION },
        attempts: MAX_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    });

    logger.info(
      {
        queueName: QUEUE_NAME,
        completedRetention: COMPLETED_JOB_RETENTION,
        failedRetention: FAILED_JOB_RETENTION,
        maxAttempts: MAX_ATTEMPTS,
      },
      'Rule queue initialized'
    );
  }
  return queue;
}

/**
 * Schedule a rule for execution
 * @param {Object} params - Schedule parameters
 * @param {string} params.ruleId - Rule ID
 * @param {string} params.scheduleType - 'interval' | 'cron' | 'once'
 * @param {Object} params.scheduleConfig - Schedule configuration
 * @returns {Promise<string>} Job ID
 */
async function scheduleRule({ ruleId, scheduleType, scheduleConfig }) {
  const q = getQueue();
  const jobId = buildJobId(ruleId);

  // Remove any existing schedule for this rule first
  await removeRuleSchedule(ruleId);

  const jobData = {
    ruleId,
    scheduleType,
    scheduledAt: new Date().toISOString(),
  };

  let job;

  switch (scheduleType) {
    case 'interval':
      job = await q.add('execute', jobData, {
        repeat: { every: scheduleConfig.intervalMs },
        jobId,
      });
      break;

    case 'cron':
      job = await q.add('execute', jobData, {
        repeat: {
          pattern: scheduleConfig.cron,
          tz: scheduleConfig.timezone || 'Europe/Paris',
        },
        jobId,
      });
      break;

    case 'once':
      job = await q.add('execute', jobData, {
        delay: scheduleConfig.delayMs,
        jobId: `${jobId}-once-${Date.now()}`,
      });
      break;

    default:
      throw new Error(`Unknown schedule type: ${scheduleType}`);
  }

  logger.info({ ruleId, scheduleType, jobId: job.id }, 'Rule scheduled successfully');

  return job.id;
}

/**
 * Remove all scheduled jobs for a rule
 * @param {string} ruleId - Rule ID
 */
async function removeRuleSchedule(ruleId) {
  const q = getQueue();
  const jobId = buildJobId(ruleId);

  try {
    const repeatableJobs = await q.getRepeatableJobs();
    let removedCount = 0;

    for (const job of repeatableJobs) {
      if (job.id === jobId || job.key.includes(jobId)) {
        await q.removeRepeatableByKey(job.key);
        removedCount++;
        logger.debug({ ruleId, jobKey: job.key }, 'Removed repeatable job');
      }
    }

    if (removedCount > 0) {
      logger.info({ ruleId, removedCount }, 'Rule schedule(s) removed');
    }
  } catch (error) {
    logger.warn({ ruleId, error: error.message }, 'Error removing rule schedule');
  }
}

/**
 * Get all scheduled (repeatable) rules
 * @returns {Promise<Array>} List of scheduled jobs with metadata
 */
async function getScheduledRules() {
  const q = getQueue();
  const repeatableJobs = await q.getRepeatableJobs();

  return repeatableJobs.map((job) => ({
    id: job.id,
    key: job.key,
    pattern: job.pattern || null,
    every: job.every || null,
    next: job.next ? new Date(job.next).toISOString() : null,
  }));
}

/**
 * Get comprehensive queue statistics
 * @returns {Promise<Object>} Queue statistics
 */
async function getQueueStats() {
  const q = getQueue();

  const [waiting, active, completed, failed, delayed, repeatableJobs] = await Promise.all([
    q.getWaitingCount(),
    q.getActiveCount(),
    q.getCompletedCount(),
    q.getFailedCount(),
    q.getDelayedCount(),
    q.getRepeatableJobs(),
  ]);

  return {
    waiting,
    active,
    completed,
    failed,
    delayed,
    scheduledRules: repeatableJobs.length,
    isPaused: await q.isPaused(),
  };
}

/**
 * Pause the queue (no new jobs will be processed)
 */
async function pauseQueue() {
  const q = getQueue();
  await q.pause();
  logger.info('Rule queue paused');
}

/**
 * Resume the queue
 */
async function resumeQueue() {
  const q = getQueue();
  await q.resume();
  logger.info('Rule queue resumed');
}

/**
 * Drain the queue (remove all waiting and delayed jobs)
 */
async function drainQueue() {
  const q = getQueue();
  await q.drain();
  logger.info('Rule queue drained');
}

/**
 * Close the queue gracefully
 */
async function closeQueue() {
  if (queue) {
    await queue.close();
    queue = null;
    logger.info('Rule queue closed');
  }
}

module.exports = {
  getQueue,
  scheduleRule,
  removeRuleSchedule,
  getScheduledRules,
  getQueueStats,
  pauseQueue,
  resumeQueue,
  drainQueue,
  closeQueue,
  buildJobId,
};

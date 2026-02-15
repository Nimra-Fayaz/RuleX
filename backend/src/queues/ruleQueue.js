// BullMQ queue for scheduled rule execution

const { Queue } = require('bullmq');
const { getConnection } = require('./connection');
const logger = require('../utils/logger');

const QUEUE_NAME = 'rule-execution';
const JOB_PREFIX = 'rule';

const COMPLETED_JOB_RETENTION = parseInt(process.env.QUEUE_COMPLETED_RETENTION, 10) || 100;
const FAILED_JOB_RETENTION = parseInt(process.env.QUEUE_FAILED_RETENTION, 10) || 50;
const MAX_ATTEMPTS = parseInt(process.env.QUEUE_MAX_ATTEMPTS, 10) || 3;

let queue = null;

function buildJobId(ruleId) {
  return `${JOB_PREFIX}-${ruleId}`;
}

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

async function scheduleRule({ ruleId, scheduleType, scheduleConfig }) {
  const q = getQueue();
  const jobId = buildJobId(ruleId);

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

// BullMQ hashes repeat keys internally; we must inspect job data to map repeatJobKey → ruleId
async function removeRuleSchedule(ruleId) {
  const q = getQueue();

  try {
    const repeatKeysToRemove = new Set();
    const delayed = await q.getJobs(['delayed', 'waiting']);
    for (const job of delayed) {
      if (job.data?.ruleId === ruleId && job.repeatJobKey) {
        repeatKeysToRemove.add(job.repeatJobKey);
      }
    }

    if (repeatKeysToRemove.size === 0) {
      const recent = await q.getJobs(['completed', 'failed'], 0, 50);
      for (const job of recent) {
        if (job.data?.ruleId === ruleId && job.repeatJobKey) {
          repeatKeysToRemove.add(job.repeatJobKey);
        }
      }
    }

    let removedCount = 0;
    for (const key of repeatKeysToRemove) {
      await q.removeRepeatableByKey(key);
      removedCount++;
      logger.debug({ ruleId, jobKey: key }, 'Removed repeatable job');
    }

    if (removedCount > 0) {
      logger.info({ ruleId, removedCount }, 'Rule schedule(s) removed');
    }
  } catch (error) {
    logger.warn({ ruleId, error: error.message }, 'Error removing rule schedule');
  }
}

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

async function pauseQueue() {
  const q = getQueue();
  await q.pause();
  logger.info('Rule queue paused');
}

async function resumeQueue() {
  const q = getQueue();
  await q.resume();
  logger.info('Rule queue resumed');
}

async function drainQueue() {
  const q = getQueue();
  await q.drain();
  logger.info('Rule queue drained');
}

// Startup cleanup: remove repeatable jobs for rules that no longer exist in DB
async function cleanOrphanedJobs() {
  const { getPrismaClient } = require('../utils/db');
  const prisma = getPrismaClient();
  const q = getQueue();

  try {
    const keyToRuleId = {};
    const allJobs = await q.getJobs(['delayed', 'waiting', 'completed', 'failed'], 0, 200);
    for (const job of allJobs) {
      if (job.data?.ruleId && job.repeatJobKey) {
        keyToRuleId[job.repeatJobKey] = job.data.ruleId;
      }
    }

    const uniqueRuleIds = [...new Set(Object.values(keyToRuleId))];
    if (uniqueRuleIds.length === 0) return 0;

    const existingRules = await prisma.rule.findMany({
      where: { id: { in: uniqueRuleIds } },
      select: { id: true },
    });
    const existingIds = new Set(existingRules.map((r) => r.id));

    let removedCount = 0;
    for (const [key, ruleId] of Object.entries(keyToRuleId)) {
      if (!existingIds.has(ruleId)) {
        try {
          await q.removeRepeatableByKey(key);
          removedCount++;
          logger.info({ ruleId, jobKey: key }, 'Removed orphaned repeatable job');
        } catch (err) {
          logger.warn({ ruleId, error: err.message }, 'Failed to remove orphaned job');
        }
      }
    }

    if (removedCount > 0) {
      logger.info({ removedCount }, 'Orphaned scheduled jobs cleaned up');
    }

    return removedCount;
  } catch (error) {
    logger.warn({ error: error.message }, 'Failed to clean orphaned jobs');
    return 0;
  }
}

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
  cleanOrphanedJobs,
};

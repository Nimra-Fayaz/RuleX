/**
 * Scheduler API Routes
 * Endpoints for managing and monitoring the rule scheduler
 */

const express = require('express');
const router = express.Router();
const timeService = require('../services/time');
const { pauseQueue, resumeQueue } = require('../queues/ruleQueue');
const logger = require('../utils/logger');

/**
 * GET /api/scheduler/status
 * Get scheduler status, queue stats, and scheduled rules
 */
router.get('/status', async (req, res) => {
  try {
    const [stats, scheduledRules] = await Promise.all([
      timeService.getStats(),
      timeService.getScheduledRules(),
    ]);

    res.json({
      status: 'running',
      queue: stats,
      scheduledRules: scheduledRules.length,
      rules: scheduledRules,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to get scheduler status');
    res.status(500).json({
      error: 'Failed to get scheduler status',
      message: error.message,
    });
  }
});

/**
 * GET /api/scheduler/sun-times
 * Get sun times for a location
 * Query params: ?location=Saint-Etienne or ?location=45.44,4.39
 */
router.get('/sun-times', (req, res) => {
  try {
    const { location } = req.query;
    if (!location) {
      return res.status(400).json({
        error: 'Location is required',
        example: '/api/scheduler/sun-times?location=Saint-Etienne',
      });
    }

    const times = timeService.getSunTimes(location);
    res.json(times);
  } catch (error) {
    logger.error({ error: error.message, location: req.query.location }, 'Failed to get sun times');
    res.status(500).json({
      error: 'Failed to get sun times',
      message: error.message,
    });
  }
});

/**
 * POST /api/scheduler/test-schedule
 * Test a schedule configuration without actually scheduling it
 * Body: { triggerId: "interval", config: { minutes: 10 } }
 */
router.post('/test-schedule', (req, res) => {
  try {
    const { triggerId, config } = req.body;

    if (!triggerId || !config) {
      return res.status(400).json({
        error: 'triggerId and config are required',
        example: { triggerId: 'interval', config: { minutes: 10 } },
      });
    }

    const trigger = timeService.triggers.find((t) => t.id === triggerId);
    if (!trigger) {
      return res.status(400).json({
        error: `Unknown trigger: ${triggerId}`,
        availableTriggers: timeService.triggers.map((t) => t.id),
      });
    }

    const scheduleInfo = timeService.getScheduleConfig(trigger, config);

    res.json({
      trigger: triggerId,
      config,
      schedule: scheduleInfo,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to test schedule');
    res.status(400).json({
      error: 'Invalid schedule configuration',
      message: error.message,
    });
  }
});

/**
 * POST /api/scheduler/pause
 * Pause the scheduler queue (no new jobs will be processed)
 */
router.post('/pause', async (req, res) => {
  try {
    await pauseQueue();
    res.json({ status: 'paused', message: 'Scheduler paused. No new jobs will be processed.' });
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to pause scheduler');
    res.status(500).json({ error: 'Failed to pause scheduler', message: error.message });
  }
});

/**
 * POST /api/scheduler/resume
 * Resume the scheduler queue
 */
router.post('/resume', async (req, res) => {
  try {
    await resumeQueue();
    res.json({ status: 'resumed', message: 'Scheduler resumed. Jobs will be processed again.' });
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to resume scheduler');
    res.status(500).json({ error: 'Failed to resume scheduler', message: error.message });
  }
});

module.exports = router;

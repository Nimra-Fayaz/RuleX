/**
 * Time Service
 * Provides time-based triggers for rule automation using BullMQ scheduling
 */

const {
  scheduleRule,
  removeRuleSchedule,
  getScheduledRules,
  getQueueStats,
} = require('../../queues/ruleQueue');
const {
  getDelayUntilSunEvent,
  getLocationCoords,
  getSunTimes,
  getAvailableLocations,
} = require('./sunCalculator');
const logger = require('../../utils/logger');

/** Constants */
const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || 'Europe/Paris';
const MIN_INTERVAL_MINUTES = 1;
const MAX_INTERVAL_MINUTES = 1440; // 24 hours
const MAX_OFFSET_MINUTES = 120;

/**
 * Day-of-week mapping to cron format (0 = Sunday)
 */
const DAY_MAP = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

/**
 * Validate trigger configuration before scheduling
 * @param {string} triggerId - Trigger type ID
 * @param {Object} config - User config
 * @throws {Error} If config is invalid
 */
function validateTriggerConfig(triggerId, config) {
  switch (triggerId) {
    case 'interval':
      if (
        !config.minutes ||
        config.minutes < MIN_INTERVAL_MINUTES ||
        config.minutes > MAX_INTERVAL_MINUTES
      ) {
        throw new Error(
          `Interval must be between ${MIN_INTERVAL_MINUTES} and ${MAX_INTERVAL_MINUTES} minutes`
        );
      }
      break;

    case 'daily':
      if (!config.time || !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(config.time)) {
        throw new Error('Daily trigger requires a valid time in HH:MM format (24-hour)');
      }
      break;

    case 'weekly':
      if (!config.days || !Array.isArray(config.days) || config.days.length === 0) {
        throw new Error('Weekly trigger requires at least one day');
      }
      for (const day of config.days) {
        if (!Object.prototype.hasOwnProperty.call(DAY_MAP, day)) {
          throw new Error(`Invalid day: ${day}. Use: ${Object.keys(DAY_MAP).join(', ')}`);
        }
      }
      if (!config.time || !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(config.time)) {
        throw new Error('Weekly trigger requires a valid time in HH:MM format (24-hour)');
      }
      break;

    case 'sunrise':
    case 'sunset':
      if (!config.location) {
        throw new Error(`${triggerId} trigger requires a location`);
      }
      if (config.offsetMinutes && Math.abs(config.offsetMinutes) > MAX_OFFSET_MINUTES) {
        throw new Error(
          `Offset must be between -${MAX_OFFSET_MINUTES} and +${MAX_OFFSET_MINUTES} minutes`
        );
      }
      break;

    case 'cron':
      if (!config.cron || typeof config.cron !== 'string') {
        throw new Error('Cron trigger requires a valid cron expression');
      }
      break;

    default:
      throw new Error(`Unknown time trigger: ${triggerId}`);
  }
}

/**
 * Time Service Definition
 */
const timeService = {
  id: 'time',
  name: 'Time Service',
  description: 'Schedule rules to run at specific times, intervals, or sun events',
  version: '1.0.0',
  serviceType: 'TIME',
  protocol: 'INTERNAL',

  /**
   * Triggers provided by this service
   */
  triggers: [
    {
      id: 'interval',
      name: 'Every X Minutes',
      description: `Trigger at regular intervals (${MIN_INTERVAL_MINUTES}-${MAX_INTERVAL_MINUTES} minutes)`,
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          minutes: {
            type: 'integer',
            minimum: MIN_INTERVAL_MINUTES,
            maximum: MAX_INTERVAL_MINUTES,
            description: 'Interval in minutes',
            placeholder: 10,
          },
        },
        required: ['minutes'],
      },
      provides: ['timestamp', 'interval'],
    },
    {
      id: 'daily',
      name: 'Daily at Time',
      description: 'Trigger once per day at a specific time',
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          time: {
            type: 'string',
            pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$',
            description: 'Time in HH:MM format (24-hour)',
            placeholder: '09:00',
          },
          timezone: {
            type: 'string',
            description: `Timezone (default: ${DEFAULT_TIMEZONE})`,
            default: DEFAULT_TIMEZONE,
          },
        },
        required: ['time'],
      },
      provides: ['timestamp', 'scheduledTime'],
    },
    {
      id: 'weekly',
      name: 'Weekly Schedule',
      description: 'Trigger on specific days of the week',
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          days: {
            type: 'array',
            items: {
              type: 'string',
              enum: Object.keys(DAY_MAP),
            },
            description: 'Days to trigger',
            placeholder: ['MON', 'WED', 'FRI'],
          },
          time: {
            type: 'string',
            pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$',
            description: 'Time in HH:MM format (24-hour)',
            placeholder: '09:00',
          },
          timezone: {
            type: 'string',
            description: `Timezone (default: ${DEFAULT_TIMEZONE})`,
            default: DEFAULT_TIMEZONE,
          },
        },
        required: ['days', 'time'],
      },
      provides: ['timestamp', 'scheduledTime', 'dayOfWeek'],
    },
    {
      id: 'sunrise',
      name: 'At Sunrise',
      description: 'Trigger at sunrise for a location',
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'Location name or "lat,lng" coordinates',
            placeholder: 'Saint-Etienne',
          },
          offsetMinutes: {
            type: 'integer',
            minimum: -MAX_OFFSET_MINUTES,
            maximum: MAX_OFFSET_MINUTES,
            description: 'Minutes before (-) or after (+) sunrise',
            default: 0,
          },
        },
        required: ['location'],
      },
      provides: ['timestamp', 'sunriseTime', 'location'],
    },
    {
      id: 'sunset',
      name: 'At Sunset',
      description: 'Trigger at sunset for a location',
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'Location name or "lat,lng" coordinates',
            placeholder: 'Saint-Etienne',
          },
          offsetMinutes: {
            type: 'integer',
            minimum: -MAX_OFFSET_MINUTES,
            maximum: MAX_OFFSET_MINUTES,
            description: 'Minutes before (-) or after (+) sunset',
            default: 0,
          },
        },
        required: ['location'],
      },
      provides: ['timestamp', 'sunsetTime', 'location'],
    },
    {
      id: 'cron',
      name: 'Cron Expression',
      description: 'Advanced scheduling using cron syntax',
      triggerType: 'SCHEDULED',
      configSchema: {
        type: 'object',
        properties: {
          cron: {
            type: 'string',
            description: 'Cron expression (e.g., "0 */10 * * * *" for every 10 min)',
            placeholder: '0 0 * * *',
          },
          timezone: {
            type: 'string',
            description: `Timezone (default: ${DEFAULT_TIMEZONE})`,
            default: DEFAULT_TIMEZONE,
          },
        },
        required: ['cron'],
      },
      provides: ['timestamp'],
    },
  ],

  actions: [],

  /**
   * Convert trigger config to BullMQ schedule parameters
   * @param {Object} trigger - Trigger definition
   * @param {Object} config - User's trigger config
   * @returns {{ scheduleType: string, scheduleConfig: Object }}
   */
  getScheduleConfig(trigger, config) {
    const triggerId = trigger.id;

    // Validate before converting
    validateTriggerConfig(triggerId, config);

    switch (triggerId) {
      case 'interval': {
        const intervalMs = config.minutes * 60 * 1000;
        return {
          scheduleType: 'interval',
          scheduleConfig: { intervalMs },
        };
      }

      case 'daily': {
        const [hours, minutes] = config.time.split(':').map(Number);
        const cron = `0 ${minutes} ${hours} * * *`;
        return {
          scheduleType: 'cron',
          scheduleConfig: {
            cron,
            timezone: config.timezone || DEFAULT_TIMEZONE,
          },
        };
      }

      case 'weekly': {
        const days = config.days.map((d) => DAY_MAP[d]).join(',');
        const [hours, minutes] = config.time.split(':').map(Number);
        const cron = `0 ${minutes} ${hours} * * ${days}`;
        return {
          scheduleType: 'cron',
          scheduleConfig: {
            cron,
            timezone: config.timezone || DEFAULT_TIMEZONE,
          },
        };
      }

      case 'sunrise':
      case 'sunset': {
        const coords = getLocationCoords(config.location);
        const { delayMs, eventTime } = getDelayUntilSunEvent(
          triggerId,
          coords.lat,
          coords.lng,
          config.offsetMinutes || 0
        );

        return {
          scheduleType: 'once',
          scheduleConfig: {
            delayMs,
            eventTime: eventTime.toISOString(),
            event: triggerId,
            location: config.location,
            offsetMinutes: config.offsetMinutes || 0,
          },
        };
      }

      case 'cron': {
        return {
          scheduleType: 'cron',
          scheduleConfig: {
            cron: config.cron,
            timezone: config.timezone || DEFAULT_TIMEZONE,
          },
        };
      }

      default:
        throw new Error(`Unknown time trigger: ${triggerId}`);
    }
  },

  /**
   * Schedule a rule with the BullMQ queue
   * @param {string} ruleId - Rule ID
   * @param {Object} trigger - Trigger definition
   * @param {Object} config - Trigger config
   * @returns {Promise<Object>} Schedule result
   */
  async scheduleRule(ruleId, trigger, config) {
    const { scheduleType, scheduleConfig } = this.getScheduleConfig(trigger, config);

    logger.info({ ruleId, triggerId: trigger.id, scheduleType, scheduleConfig }, 'Scheduling rule');

    const jobId = await scheduleRule({
      ruleId,
      scheduleType,
      scheduleConfig,
    });

    return { jobId, scheduleType, scheduleConfig };
  },

  /**
   * Remove a rule's schedule from the queue
   * @param {string} ruleId - Rule ID
   */
  async unscheduleRule(ruleId) {
    logger.info({ ruleId }, 'Removing rule schedule');
    await removeRuleSchedule(ruleId);
  },

  /**
   * Get trigger data (ingredients) when a trigger fires
   * @param {Object} trigger - Trigger definition
   * @param {Object} config - Trigger config
   * @returns {Object} Data available to actions
   */
  getTriggerData(trigger, config) {
    const now = new Date();
    const data = {
      timestamp: now.toISOString(),
      triggerType: trigger.id,
    };

    switch (trigger.id) {
      case 'interval':
        data.interval = config.minutes;
        data.intervalMs = config.minutes * 60 * 1000;
        break;

      case 'daily':
      case 'weekly':
        data.scheduledTime = config.time;
        data.timezone = config.timezone || DEFAULT_TIMEZONE;
        if (trigger.id === 'weekly') {
          data.dayOfWeek = now.toLocaleString('en-US', { weekday: 'short' }).toUpperCase();
        }
        break;

      case 'sunrise':
      case 'sunset': {
        const coords = getLocationCoords(config.location);
        const times = getSunTimes(coords.lat, coords.lng, now);
        data.location = config.location;
        data.coordinates = coords;
        data[`${trigger.id}Time`] = times[trigger.id].toISOString();
        break;
      }

      case 'cron':
        data.cronExpression = config.cron;
        break;
    }

    return data;
  },

  /**
   * Get all scheduled rules from the queue
   * @returns {Promise<Array>} Scheduled rule list
   */
  async getScheduledRules() {
    return getScheduledRules();
  },

  /**
   * Get queue statistics
   * @returns {Promise<Object>} Queue stats
   */
  async getStats() {
    return getQueueStats();
  },

  /**
   * Get sun times for a location
   * @param {string} location - Location name or coords
   * @returns {Object} Sun times for the location
   */
  getSunTimes(location) {
    const coords = getLocationCoords(location);
    const times = getSunTimes(coords.lat, coords.lng);

    return {
      location,
      coords,
      availableLocations: getAvailableLocations(),
      times: {
        sunrise: times.sunrise.toISOString(),
        sunset: times.sunset.toISOString(),
        solarNoon: times.solarNoon.toISOString(),
        dawn: times.dawn.toISOString(),
        dusk: times.dusk.toISOString(),
      },
    };
  },

  /**
   * Initialize the service
   */
  async initialize() {
    logger.info(
      { defaultTimezone: DEFAULT_TIMEZONE, availableLocations: getAvailableLocations() },
      'Time Service initialized'
    );
    return true;
  },

  /**
   * Health check
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const stats = await this.getStats();
      return {
        healthy: true,
        stats,
        defaultTimezone: DEFAULT_TIMEZONE,
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
      };
    }
  },
};

module.exports = timeService;

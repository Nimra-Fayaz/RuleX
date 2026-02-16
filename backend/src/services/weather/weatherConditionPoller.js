/**
 * Weather Condition Poller
 * 
 * Polls weather data at configurable intervals and evaluates condition-based
 * weather rules. Only runs when there are active condition-based weather rules.
 * 
 * IMPORTANT: Condition-based rules are "fire once" - after a rule's condition
 * is met and the rule executes successfully, it is automatically DISABLED.
 * The user must manually re-enable the rule if they want it to fire again.
 * 
 * Configuration (via environment variables):
 * - WEATHER_POLLING_ENABLED: Enable/disable polling (default: true)
 * - WEATHER_POLLING_INTERVAL_MINUTES: Polling interval (default: 15)
 * - WEATHER_POLLING_MIN_INTERVAL: Minimum interval (default: 5)
 * - WEATHER_POLLING_MAX_INTERVAL: Maximum interval (default: 60)
 */

const { prisma } = require('../../utils/db');
const logger = require('../../utils/logger');
const serviceRegistry = require('../../core/serviceRegistry');
const ruleExecutor = require('../../core/ruleExecutor');
const { servicesConfig } = require('../../config/services.config');
const { triggers: weatherTriggers, evaluateTrigger } = require('./triggers');

// Condition-based trigger IDs (not scheduled)
const CONDITION_TRIGGER_IDS = weatherTriggers
  .filter((t) => !t.triggerType || t.triggerType === 'CONDITION')
  .map((t) => t.id);

class WeatherConditionPoller {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
    this.lastPollTime = null;
    this.lastRuleCount = 0;
    this.pollCount = 0;
    this.successCount = 0;
    this.errorCount = 0;
  }

  /**
   * Get polling configuration
   */
  getConfig() {
    const config = servicesConfig.weather?.polling || {};
    let intervalMinutes = config.intervalMinutes || 15;

    // Enforce min/max bounds
    const minInterval = config.minIntervalMinutes || 5;
    const maxInterval = config.maxIntervalMinutes || 60;
    intervalMinutes = Math.max(minInterval, Math.min(maxInterval, intervalMinutes));

    return {
      enabled: config.enabled !== false,
      intervalMinutes,
      intervalMs: intervalMinutes * 60 * 1000,
    };
  }

  /**
   * Start the polling service
   */
  async start() {
    const config = this.getConfig();

    if (!config.enabled) {
      logger.info('Weather condition polling is disabled');
      return false;
    }

    if (this.isRunning) {
      logger.warn('Weather condition poller is already running');
      return false;
    }

    // Check if weather service is available
    const weatherService = serviceRegistry.getService('weather');
    if (!weatherService) {
      logger.warn('Weather service not available, polling disabled');
      return false;
    }

    this.isRunning = true;

    logger.info(
      { intervalMinutes: config.intervalMinutes },
      'Starting weather condition poller'
    );

    // Schedule recurring polls (no immediate poll to prevent rapid executions on server restart)
    // First poll will happen after the configured interval
    this.intervalId = setInterval(() => this.poll(), config.intervalMs);

    logger.info(
      { nextPollIn: `${config.intervalMinutes} minutes` },
      'Weather condition poller scheduled (first poll in configured interval)'
    );

    return true;
  }

  /**
   * Stop the polling service
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    logger.info('Weather condition poller stopped');
  }

  /**
   * Get active condition-based weather rules from database
   */
  async getActiveConditionRules() {
    try {
      // Find all active rules that have condition-based weather triggers
      const rules = await prisma.rule.findMany({
        where: {
          isActive: true,
          triggers: {
            some: {
              trigger: {
                triggerName: { in: CONDITION_TRIGGER_IDS },
                service: {
                  serviceName: { contains: 'Weather', mode: 'insensitive' },
                },
              },
            },
          },
        },
        include: {
          triggers: {
            include: {
              trigger: { include: { service: true } },
            },
          },
          actions: {
            include: {
              action: { include: { service: true } },
            },
          },
        },
      });

      return rules;
    } catch (error) {
      logger.error({ error: error.message }, 'Failed to fetch condition-based rules');
      return [];
    }
  }

  /**
   * Main polling function
   */
  async poll() {
    this.pollCount++;
    const pollStartTime = Date.now();

    try {
      // Get active condition-based rules
      const rules = await this.getActiveConditionRules();
      this.lastRuleCount = rules.length;

      if (rules.length === 0) {
        logger.debug('No active condition-based weather rules, skipping poll');
        this.lastPollTime = new Date().toISOString();
        return;
      }

      logger.info(
        { ruleCount: rules.length, pollNumber: this.pollCount },
        'Polling weather for condition-based rules'
      );

      const weatherService = serviceRegistry.getService('weather');
      if (!weatherService) {
        logger.warn('Weather service not available');
        this.errorCount++;
        return;
      }

      // Group rules by location to minimize API calls
      const rulesByLocation = this.groupRulesByLocation(rules);

      // Process each location
      for (const [locationKey, locationRules] of Object.entries(rulesByLocation)) {
        await this.processLocationRules(weatherService, locationKey, locationRules);
      }

      this.successCount++;
      this.lastPollTime = new Date().toISOString();

      const pollDuration = Date.now() - pollStartTime;
      logger.info(
        { 
          ruleCount: rules.length, 
          locationCount: Object.keys(rulesByLocation).length,
          durationMs: pollDuration 
        },
        'Weather poll completed'
      );
    } catch (error) {
      this.errorCount++;
      logger.error({ error: error.message }, 'Weather polling failed');
    }
  }

  /**
   * Group rules by their location configuration
   */
  groupRulesByLocation(rules) {
    const grouped = {};

    for (const rule of rules) {
      for (const ruleTrigger of rule.triggers) {
        const trigger = ruleTrigger.trigger;
        if (!CONDITION_TRIGGER_IDS.includes(trigger.triggerName)) continue;

        const config = ruleTrigger.triggerConfig || {};
        const location = config.location;
        const locationKey = this.getLocationKey(location);

        if (!grouped[locationKey]) {
          grouped[locationKey] = {
            location,
            rules: [],
          };
        }

        grouped[locationKey].rules.push({
          rule,
          ruleTrigger,
          triggerDef: weatherTriggers.find((t) => t.id === trigger.triggerName),
          config,
        });
      }
    }

    return grouped;
  }

  /**
   * Get a unique key for a location
   */
  getLocationKey(location) {
    if (!location) return 'default';
    if (typeof location === 'string') return location;
    if (location.lat && (location.lng || location.lon)) {
      const lng = location.lng || location.lon;
      return `${location.lat},${lng}`;
    }
    if (location.name) return location.name;
    return 'default';
  }

  /**
   * Process all rules for a specific location
   */
  async processLocationRules(weatherService, locationKey, locationData) {
    try {
      // Fetch weather data for this location
      const weatherData = await weatherService.fetchData(locationData.location);

      logger.debug(
        { 
          location: locationKey, 
          temperature: weatherData.temperature,
          condition: weatherData.condition,
          ruleCount: locationData.rules.length 
        },
        'Fetched weather data for location'
      );

      // Evaluate each rule's trigger
      for (const { rule, ruleTrigger, triggerDef, config } of locationData.rules) {
        try {
          const conditionMet = this.evaluateCondition(triggerDef, config, weatherData);

          logger.debug(
            {
              ruleId: rule.id,
              ruleName: rule.ruleName,
              triggerId: triggerDef.id,
              conditionMet,
              config: { operator: config.operator, value: config.value },
              currentValue: weatherData.raw?.[triggerDef.field],
            },
            'Evaluated weather condition'
          );

          if (conditionMet) {
            await this.executeRule(rule, weatherData);
          }
        } catch (error) {
          logger.error(
            { ruleId: rule.id, error: error.message },
            'Failed to evaluate rule condition'
          );
        }
      }
    } catch (error) {
      logger.error(
        { location: locationKey, error: error.message },
        'Failed to fetch weather for location'
      );
    }
  }

  /**
   * Evaluate a weather condition
   */
  evaluateCondition(triggerDef, config, weatherData) {
    if (!triggerDef || !weatherData.raw) return false;

    return evaluateTrigger(triggerDef, config, weatherData.raw);
  }

  /**
   * Execute a rule that has met its condition
   * After successful execution, the rule is automatically DISABLED (fire-once behavior)
   */
  async executeRule(rule, weatherData) {
    logger.info(
      { ruleId: rule.id, ruleName: rule.ruleName },
      'Weather condition met, executing rule'
    );

    try {
      const result = await ruleExecutor.executeRule(rule.id);

      if (result.success) {
        logger.info(
          { ruleId: rule.id, ruleName: rule.ruleName },
          'Rule executed successfully via weather polling'
        );

        // Auto-disable the rule after successful execution (fire-once behavior)
        await this.disableRule(rule.id, rule.ruleName);
      } else {
        logger.warn(
          { ruleId: rule.id, ruleName: rule.ruleName, error: result.error },
          'Rule execution failed (rule remains active for retry on next poll)'
        );
      }

      return result;
    } catch (error) {
      logger.error(
        { ruleId: rule.id, error: error.message },
        'Failed to execute rule'
      );
      throw error;
    }
  }

  /**
   * Disable a rule after successful execution
   * This implements "fire once" behavior for condition-based rules
   */
  async disableRule(ruleId, ruleName) {
    try {
      await prisma.rule.update({
        where: { id: ruleId },
        data: { isActive: false },
      });

      logger.info(
        { ruleId, ruleName },
        'Rule automatically disabled after successful execution (fire-once behavior). User must re-enable manually.'
      );
    } catch (error) {
      logger.error(
        { ruleId, error: error.message },
        'Failed to disable rule after execution'
      );
    }
  }

  /**
   * Get poller status
   */
  getStatus() {
    const config = this.getConfig();
    return {
      enabled: config.enabled,
      running: this.isRunning,
      intervalMinutes: config.intervalMinutes,
      lastPollTime: this.lastPollTime,
      lastRuleCount: this.lastRuleCount,
      stats: {
        totalPolls: this.pollCount,
        successfulPolls: this.successCount,
        failedPolls: this.errorCount,
      },
    };
  }

  /**
   * Manually trigger a poll (useful for testing)
   */
  async triggerPoll() {
    if (!this.isRunning) {
      logger.warn('Poller is not running, starting temporary poll');
    }
    await this.poll();
    return this.getStatus();
  }
}

// Export singleton instance
const weatherConditionPoller = new WeatherConditionPoller();

module.exports = {
  weatherConditionPoller,
  WeatherConditionPoller,
};



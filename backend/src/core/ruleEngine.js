/**
 * Rule Engine
 * Manages rule lifecycle: loads rules from DB, schedules time-based triggers,
 * and orchestrates rule execution via the Rule Executor
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');
const ruleExecutor = require('./ruleExecutor');
const serviceRegistry = require('./serviceRegistry');

class RuleEngine {
  constructor() {
    /** @type {Map<string, Object>} In-memory rule cache: ruleId -> rule */
    this.rules = new Map();
    this.initialized = false;

    /** Simple metrics */
    this._metrics = {
      totalExecutions: 0,
      successfulExecutions: 0,
      failedExecutions: 0,
      lastExecutionAt: null,
      initializedAt: null,
      lastReloadAt: null,
    };
  }

  /**
   * Initialize the rule engine on server start
   * Loads all active rules and registers their scheduled triggers
   */
  async initialize() {
    if (this.initialized) {
      logger.warn('RuleEngine already initialized');
      return;
    }

    logger.info('Initializing Rule Engine...');

    try {
      await this.loadRules();
      await this.registerScheduledTriggers();

      this.initialized = true;
      this._metrics.initializedAt = new Date().toISOString();

      logger.info({ ruleCount: this.rules.size }, 'Rule Engine initialized successfully');
    } catch (error) {
      logger.error({ error: error.message }, 'Failed to initialize Rule Engine');
      throw error;
    }
  }

  /**
   * Load all active rules from the database into memory
   * @returns {Promise<number>} Number of rules loaded
   */
  async loadRules() {
    logger.info('Loading active rules from database...');

    const rules = await prisma.rule.findMany({
      where: { isActive: true },
      include: {
        triggers: {
          include: {
            trigger: { include: { service: true } },
          },
          orderBy: { triggerOrder: 'asc' },
        },
        actions: {
          include: {
            action: { include: { service: true } },
          },
          orderBy: { executionOrder: 'asc' },
        },
      },
      orderBy: { priority: 'desc' },
    });

    this.rules.clear();
    for (const rule of rules) {
      this.rules.set(rule.id, rule);
    }

    logger.info({ count: rules.length }, 'Rules loaded from database');
    return rules.length;
  }

  /**
   * Reload all rules: unschedule, refresh from DB, re-register triggers
   */
  async reloadRules() {
    logger.info('Reloading rules...');

    await this.unscheduleAllTriggers();
    await this.loadRules();
    await this.registerScheduledTriggers();

    this._metrics.lastReloadAt = new Date().toISOString();

    logger.info({ ruleCount: this.rules.size }, 'Rules reloaded successfully');
  }

  /**
   * Register all time-based (SCHEDULED) triggers with the Time Service queue
   * @returns {Promise<number>} Number of triggers registered
   */
  async registerScheduledTriggers() {
    const timeService = serviceRegistry.getService('time');
    if (!timeService) {
      logger.warn('Time Service not available, skipping scheduled trigger registration');
      return 0;
    }

    let scheduledCount = 0;

    for (const [ruleId, rule] of this.rules) {
      for (const ruleTrigger of rule.triggers) {
        const { trigger, triggerConfig } = ruleTrigger;

        if (trigger.triggerType !== 'SCHEDULED') continue;

        try {
          const triggerDef = timeService.triggers?.find(
            (t) => t.id === trigger.triggerName.toLowerCase()
          );

          if (triggerDef && typeof timeService.scheduleRule === 'function') {
            await timeService.scheduleRule(ruleId, triggerDef, triggerConfig);
            scheduledCount++;
            logger.debug(
              { ruleId, ruleName: rule.ruleName, triggerId: triggerDef.id },
              'Scheduled trigger registered'
            );
          }
        } catch (error) {
          logger.error(
            { ruleId, trigger: trigger.triggerName, error: error.message },
            'Failed to register scheduled trigger'
          );
        }
      }
    }

    logger.info({ scheduledCount }, 'Scheduled triggers registered');
    return scheduledCount;
  }

  /**
   * Unschedule all triggers for all loaded rules
   */
  async unscheduleAllTriggers() {
    const timeService = serviceRegistry.getService('time');
    if (!timeService || typeof timeService.unscheduleRule !== 'function') return;

    for (const ruleId of this.rules.keys()) {
      try {
        await timeService.unscheduleRule(ruleId);
      } catch (error) {
        logger.warn({ ruleId, error: error.message }, 'Failed to unschedule rule');
      }
    }

    logger.debug('All triggers unscheduled');
  }

  /**
   * Execute a rule by ID (delegates to ruleExecutor)
   * @param {string} ruleId - Rule UUID
   * @param {Object} [triggerData] - Optional trigger data to pass
   * @returns {Promise<Object>} Execution result
   */
  async executeRule(ruleId, triggerData = {}) {
    this._metrics.totalExecutions++;
    this._metrics.lastExecutionAt = new Date().toISOString();

    try {
      const result = await ruleExecutor.executeRule(ruleId, triggerData);
      if (result.success) {
        this._metrics.successfulExecutions++;
      } else {
        this._metrics.failedExecutions++;
      }
      return result;
    } catch (error) {
      this._metrics.failedExecutions++;
      throw error;
    }
  }

  /**
   * Get a rule from the in-memory cache
   * @param {string} ruleId - Rule UUID
   * @returns {Object|undefined}
   */
  getRule(ruleId) {
    return this.rules.get(ruleId);
  }

  /**
   * Get all loaded rules
   * @returns {Array}
   */
  getAllRules() {
    return Array.from(this.rules.values());
  }

  /**
   * Add or update a single rule in memory and reschedule its triggers
   * Called when a rule is created/updated via the API
   * @param {string} ruleId - Rule UUID
   */
  async addOrUpdateRule(ruleId) {
    const rule = await prisma.rule.findUnique({
      where: { id: ruleId },
      include: {
        triggers: {
          include: {
            trigger: { include: { service: true } },
          },
          orderBy: { triggerOrder: 'asc' },
        },
        actions: {
          include: {
            action: { include: { service: true } },
          },
          orderBy: { executionOrder: 'asc' },
        },
      },
    });

    if (!rule) {
      await this.removeRule(ruleId);
      return;
    }

    // Always unschedule first
    await this._unscheduleRule(ruleId);

    if (rule.isActive) {
      this.rules.set(ruleId, rule);
      await this._scheduleRuleTriggers(ruleId, rule);
      logger.info({ ruleId, ruleName: rule.ruleName }, 'Rule added/updated in engine');
    } else {
      this.rules.delete(ruleId);
      logger.info({ ruleId }, 'Inactive rule removed from engine');
    }
  }

  /**
   * Remove a rule from memory and unschedule its triggers
   * @param {string} ruleId - Rule UUID
   */
  async removeRule(ruleId) {
    await this._unscheduleRule(ruleId);
    this.rules.delete(ruleId);
    logger.info({ ruleId }, 'Rule removed from engine');
  }

  /**
   * Shutdown the rule engine gracefully
   */
  async shutdown() {
    logger.info('Shutting down Rule Engine...');

    await this.unscheduleAllTriggers();
    this.rules.clear();
    this.initialized = false;

    logger.info('Rule Engine shutdown complete');
  }

  /**
   * Get engine status and metrics
   * @returns {Object}
   */
  getStatus() {
    return {
      initialized: this.initialized,
      ruleCount: this.rules.size,
      metrics: { ...this._metrics },
      rules: Array.from(this.rules.values()).map((r) => ({
        id: r.id,
        name: r.ruleName,
        isActive: r.isActive,
        triggerCount: r.triggers?.length || 0,
        actionCount: r.actions?.length || 0,
      })),
    };
  }

  // ─── Private helpers ───────────────────────────────────

  /**
   * Unschedule a single rule's triggers
   * @param {string} ruleId
   * @private
   */
  async _unscheduleRule(ruleId) {
    const timeService = serviceRegistry.getService('time');
    if (timeService && typeof timeService.unscheduleRule === 'function') {
      await timeService.unscheduleRule(ruleId);
    }
  }

  /**
   * Schedule all time-based triggers for a single rule
   * @param {string} ruleId
   * @param {Object} rule
   * @private
   */
  async _scheduleRuleTriggers(ruleId, rule) {
    const timeService = serviceRegistry.getService('time');
    if (!timeService) return;

    for (const ruleTrigger of rule.triggers) {
      const { trigger, triggerConfig } = ruleTrigger;
      if (trigger.triggerType !== 'SCHEDULED') continue;

      const triggerDef = timeService.triggers?.find(
        (t) => t.id === trigger.triggerName.toLowerCase()
      );

      if (triggerDef && typeof timeService.scheduleRule === 'function') {
        try {
          await timeService.scheduleRule(ruleId, triggerDef, triggerConfig);
        } catch (error) {
          logger.error(
            { ruleId, trigger: triggerDef.id, error: error.message },
            'Failed to schedule trigger for rule'
          );
        }
      }
    }
  }
}

// Export singleton instance
module.exports = new RuleEngine();

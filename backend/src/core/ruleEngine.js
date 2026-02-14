/**
 * Rule Engine (Singleton)
 * Central manager for rule lifecycle: loading, caching, scheduling, and execution.
 *
 * Responsibilities:
 * - Loads active rules from the database into an in-memory cache
 * - Registers time-based (SCHEDULED) triggers with the scheduler
 * - Keeps cache in sync when rules are created/updated/deleted via API
 * - Tracks execution metrics and lifecycle events
 * - Provides status/health information for admin endpoints
 */

const { prisma } = require('../utils/db');
const { EventEmitter } = require('events');
const logger = require('../utils/logger');
const ruleExecutor = require('./ruleExecutor');
const serviceRegistry = require('./serviceRegistry');

/** Common Prisma include for loading a full rule */
const RULE_INCLUDE = {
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
};

class RuleEngine extends EventEmitter {
  constructor() {
    super();

    /** @type {Map<string, Object>} In-memory rule cache */
    this.rules = new Map();
    this.initialized = false;

    /** Execution and lifecycle metrics */
    this._metrics = {
      totalExecutions: 0,
      successfulExecutions: 0,
      failedExecutions: 0,
      lastExecutionAt: null,
      initializedAt: null,
      lastReloadAt: null,
    };
  }

  // ─── Initialization ────────────────────────────────────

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
      const ruleCount = await this.loadRules();
      const scheduledCount = await this.registerScheduledTriggers();

      this.initialized = true;
      this._metrics.initializedAt = new Date().toISOString();

      this.emit('initialized', { ruleCount, scheduledCount });

      logger.info(
        { ruleCount, scheduledCount },
        'Rule Engine initialized successfully'
      );
    } catch (error) {
      logger.error({ error: error.message }, 'Failed to initialize Rule Engine');
      throw error;
    }
  }

  // ─── Rule loading ──────────────────────────────────────

  /**
   * Load all active rules from the database into memory cache
   * @returns {Promise<number>} Number of rules loaded
   */
  async loadRules() {
    logger.info('Loading active rules from database...');

    const rules = await prisma.rule.findMany({
      where: { isActive: true },
      include: RULE_INCLUDE,
      orderBy: { priority: 'desc' },
    });

    this.rules.clear();
    for (const rule of rules) {
      this.rules.set(rule.id, rule);
    }

    this.emit('rules:loaded', { count: rules.length });
    logger.info({ count: rules.length }, 'Rules loaded from database');
    return rules.length;
  }

  /**
   * Reload rules: unschedule all, reload from DB, re-register triggers
   * Call this when bulk changes have been made
   */
  async reloadRules() {
    logger.info('Reloading rules...');

    await this.unscheduleAllTriggers();
    const ruleCount = await this.loadRules();
    const scheduledCount = await this.registerScheduledTriggers();

    this._metrics.lastReloadAt = new Date().toISOString();
    this.emit('rules:reloaded', { ruleCount, scheduledCount });

    logger.info({ ruleCount, scheduledCount }, 'Rules reloaded successfully');
  }

  // ─── Trigger scheduling ────────────────────────────────

  /**
   * Register all SCHEDULED triggers with the Time Service
   * @returns {Promise<number>} Number of triggers registered
   */
  async registerScheduledTriggers() {
    const timeService = this._getTimeService();
    if (!timeService) return 0;

    let scheduledCount = 0;
    const errors = [];

    for (const [ruleId, rule] of this.rules) {
      for (const ruleTrigger of rule.triggers) {
        if (ruleTrigger.trigger.triggerType !== 'SCHEDULED') continue;

        try {
          const scheduled = await this._scheduleOneTrigger(timeService, ruleId, ruleTrigger);
          if (scheduled) {
            scheduledCount++;
            logger.debug(
              { ruleId, ruleName: rule.ruleName, triggerId: ruleTrigger.trigger.triggerName },
              'Scheduled trigger registered'
            );
          }
        } catch (error) {
          errors.push({ ruleId, trigger: ruleTrigger.trigger.triggerName, error: error.message });
          logger.error(
            { ruleId, trigger: ruleTrigger.trigger.triggerName, error: error.message },
            'Failed to register scheduled trigger'
          );
        }
      }
    }

    if (errors.length > 0) {
      logger.warn(
        { scheduledCount, errorCount: errors.length },
        'Some triggers failed to register'
      );
    }

    logger.info({ scheduledCount }, 'Scheduled triggers registered');
    return scheduledCount;
  }

  /**
   * Unschedule all triggers for all loaded rules
   */
  async unscheduleAllTriggers() {
    const timeService = this._getTimeService();
    if (!timeService) return;

    const errors = [];
    for (const ruleId of this.rules.keys()) {
      try {
        await timeService.unscheduleRule(ruleId);
      } catch (error) {
        errors.push({ ruleId, error: error.message });
        logger.warn({ ruleId, error: error.message }, 'Failed to unschedule rule');
      }
    }

    logger.debug({ errorCount: errors.length }, 'All triggers unscheduled');
  }

  // ─── Rule execution ────────────────────────────────────

  /**
   * Execute a rule by ID (delegates to ruleExecutor)
   * @param {string} ruleId - Rule UUID
   * @param {Object} [triggerData] - Optional trigger data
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

      this.emit('rule:executed', { ruleId, success: result.success });
      return result;
    } catch (error) {
      this._metrics.failedExecutions++;
      this.emit('rule:executed', { ruleId, success: false, error: error.message });
      throw error;
    }
  }

  // ─── Single-rule operations (used by API controllers) ──

  /**
   * Sync a single rule: fetch from DB, update cache, reschedule triggers
   * Called when a rule is created or updated via the API
   * @param {string} ruleId - Rule UUID
   */
  async addOrUpdateRule(ruleId) {
    const rule = await prisma.rule.findUnique({
      where: { id: ruleId },
      include: RULE_INCLUDE,
    });

    if (!rule) {
      await this.removeRule(ruleId);
      return;
    }

    // Always unschedule first
    const timeService = this._getTimeService();
    if (timeService) {
      await timeService.unscheduleRule(ruleId);
    }

    if (rule.isActive) {
      this.rules.set(ruleId, rule);

      // Schedule triggers for the active rule
      if (timeService) {
        for (const ruleTrigger of rule.triggers) {
          if (ruleTrigger.trigger.triggerType !== 'SCHEDULED') continue;
          try {
            await this._scheduleOneTrigger(timeService, ruleId, ruleTrigger);
          } catch (error) {
            logger.error(
              { ruleId, trigger: ruleTrigger.trigger.triggerName, error: error.message },
              'Failed to schedule trigger for updated rule'
            );
          }
        }
      }

      this.emit('rule:updated', { ruleId, ruleName: rule.ruleName, isActive: true });
      logger.info({ ruleId, ruleName: rule.ruleName }, 'Rule added/updated in engine');
    } else {
      this.rules.delete(ruleId);
      this.emit('rule:updated', { ruleId, isActive: false });
      logger.info({ ruleId }, 'Inactive rule removed from engine');
    }
  }

  /**
   * Remove a rule from memory and unschedule all its triggers
   * @param {string} ruleId - Rule UUID
   */
  async removeRule(ruleId) {
    const timeService = this._getTimeService();
    if (timeService) {
      await timeService.unscheduleRule(ruleId);
    }

    this.rules.delete(ruleId);
    this.emit('rule:removed', { ruleId });
    logger.info({ ruleId }, 'Rule removed from engine');
  }

  // ─── Query methods ─────────────────────────────────────

  /**
   * Get a rule from the in-memory cache
   * @param {string} ruleId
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
   * Find rules that use a specific service
   * @param {string} serviceName - Service name to filter by
   * @returns {Array} Matching rules
   */
  findRulesByService(serviceName) {
    const lowerName = serviceName.toLowerCase();
    return this.getAllRules().filter(
      (rule) =>
        rule.triggers.some((rt) => rt.trigger.service.serviceName.toLowerCase() === lowerName) ||
        rule.actions.some((ra) => ra.action.service.serviceName.toLowerCase() === lowerName)
    );
  }

  /**
   * Check if a rule exists in the cache
   * @param {string} ruleId
   * @returns {boolean}
   */
  hasRule(ruleId) {
    return this.rules.has(ruleId);
  }

  // ─── Status & metrics ──────────────────────────────────

  /**
   * Get engine status, metrics, and loaded rules summary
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
        priority: r.priority,
        triggerCount: r.triggers?.length || 0,
        actionCount: r.actions?.length || 0,
      })),
    };
  }

  // ─── Shutdown ──────────────────────────────────────────

  /**
   * Gracefully shutdown: unschedule all triggers and clear cache
   */
  async shutdown() {
    logger.info('Shutting down Rule Engine...');

    await this.unscheduleAllTriggers();
    this.rules.clear();
    this.initialized = false;

    this.emit('shutdown');
    logger.info('Rule Engine shutdown complete');
  }

  // ─── Private helpers ───────────────────────────────────

  /**
   * Get the Time Service from registry (or null if unavailable)
   * @returns {Object|null}
   * @private
   */
  _getTimeService() {
    const timeService = serviceRegistry.getService('time');
    if (!timeService || typeof timeService.scheduleRule !== 'function') {
      return null;
    }
    return timeService;
  }

  /**
   * Schedule a single trigger for a rule
   * @param {Object} timeService
   * @param {string} ruleId
   * @param {Object} ruleTrigger
   * @returns {Promise<boolean>} true if scheduled
   * @private
   */
  async _scheduleOneTrigger(timeService, ruleId, ruleTrigger) {
    const { trigger, triggerConfig } = ruleTrigger;

    const triggerDef = timeService.triggers?.find(
      (t) => t.id === trigger.triggerName.toLowerCase()
    );

    if (!triggerDef) return false;

    await timeService.scheduleRule(ruleId, triggerDef, triggerConfig);
    return true;
  }
}

// Export singleton instance
module.exports = new RuleEngine();

// Rule engine singleton: loads, caches, schedules, executes rules

const { prisma } = require('../utils/db');
const { EventEmitter } = require('events');
const logger = require('../utils/logger');
const ruleExecutor = require('./ruleExecutor');
const serviceRegistry = require('./serviceRegistry');
const { scheduleRule: queueScheduleRule, cleanOrphanedJobs } = require('../queues/ruleQueue');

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

    this.rules = new Map();
    this.initialized = false;

    this._metrics = {
      totalExecutions: 0,
      successfulExecutions: 0,
      failedExecutions: 0,
      lastExecutionAt: null,
      initializedAt: null,
      lastReloadAt: null,
    };
  }

  async initialize() {
    if (this.initialized) {
      logger.warn('RuleEngine already initialized');
      return;
    }

    logger.info('Initializing Rule Engine...');

    try {
      await cleanOrphanedJobs();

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

  async reloadRules() {
    logger.info('Reloading rules...');

    await this.unscheduleAllTriggers();
    const ruleCount = await this.loadRules();
    const scheduledCount = await this.registerScheduledTriggers();

    this._metrics.lastReloadAt = new Date().toISOString();
    this.emit('rules:reloaded', { ruleCount, scheduledCount });

    logger.info({ ruleCount, scheduledCount }, 'Rules reloaded successfully');
  }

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

  async addOrUpdateRule(ruleId) {
    const rule = await prisma.rule.findUnique({
      where: { id: ruleId },
      include: RULE_INCLUDE,
    });

    if (!rule) {
      await this.removeRule(ruleId);
      return;
    }

    const timeService = this._getTimeService();
    if (timeService) {
      await timeService.unscheduleRule(ruleId);
    }

    if (rule.isActive) {
      this.rules.set(ruleId, rule);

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

  async removeRule(ruleId) {
    const timeService = this._getTimeService();
    if (timeService) {
      await timeService.unscheduleRule(ruleId);
    }

    this.rules.delete(ruleId);
    this.emit('rule:removed', { ruleId });
    logger.info({ ruleId }, 'Rule removed from engine');
  }

  getRule(ruleId) {
    return this.rules.get(ruleId);
  }

  getAllRules() {
    return Array.from(this.rules.values());
  }

  findRulesByService(serviceName) {
    const lowerName = serviceName.toLowerCase();
    return this.getAllRules().filter(
      (rule) =>
        rule.triggers.some((rt) => rt.trigger.service.serviceName.toLowerCase() === lowerName) ||
        rule.actions.some((ra) => ra.action.service.serviceName.toLowerCase() === lowerName)
    );
  }

  hasRule(ruleId) {
    return this.rules.has(ruleId);
  }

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

  async shutdown() {
    logger.info('Shutting down Rule Engine...');

    await this.unscheduleAllTriggers();
    this.rules.clear();
    this.initialized = false;

    this.emit('shutdown');
    logger.info('Rule Engine shutdown complete');
  }

  _getTimeService() {
    const timeService = serviceRegistry.getService('time');
    if (!timeService || typeof timeService.scheduleRule !== 'function') {
      return null;
    }
    return timeService;
  }

  async _scheduleOneTrigger(timeService, ruleId, ruleTrigger) {
    const { trigger, triggerConfig } = ruleTrigger;
    const triggerName = trigger.triggerName.toLowerCase();

    // Try trigger's own service first (e.g. Weather Service for weather triggers)
    const serviceName = trigger.service?.serviceName?.toLowerCase();
    const ownerService = serviceName ? serviceRegistry.getService(serviceName) : null;

    if (ownerService && typeof ownerService.getScheduleConfig === 'function') {
      const triggerDef = ownerService.triggers?.find((t) => t.id === triggerName);
      if (triggerDef) {
        const { scheduleType, scheduleConfig } = ownerService.getScheduleConfig(triggerDef, triggerConfig);
        await queueScheduleRule({ ruleId, scheduleType, scheduleConfig });
        return true;
      }
    }

    // Fallback: Time Service
    if (timeService) {
      const triggerDef = timeService.triggers?.find((t) => t.id === triggerName);
      if (triggerDef) {
        await timeService.scheduleRule(ruleId, triggerDef, triggerConfig);
        return true;
      }
    }

    return false;
  }
}

module.exports = new RuleEngine();

/**
 * Rule Executor
 * Core execution engine: fetches trigger data (ingredients), runs actions
 * sequentially, and logs results to the database.
 *
 * Supports:
 * - Per-action duration tracking
 * - Configurable execution timeout
 * - Safe database logging (won't break execution flow)
 * - Dry-run / test mode
 * - Execution history queries
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');
const serviceRegistry = require('./serviceRegistry');

/** Default execution timeout in ms (0 = no timeout) */
const EXECUTION_TIMEOUT_MS = parseInt(process.env.RULE_EXECUTION_TIMEOUT_MS, 10) || 0;

/** Common Prisma include for loading a rule with all relations */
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

/**
 * Execute a rule by ID
 * @param {string} ruleId - Rule UUID
 * @returns {Promise<Object>} Execution result
 */
async function executeRule(ruleId) {
  const startTime = Date.now();

  logger.info({ ruleId }, 'Starting rule execution');

  try {
    // 1. Fetch the rule with all relations
    const rule = await fetchRule(ruleId);

    if (!rule.isActive) {
      logger.info({ ruleId, ruleName: rule.ruleName }, 'Rule is inactive, skipping');
      return buildResult(ruleId, {
        success: false,
        ruleName: rule.ruleName,
        status: 'SKIPPED',
        reason: 'Rule is inactive',
      });
    }

    // 2. Gather trigger data (ingredients from all triggers)
    const ingredients = await gatherIngredients(rule.triggers);

    logger.debug(
      { ruleId, ingredientKeys: Object.keys(ingredients) },
      'Gathered trigger ingredients'
    );

    // 3. Execute all actions sequentially with optional timeout
    const actionResults = await executeActions(rule, ingredients);

    // 4. Build final result
    const executionTimeMs = Date.now() - startTime;
    const successCount = actionResults.filter((r) => r.success).length;
    const failCount = actionResults.length - successCount;
    const allSuccessful = failCount === 0;

    // 5. Log to database (non-blocking on failure)
    await safeLogExecution(ruleId, {
      status: allSuccessful ? 'SUCCESS' : 'FAILED',
      triggerData: ingredients,
      actionResults,
      executionTimeMs,
    });

    logger.info(
      {
        ruleId,
        ruleName: rule.ruleName,
        success: allSuccessful,
        actions: { total: actionResults.length, succeeded: successCount, failed: failCount },
        executionTimeMs,
      },
      'Rule execution completed'
    );

    return buildResult(ruleId, {
      success: allSuccessful,
      ruleName: rule.ruleName,
      status: allSuccessful ? 'SUCCESS' : 'PARTIAL_FAILURE',
      actionResults,
      executionTimeMs,
    });
  } catch (error) {
    const executionTimeMs = Date.now() - startTime;

    await safeLogExecution(ruleId, {
      status: 'FAILED',
      errorMessage: error.message,
      executionTimeMs,
    });

    logger.error(
      { ruleId, error: error.message, executionTimeMs },
      'Rule execution failed'
    );

    return buildResult(ruleId, {
      success: false,
      status: 'FAILED',
      error: error.message,
      executionTimeMs,
    });
  }
}

// ─── Internal helpers ────────────────────────────────────

/**
 * Fetch a rule with full relations or throw
 * @param {string} ruleId
 * @returns {Promise<Object>} Rule object
 * @throws {Error} If rule not found
 */
async function fetchRule(ruleId) {
  const rule = await prisma.rule.findUnique({
    where: { id: ruleId },
    include: RULE_INCLUDE,
  });

  if (!rule) {
    throw new Error(`Rule not found: ${ruleId}`);
  }

  return rule;
}

/**
 * Execute all actions for a rule sequentially
 * @param {Object} rule - Full rule object
 * @param {Object} ingredients - Data from triggers
 * @returns {Promise<Array>} Array of action results
 */
async function executeActions(rule, ingredients) {
  const results = [];

  for (const ruleAction of rule.actions) {
    const actionStart = Date.now();
    const actionMeta = {
      actionId: ruleAction.actionId,
      actionName: ruleAction.action.actionName,
      serviceName: ruleAction.action.service.serviceName,
    };

    try {
      let result;

      // Apply timeout if configured
      if (EXECUTION_TIMEOUT_MS > 0) {
        result = await withTimeout(
          executeAction(ruleAction, ingredients),
          EXECUTION_TIMEOUT_MS,
          `Action "${actionMeta.actionName}" timed out after ${EXECUTION_TIMEOUT_MS}ms`
        );
      } else {
        result = await executeAction(ruleAction, ingredients);
      }

      results.push({
        ...actionMeta,
        success: true,
        durationMs: Date.now() - actionStart,
        result,
      });
    } catch (error) {
      logger.error(
        {
          ruleId: rule.id,
          ...actionMeta,
          error: error.message,
        },
        'Action execution failed'
      );

      results.push({
        ...actionMeta,
        success: false,
        durationMs: Date.now() - actionStart,
        error: error.message,
      });
    }
  }

  return results;
}

/**
 * Gather ingredients (data) from all triggers
 * Merges data from each trigger's service into a single object
 *
 * @param {Array} ruleTriggers - Rule trigger configurations
 * @returns {Promise<Object>} Combined ingredients from all triggers
 */
async function gatherIngredients(ruleTriggers) {
  const ingredients = {
    timestamp: new Date().toISOString(),
  };

  for (const ruleTrigger of ruleTriggers) {
    const { trigger, triggerConfig } = ruleTrigger;
    const serviceName = trigger.service.serviceName.toLowerCase();

    const service = serviceRegistry.getService(serviceName);
    if (!service) {
      logger.warn({ serviceName }, 'Service not found in registry, skipping trigger');
      continue;
    }

    // Get structured trigger data from the service
    if (typeof service.getTriggerData === 'function') {
      const triggerDef = service.triggers?.find((t) => t.id === trigger.triggerName.toLowerCase());
      if (triggerDef) {
        try {
          const data = await service.getTriggerData(triggerDef, triggerConfig);
          Object.assign(ingredients, data);
        } catch (error) {
          logger.warn(
            { service: serviceName, trigger: triggerDef.id, error: error.message },
            'Failed to get trigger data'
          );
        }
      }
    }

    // Fetch external data if the service supports it (e.g. weather API)
    if (typeof service.fetch === 'function' && triggerConfig.location) {
      try {
        const fetchedData = await service.fetch(triggerConfig.location);
        Object.assign(ingredients, fetchedData);
      } catch (error) {
        logger.warn(
          { service: serviceName, error: error.message },
          'Failed to fetch external service data'
        );
      }
    }

    // Include raw trigger config as additional ingredients
    Object.assign(ingredients, triggerConfig);
  }

  return ingredients;
}

/**
 * Execute a single action via its service
 * @param {Object} ruleAction - Rule action from DB
 * @param {Object} ingredients - Available data from triggers
 * @returns {Promise<Object>} Action result
 */
async function executeAction(ruleAction, ingredients) {
  const { action, actionConfig } = ruleAction;
  const serviceName = action.service.serviceName.toLowerCase();

  const service = serviceRegistry.getService(serviceName);
  if (!service) {
    throw new Error(`Service not found: ${serviceName}`);
  }

  if (typeof service.executeAction !== 'function') {
    throw new Error(`Service "${serviceName}" does not support action execution`);
  }

  const actionDef = service.actions?.find(
    (a) => a.id === action.actionName.toLowerCase() || a.id === action.actionName
  );

  if (!actionDef) {
    throw new Error(`Action "${action.actionName}" not found in service "${serviceName}"`);
  }

  logger.debug({ service: serviceName, action: actionDef.id }, 'Executing action');

  return service.executeAction(actionDef.id, actionConfig, ingredients);
}

// ─── Utility functions ───────────────────────────────────

/**
 * Build a standardized execution result object
 * @param {string} ruleId
 * @param {Object} data - Result data
 * @returns {Object}
 */
function buildResult(ruleId, data) {
  return { ruleId, ...data };
}

/**
 * Safely log execution to DB — errors here won't propagate
 * @param {string} ruleId
 * @param {Object} data - Execution log data
 */
async function safeLogExecution(ruleId, data) {
  try {
    await prisma.ruleExecution.create({
      data: { ruleId, ...data },
    });
  } catch (err) {
    logger.error({ ruleId, error: err.message }, 'Failed to log rule execution to database');
  }
}

/**
 * Wrap a promise with a timeout
 * @param {Promise} promise - The promise to wrap
 * @param {number} ms - Timeout in milliseconds
 * @param {string} message - Error message on timeout
 * @returns {Promise}
 */
function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Test execute a rule (dry run) — gathers ingredients without running actions
 * @param {string} ruleId - Rule UUID
 * @returns {Promise<Object>} What would happen if the rule executed
 */
async function testRule(ruleId) {
  const rule = await prisma.rule.findUnique({
    where: { id: ruleId },
    include: RULE_INCLUDE,
  });

  if (!rule) {
    return { success: false, error: 'Rule not found' };
  }

  const ingredients = await gatherIngredients(rule.triggers);

  return {
    success: true,
    rule: {
      id: rule.id,
      name: rule.ruleName,
      isActive: rule.isActive,
      triggerCount: rule.triggers.length,
      actionCount: rule.actions.length,
    },
    ingredients,
    actions: rule.actions.map((a) => ({
      id: a.actionId,
      name: a.action.actionName,
      service: a.action.service.serviceName,
      config: a.actionConfig,
    })),
  };
}

/**
 * Get recent execution history for a rule
 * @param {string} ruleId - Rule UUID
 * @param {number} [limit=10] - Max number of records
 * @returns {Promise<Array>} Recent executions
 */
async function getExecutionHistory(ruleId, limit = 10) {
  return prisma.ruleExecution.findMany({
    where: { ruleId },
    orderBy: { executedAt: 'desc' },
    take: limit,
    select: {
      id: true,
      status: true,
      executionTimeMs: true,
      executedAt: true,
      errorMessage: true,
    },
  });
}

module.exports = {
  executeRule,
  gatherIngredients,
  executeAction,
  testRule,
  getExecutionHistory,
};

/**
 * Rule Executor
 * Executes rules: fetches trigger data (ingredients), runs actions sequentially,
 * and logs execution results to the database
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');
const serviceRegistry = require('./serviceRegistry');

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
      throw new Error(`Rule not found: ${ruleId}`);
    }

    if (!rule.isActive) {
      logger.info({ ruleId, ruleName: rule.ruleName }, 'Rule is inactive, skipping');
      return {
        success: false,
        ruleId,
        ruleName: rule.ruleName,
        status: 'SKIPPED',
        reason: 'Rule is inactive',
      };
    }

    // 2. Gather trigger data (ingredients from all triggers)
    const ingredients = await gatherIngredients(rule.triggers);

    logger.debug(
      { ruleId, ingredientKeys: Object.keys(ingredients) },
      'Gathered trigger ingredients'
    );

    // 3. Execute all actions in order
    const actionResults = [];
    for (const ruleAction of rule.actions) {
      const actionStart = Date.now();
      try {
        const result = await executeAction(ruleAction, ingredients);
        actionResults.push({
          actionId: ruleAction.actionId,
          actionName: ruleAction.action.actionName,
          serviceName: ruleAction.action.service.serviceName,
          success: true,
          durationMs: Date.now() - actionStart,
          result,
        });
      } catch (error) {
        logger.error(
          {
            ruleId,
            actionId: ruleAction.actionId,
            actionName: ruleAction.action.actionName,
            error: error.message,
          },
          'Action execution failed'
        );
        actionResults.push({
          actionId: ruleAction.actionId,
          actionName: ruleAction.action.actionName,
          serviceName: ruleAction.action.service.serviceName,
          success: false,
          durationMs: Date.now() - actionStart,
          error: error.message,
        });
      }
    }

    // 4. Calculate results
    const executionTimeMs = Date.now() - startTime;
    const successCount = actionResults.filter((r) => r.success).length;
    const failCount = actionResults.filter((r) => !r.success).length;
    const allSuccessful = failCount === 0;

    // 5. Log execution to database
    await logExecution(ruleId, {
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

    return {
      success: allSuccessful,
      ruleId,
      ruleName: rule.ruleName,
      status: allSuccessful ? 'SUCCESS' : 'PARTIAL_FAILURE',
      actionResults,
      executionTimeMs,
    };
  } catch (error) {
    const executionTimeMs = Date.now() - startTime;

    // Log failed execution
    await logExecution(ruleId, {
      status: 'FAILED',
      errorMessage: error.message,
      executionTimeMs,
    });

    logger.error({ ruleId, error: error.message, executionTimeMs }, 'Rule execution failed');

    return {
      success: false,
      ruleId,
      status: 'FAILED',
      error: error.message,
      executionTimeMs,
    };
  }
}

/**
 * Log execution result to database
 * @param {string} ruleId - Rule ID
 * @param {Object} data - Execution data
 */
async function logExecution(ruleId, data) {
  try {
    await prisma.ruleExecution.create({
      data: { ruleId, ...data },
    });
  } catch (err) {
    // Don't let logging failure break the execution flow
    logger.error({ ruleId, error: err.message }, 'Failed to log rule execution to database');
  }
}

/**
 * Gather ingredients (data) from all triggers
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

    // Get trigger data from the service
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

    // Fetch external data if service supports it (e.g. weather)
    if (typeof service.fetch === 'function' && triggerConfig.location) {
      try {
        const fetchedData = await service.fetch(triggerConfig.location);
        Object.assign(ingredients, fetchedData);
      } catch (error) {
        logger.warn({ service: serviceName, error: error.message }, 'Failed to fetch service data');
      }
    }

    // Include raw trigger config as ingredients
    Object.assign(ingredients, triggerConfig);
  }

  return ingredients;
}

/**
 * Execute a single action
 * @param {Object} ruleAction - Rule action configuration from DB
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

  // Resolve action definition from the service
  const actionDef = service.actions?.find(
    (a) => a.id === action.actionName.toLowerCase() || a.id === action.actionName
  );

  if (!actionDef) {
    throw new Error(`Action "${action.actionName}" not found in service "${serviceName}"`);
  }

  logger.debug({ service: serviceName, action: actionDef.id }, 'Executing action');

  return service.executeAction(actionDef.id, actionConfig, ingredients);
}

/**
 * Test execute a rule (dry run) - gathers ingredients without running actions
 * @param {string} ruleId - Rule UUID
 * @returns {Promise<Object>} Test result showing what would happen
 */
async function testRule(ruleId) {
  const rule = await prisma.rule.findUnique({
    where: { id: ruleId },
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

module.exports = {
  executeRule,
  gatherIngredients,
  executeAction,
  testRule,
};

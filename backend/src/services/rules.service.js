/**
 * Rules Service
 * Business logic layer between controller and repository.
 * Handles query validation, rule-engine synchronisation, and response shaping.
 */

const ruleRepository = require('../repositories/rule.repository');
const ruleEngine = require('../core/ruleEngine');
const logger = require('../utils/logger');
const { ValidationError, ConflictError } = require('../utils/errors');

// ── constants ────────────────────────────────────────────────────────────────

const MAX_PAGE_LIMIT = 100;
const DEFAULT_LIMIT = 20;
const VALID_TRIGGER_TYPES = ['SCHEDULED', 'EVENT', 'CONDITION'];

// ── helpers ──────────────────────────────────────────────────────────────────

/**
 * Parse and validate query parameters for the list endpoint.
 * Converts raw string values from req.query into typed options
 * that the repository understands.
 *
 * @param {Object} query - Express req.query object
 * @returns {Object} Validated options for ruleRepository.findAll()
 * @throws {ValidationError} If any parameter is invalid
 */
function parseListOptions(query = {}) {
  const options = {};

  // isActive – boolean filter
  if (query.isActive !== undefined) {
    if (query.isActive === 'true') options.isActive = true;
    else if (query.isActive === 'false') options.isActive = false;
    else throw new ValidationError('isActive must be "true" or "false"');
  }

  // search – free-text search on ruleName / description
  if (query.search) {
    const trimmed = String(query.search).trim();
    if (trimmed.length > 0) options.search = trimmed;
  }

  // priority – exact match
  if (query.priority !== undefined) {
    const p = parseInt(query.priority, 10);
    if (Number.isNaN(p) || p < 0) {
      throw new ValidationError('priority must be a non-negative integer');
    }
    options.priority = p;
  }

  // triggerType – enum check
  if (query.triggerType) {
    if (!VALID_TRIGGER_TYPES.includes(query.triggerType)) {
      throw new ValidationError(`triggerType must be one of: ${VALID_TRIGGER_TYPES.join(', ')}`);
    }
    options.triggerType = query.triggerType;
  }

  // pagination
  const page = parseInt(query.page, 10) || 1;
  const limit = Math.min(parseInt(query.limit, 10) || DEFAULT_LIMIT, MAX_PAGE_LIMIT);
  options.page = Math.max(page, 1);
  options.limit = Math.max(limit, 1);

  // sorting
  if (query.sortBy) options.sortBy = query.sortBy;
  if (query.sortOrder) options.sortOrder = query.sortOrder;

  return options;
}

// ── business validation helpers ──────────────────────────────────────────────

/**
 * Ensure ruleName is unique (case-sensitive).
 * @param {string} ruleName
 * @param {string} [excludeId] - Rule ID to exclude (for updates)
 * @throws {ConflictError}
 */
async function assertUniqueRuleName(ruleName, excludeId = null) {
  const exists = await ruleRepository.existsByName(ruleName, excludeId);
  if (exists) {
    throw new ConflictError(`A rule with the name "${ruleName}" already exists`);
  }
}

/**
 * Validate that triggerOrder values are unique within the triggers array
 * and executionOrder values are unique within the actions array.
 * @param {Array} triggers
 * @param {Array} actions
 * @throws {ValidationError}
 */
function validateOrderUniqueness(triggers, actions) {
  if (triggers && triggers.length > 1) {
    const orders = triggers.map((t) => t.triggerOrder ?? 0);
    if (new Set(orders).size !== orders.length) {
      throw new ValidationError('Each trigger must have a unique triggerOrder value');
    }
  }

  if (actions && actions.length > 1) {
    const orders = actions.map((a) => a.executionOrder ?? 0);
    if (new Set(orders).size !== orders.length) {
      throw new ValidationError('Each action must have a unique executionOrder value');
    }
  }
}

// ── service methods ──────────────────────────────────────────────────────────

/**
 * List rules with filtering, pagination, and sorting.
 * @param {Object} query - Raw req.query from the controller
 * @returns {Promise<Object>} { data, total, page, limit, totalPages }
 */
async function listRules(query) {
  const options = parseListOptions(query);
  const result = await ruleRepository.findAll(options);

  return {
    ...result,
    totalPages: Math.ceil(result.total / result.limit),
  };
}

/**
 * Get a single rule by ID (includes triggers, actions, last executions).
 * @param {string} id - Rule UUID
 * @returns {Promise<Object>}
 * @throws {NotFoundError}
 */
async function getRuleById(id) {
  return ruleRepository.findById(id);
}

/**
 * Create a new rule and register it with the rule engine.
 *
 * Validation flow:
 *   1. Joi schema  (middleware – shape, types, required fields)
 *   2. Service     (uniqueness, order uniqueness)
 *   3. Repository  (trigger/action existence, active status, service status)
 *
 * @param {Object} data - Validated request body
 * @returns {Promise<Object>} Created rule with triggers/actions
 * @throws {ConflictError} If ruleName already exists
 * @throws {ValidationError} If order values are not unique
 */
async function createRule(data) {
  // Business-level validation
  await assertUniqueRuleName(data.ruleName);
  validateOrderUniqueness(data.triggers, data.actions);

  // Persist (repository handles trigger/action/service active validation)
  const rule = await ruleRepository.create(data);

  // Sync with rule engine for scheduling
  await ruleEngine.addOrUpdateRule(rule.id);
  logger.info({ ruleId: rule.id, ruleName: rule.ruleName }, 'Rule created and synced with engine');

  return rule;
}

/**
 * Update an existing rule and re-sync with the rule engine.
 * @param {string} id   - Rule UUID
 * @param {Object} data - Validated request body
 * @returns {Promise<Object>}
 * @throws {ConflictError} If updated ruleName conflicts with another rule
 */
async function updateRule(id, data) {
  // If ruleName is being changed, check uniqueness (exclude self)
  if (data.ruleName) {
    await assertUniqueRuleName(data.ruleName, id);
  }
  validateOrderUniqueness(data.triggers, data.actions);

  const rule = await ruleRepository.update(id, data);

  await ruleEngine.addOrUpdateRule(rule.id);
  logger.info({ ruleId: id }, 'Rule updated and synced with engine');

  return rule;
}

/**
 * Delete a rule and remove it from the rule engine.
 * @param {string} id - Rule UUID
 * @returns {Promise<Object>}
 */
async function deleteRule(id) {
  const rule = await ruleRepository.delete(id);

  await ruleEngine.removeRule(id);
  logger.info({ ruleId: id }, 'Rule deleted and removed from engine');

  return rule;
}

/**
 * Toggle a rule's active status and re-sync with the rule engine.
 * @param {string} id - Rule UUID
 * @returns {Promise<Object>}
 */
async function toggleRule(id) {
  const rule = await ruleRepository.toggleEnabled(id);

  await ruleEngine.addOrUpdateRule(rule.id);
  logger.info({ ruleId: id, isActive: rule.isActive }, 'Rule toggled and synced with engine');

  return rule;
}

/**
 * Get rule statistics
 * @returns {Promise<Object>} Stats object
 */
async function getStats() {
  return ruleRepository.getStats();
}

// ── exports ──────────────────────────────────────────────────────────────────

module.exports = {
  listRules,
  getRuleById,
  createRule,
  updateRule,
  deleteRule,
  toggleRule,
  getStats,
};

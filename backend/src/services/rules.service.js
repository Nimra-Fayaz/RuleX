/**
 * Rules Service
 * Business logic layer between controller and repository.
 * Handles query validation, rule-engine synchronisation, and response shaping.
 */

const ruleRepository = require('../repositories/rule.repository');
const ruleEngine = require('../core/ruleEngine');
const logger = require('../utils/logger');
const { ValidationError } = require('../utils/errors');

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
 * @param {Object} data - Validated request body
 * @returns {Promise<Object>}
 */
async function createRule(data) {
  const rule = await ruleRepository.create(data);

  await ruleEngine.addOrUpdateRule(rule.id);
  logger.info({ ruleId: rule.id }, 'Rule created and synced with engine');

  return rule;
}

/**
 * Update an existing rule and re-sync with the rule engine.
 * @param {string} id   - Rule UUID
 * @param {Object} data - Validated request body
 * @returns {Promise<Object>}
 */
async function updateRule(id, data) {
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

// ── exports ──────────────────────────────────────────────────────────────────

module.exports = {
  listRules,
  getRuleById,
  createRule,
  updateRule,
  deleteRule,
  toggleRule,
};

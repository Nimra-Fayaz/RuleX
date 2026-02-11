/**
 * Action Interface Definition
 * Defines the structure all actions must follow
 */

/**
 * @typedef {'COMMAND' | 'QUERY' | 'WRITE' | 'NOTIFY' | 'WEBHOOK'} ActionType
 * - COMMAND: Sends a command to a device (turn on/off)
 * - QUERY: Fetches data from a service
 * - WRITE: Writes data to storage (CSV, database)
 * - NOTIFY: Sends a notification (email, SMS, push)
 * - WEBHOOK: Sends HTTP request to external service
 */

/**
 * @typedef {Object} ConfigSchema
 * @property {'object'} type - Always 'object'
 * @property {Object} properties - Property definitions
 * @property {string[]} required - Required property names
 */

/**
 * @typedef {Object} ActionDefinition
 * @property {string} id - Unique action identifier within the service
 * @property {string} name - Human-readable display name
 * @property {string} description - Detailed description of what the action does
 * @property {ActionType} [actionType='COMMAND'] - Type of action
 * @property {ConfigSchema} configSchema - JSON Schema defining user-configurable parameters
 * @property {string[]} [returns] - Data fields returned by the action (for QUERY type)
 * @property {string[]} [accepts] - Ingredient fields the action can use from trigger
 */

/**
 * @typedef {Object} ActionConfig
 * @property {Object} [params] - Action-specific parameters
 */

/**
 * Required fields for all actions
 */
const REQUIRED_ACTION_FIELDS = ['id', 'name', 'description', 'configSchema'];

/**
 * Valid action types
 */
const VALID_ACTION_TYPES = ['COMMAND', 'QUERY', 'WRITE', 'NOTIFY', 'WEBHOOK'];

/**
 * Validate an action definition
 * @param {ActionDefinition} action - Action to validate
 * @param {string} [serviceId] - Service ID for error context
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateAction(action, serviceId = 'unknown') {
  const errors = [];
  const context = `[${serviceId}/${action?.id || 'unknown'}]`;

  // Check required fields
  for (const field of REQUIRED_ACTION_FIELDS) {
    if (!action[field]) {
      errors.push(`${context} Missing required field: ${field}`);
    }
  }

  // Validate id format (alphanumeric + underscore)
  if (action.id && !/^[a-z][a-z0-9_]*$/.test(action.id)) {
    errors.push(`${context} Invalid id format. Use lowercase alphanumeric with underscores.`);
  }

  // Validate actionType if present
  if (action.actionType && !VALID_ACTION_TYPES.includes(action.actionType)) {
    errors.push(
      `${context} Invalid actionType: ${action.actionType}. Valid: ${VALID_ACTION_TYPES.join(', ')}`
    );
  }

  // Validate configSchema structure
  if (action.configSchema) {
    if (action.configSchema.type !== 'object') {
      errors.push(`${context} configSchema.type must be 'object'`);
    }
    if (!action.configSchema.properties || typeof action.configSchema.properties !== 'object') {
      errors.push(`${context} configSchema.properties must be an object`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate multiple actions
 * @param {ActionDefinition[]} actions - Array of actions
 * @param {string} serviceId - Service ID for context
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateActions(actions, serviceId) {
  if (!Array.isArray(actions)) {
    return { valid: false, errors: ['actions must be an array'] };
  }

  const allErrors = [];
  const ids = new Set();

  for (const action of actions) {
    // Check for duplicate IDs
    if (ids.has(action.id)) {
      allErrors.push(`[${serviceId}] Duplicate action id: ${action.id}`);
    }
    ids.add(action.id);

    // Validate individual action
    const result = validateAction(action, serviceId);
    allErrors.push(...result.errors);
  }

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
  };
}

module.exports = {
  REQUIRED_ACTION_FIELDS,
  VALID_ACTION_TYPES,
  validateAction,
  validateActions,
};

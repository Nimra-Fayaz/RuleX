/**
 * Trigger Interface Definition
 * Defines the structure all triggers must follow
 */

/**
 * @typedef {'EVENT' | 'CONDITION' | 'SCHEDULED'} TriggerType
 * - EVENT: Fires when an external event occurs (MQTT message, HTTP request)
 * - CONDITION: Fires when a condition is met (temperature > threshold)
 * - SCHEDULED: Fires at scheduled times (cron-based)
 */

/**
 * @typedef {'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'neq'} Operator
 */

/**
 * @typedef {Object} ConfigSchema
 * @property {'object'} type - Always 'object'
 * @property {Object} properties - Property definitions
 * @property {string[]} required - Required property names
 */

/**
 * @typedef {Object} TriggerDefinition
 * @property {string} id - Unique trigger identifier within the service
 * @property {string} name - Human-readable display name
 * @property {string} description - Detailed description of what the trigger does
 * @property {TriggerType} [triggerType='CONDITION'] - Type of trigger
 * @property {string} [field] - Data field to evaluate (for CONDITION triggers)
 * @property {string} [valueType] - Expected value type ('number', 'string', 'boolean')
 * @property {string} [unit] - Unit of measurement for display (e.g., '°C', '%', 'm/s')
 * @property {Operator[]} [operators] - Allowed comparison operators
 * @property {Operator} [defaultOperator] - Default operator for UI
 * @property {*} [defaultValue] - Default threshold value for UI
 * @property {ConfigSchema} configSchema - JSON Schema defining user-configurable parameters
 * @property {string[]} [ingredients] - Data fields provided to actions when trigger fires
 */

/**
 * @typedef {Object} TriggerConfig
 * @property {Operator} [operator] - Comparison operator
 * @property {*} value - Threshold or target value
 */

/**
 * Required fields for all triggers
 */
const REQUIRED_TRIGGER_FIELDS = ['id', 'name', 'description', 'configSchema'];

/**
 * Valid trigger types
 */
const VALID_TRIGGER_TYPES = ['EVENT', 'CONDITION', 'SCHEDULED'];

/**
 * Valid operators
 */
const VALID_OPERATORS = ['gt', 'lt', 'eq', 'gte', 'lte', 'neq'];

/**
 * Validate a trigger definition
 * @param {TriggerDefinition} trigger - Trigger to validate
 * @param {string} [serviceId] - Service ID for error context
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTrigger(trigger, serviceId = 'unknown') {
  const errors = [];
  const context = `[${serviceId}/${trigger?.id || 'unknown'}]`;

  // Check required fields
  for (const field of REQUIRED_TRIGGER_FIELDS) {
    if (!trigger[field]) {
      errors.push(`${context} Missing required field: ${field}`);
    }
  }

  // Validate id format (alphanumeric + underscore)
  if (trigger.id && !/^[a-z][a-z0-9_]*$/.test(trigger.id)) {
    errors.push(`${context} Invalid id format. Use lowercase alphanumeric with underscores.`);
  }

  // Validate triggerType if present
  if (trigger.triggerType && !VALID_TRIGGER_TYPES.includes(trigger.triggerType)) {
    errors.push(
      `${context} Invalid triggerType: ${trigger.triggerType}. Valid: ${VALID_TRIGGER_TYPES.join(', ')}`
    );
  }

  // Validate operators if present
  if (trigger.operators) {
    if (!Array.isArray(trigger.operators)) {
      errors.push(`${context} operators must be an array`);
    } else {
      const invalidOps = trigger.operators.filter((op) => !VALID_OPERATORS.includes(op));
      if (invalidOps.length > 0) {
        errors.push(
          `${context} Invalid operators: ${invalidOps.join(', ')}. Valid: ${VALID_OPERATORS.join(', ')}`
        );
      }
    }
  }

  // Validate configSchema structure
  if (trigger.configSchema) {
    if (trigger.configSchema.type !== 'object') {
      errors.push(`${context} configSchema.type must be 'object'`);
    }
    if (!trigger.configSchema.properties || typeof trigger.configSchema.properties !== 'object') {
      errors.push(`${context} configSchema.properties must be an object`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate multiple triggers
 * @param {TriggerDefinition[]} triggers - Array of triggers
 * @param {string} serviceId - Service ID for context
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTriggers(triggers, serviceId) {
  if (!Array.isArray(triggers)) {
    return { valid: false, errors: ['triggers must be an array'] };
  }

  const allErrors = [];
  const ids = new Set();

  for (const trigger of triggers) {
    // Check for duplicate IDs
    if (ids.has(trigger.id)) {
      allErrors.push(`[${serviceId}] Duplicate trigger id: ${trigger.id}`);
    }
    ids.add(trigger.id);

    // Validate individual trigger
    const result = validateTrigger(trigger, serviceId);
    allErrors.push(...result.errors);
  }

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
  };
}

module.exports = {
  REQUIRED_TRIGGER_FIELDS,
  VALID_TRIGGER_TYPES,
  VALID_OPERATORS,
  validateTrigger,
  validateTriggers,
};

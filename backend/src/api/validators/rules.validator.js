/**
 * Rules Validation Schemas
 * Joi schemas for validating rule requests
 */

const Joi = require('joi');

// Enum values matching Prisma schema
const LOGICAL_OPERATORS = ['AND', 'OR'];

/**
 * Schema for a single trigger in a rule
 */
const ruleTriggerSchema = Joi.object({
  triggerId: Joi.string().uuid().required().messages({
    'any.required': 'Trigger ID is required',
    'string.guid': 'Trigger ID must be a valid UUID',
  }),
  logicalOperator: Joi.string()
    .valid(...LOGICAL_OPERATORS)
    .default('AND'),
  triggerOrder: Joi.number().integer().min(0).default(0),
  triggerConfig: Joi.object().default({}),
});

/**
 * Schema for a single action in a rule
 */
const ruleActionSchema = Joi.object({
  actionId: Joi.string().uuid().required().messages({
    'any.required': 'Action ID is required',
    'string.guid': 'Action ID must be a valid UUID',
  }),
  executionOrder: Joi.number().integer().min(0).default(0),
  actionConfig: Joi.object().default({}),
});

/**
 * Custom validator: ensure no duplicate IDs in an array
 * @param {string} idField - The field name to check for uniqueness
 * @returns {function} Joi custom validator
 */
function uniqueIds(idField) {
  return (value, helpers) => {
    const ids = value.map((item) => item[idField]);
    if (new Set(ids).size !== ids.length) {
      return helpers.error('array.unique', { field: idField });
    }
    return value;
  };
}

/**
 * Schema for creating a new rule
 */
const createRuleSchema = Joi.object({
  ruleName: Joi.string().trim().min(3).max(150).required().messages({
    'string.min': 'Rule name must be at least 3 characters',
    'string.max': 'Rule name must be at most 150 characters',
    'any.required': 'Rule name is required',
  }),

  description: Joi.string().trim().max(1000).allow('', null).optional(),

  isActive: Joi.boolean().default(true),

  priority: Joi.number().integer().min(0).max(100).default(0).messages({
    'number.max': 'Priority must be between 0 and 100',
  }),

  createdBy: Joi.string().trim().max(100).allow('', null).optional(),

  triggers: Joi.array()
    .items(ruleTriggerSchema)
    .min(1)
    .required()
    .custom(uniqueIds('triggerId'))
    .messages({
      'array.min': 'At least one trigger is required',
      'any.required': 'Triggers are required',
      'array.unique': 'Duplicate trigger IDs are not allowed',
    }),

  actions: Joi.array()
    .items(ruleActionSchema)
    .min(1)
    .required()
    .custom(uniqueIds('actionId'))
    .messages({
      'array.min': 'At least one action is required',
      'any.required': 'Actions are required',
      'array.unique': 'Duplicate action IDs are not allowed',
    }),
});

/**
 * Schema for updating a rule
 */
const updateRuleSchema = Joi.object({
  ruleName: Joi.string().trim().min(3).max(150),
  description: Joi.string().trim().max(1000).allow('', null),
  isActive: Joi.boolean(),
  priority: Joi.number().integer().min(0).max(100).messages({
    'number.max': 'Priority must be between 0 and 100',
  }),
  triggers: Joi.array().items(ruleTriggerSchema).min(1).custom(uniqueIds('triggerId')).messages({
    'array.unique': 'Duplicate trigger IDs are not allowed',
  }),
  actions: Joi.array().items(ruleActionSchema).min(1).custom(uniqueIds('actionId')).messages({
    'array.unique': 'Duplicate action IDs are not allowed',
  }),
}).min(1); // At least one field required

module.exports = {
  createRuleSchema,
  updateRuleSchema,
  ruleTriggerSchema,
  ruleActionSchema,
};

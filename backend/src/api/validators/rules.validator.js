const Joi = require('joi');

const LOGICAL_OPERATORS = ['AND', 'OR'];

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

const ruleActionSchema = Joi.object({
  actionId: Joi.string().uuid().required().messages({
    'any.required': 'Action ID is required',
    'string.guid': 'Action ID must be a valid UUID',
  }),
  executionOrder: Joi.number().integer().min(0).default(0),
  actionConfig: Joi.object().default({}),
});

function uniqueIds(idField) {
  return (value, helpers) => {
    const ids = value.map((item) => item[idField]);
    if (new Set(ids).size !== ids.length) {
      return helpers.error('array.unique', { field: idField });
    }
    return value;
  };
}

const createRuleSchema = Joi.object({
  ruleName: Joi.string().trim().min(3).max(150).required().messages({
    'string.min': 'Rule name must be at least 3 characters',
    'string.max': 'Rule name must be at most 150 characters',
    'any.required': 'Rule name is required',
  }),

  description: Joi.string().trim().max(1000).allow('', null).optional(),

  isActive: Joi.boolean().default(true),

  priority: Joi.number().integer().min(0).max(5).default(0).messages({
    'number.max': 'Priority must be between 0 and 5',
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

const updateRuleSchema = Joi.object({
  ruleName: Joi.string().trim().min(3).max(150),
  description: Joi.string().trim().max(1000).allow('', null),
  isActive: Joi.boolean(),
  priority: Joi.number().integer().min(0).max(5).messages({
    'number.max': 'Priority must be between 0 and 5',
  }),
  triggers: Joi.array().items(ruleTriggerSchema).min(1).custom(uniqueIds('triggerId')).messages({
    'array.unique': 'Duplicate trigger IDs are not allowed',
  }),
  actions: Joi.array().items(ruleActionSchema).min(1).custom(uniqueIds('actionId')).messages({
    'array.unique': 'Duplicate action IDs are not allowed',
  }),
}).min(1);

module.exports = {
  createRuleSchema,
  updateRuleSchema,
  ruleTriggerSchema,
  ruleActionSchema,
};

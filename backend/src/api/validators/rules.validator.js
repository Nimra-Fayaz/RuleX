/**
 * Rules Validation Schemas
 * Joi schemas for validating rule requests
 */

const Joi = require('joi');

/**
 * Schema for creating a new rule
 */
const createRuleSchema = Joi.object({
  name: Joi.string().min(3).max(100).required().messages({
    'string.min': 'Rule name must be at least 3 characters',
    'string.max': 'Rule name must be at most 100 characters',
    'any.required': 'Rule name is required',
  }),

  trigger_service: Joi.string().required().messages({
    'any.required': 'Trigger service is required',
  }),

  trigger_type: Joi.string().required().messages({
    'any.required': 'Trigger type is required',
  }),

  trigger_config: Joi.object().default({}),

  action_service: Joi.string().required().messages({
    'any.required': 'Action service is required',
  }),

  action_type: Joi.string().required().messages({
    'any.required': 'Action type is required',
  }),

  action_config: Joi.object().default({}),

  enabled: Joi.boolean().default(true),
});

/**
 * Schema for updating a rule
 */
const updateRuleSchema = Joi.object({
  name: Joi.string().min(3).max(100),
  trigger_config: Joi.object(),
  action_config: Joi.object(),
  enabled: Joi.boolean(),
}).min(1); // At least one field required

module.exports = {
  createRuleSchema,
  updateRuleSchema,
};

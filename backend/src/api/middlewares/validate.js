/**
 * Validation Middleware
 * Uses Joi for request validation
 */

const { ValidationError } = require('../../utils/errors');

/**
 * Creates validation middleware for a Joi schema
 * @param {object} schema - Joi validation schema
 * @returns {function} Express middleware
 */
const validate = (schema) => (req, _res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false, // Return all errors, not just first
    stripUnknown: true, // Remove unknown fields
  });

  if (error) {
    const details = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message,
    }));
    throw new ValidationError('Validation failed', details);
  }

  // Replace body with validated/sanitized values
  req.body = value;
  next();
};

module.exports = validate;

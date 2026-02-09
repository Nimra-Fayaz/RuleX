/**
 * Services Controller
 * Handles HTTP requests for services
 */

const asyncHandler = require('../../utils/asyncHandler');
// const serviceRegistry = require('../../core/serviceRegistry');

/**
 * Get all available services
 * GET /api/services
 */
exports.getAll = asyncHandler(async (_req, res) => {
  // TODO: Get from service registry
  res.json({ data: [], message: 'Not implemented yet' });
});

/**
 * Get service by ID
 * GET /api/services/:id
 */
exports.getById = asyncHandler(async (req, res) => {
  // TODO: Get from service registry
  res.json({ data: null, id: req.params.id, message: 'Not implemented yet' });
});

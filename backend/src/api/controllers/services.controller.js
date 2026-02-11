/**
 * Services Controller
 * Handles HTTP requests for services
 */

const asyncHandler = require('../../utils/asyncHandler');
const serviceRegistry = require('../../core/serviceRegistry');
const { NotFoundError } = require('../../utils/errors');

/**
 * Get all available services
 * GET /api/services
 */
exports.getAll = asyncHandler(async (_req, res) => {
  const services = serviceRegistry.getAllServicesForAPI();

  res.json({
    success: true,
    data: services,
    count: services.length,
  });
});

/**
 * Get service by ID
 * GET /api/services/:id
 */
exports.getById = asyncHandler(async (req, res) => {
  const service = serviceRegistry.getService(req.params.id);

  if (!service) {
    throw new NotFoundError(`Service '${req.params.id}' not found`);
  }

  res.json({
    success: true,
    data: {
      id: service.id,
      name: service.name,
      description: service.description,
      serviceType: service.serviceType,
      protocol: service.protocol,
      triggers: service.triggers || [],
      actions: service.actions || [],
    },
  });
});

/**
 * Get all triggers from all services
 * GET /api/services/triggers
 */
exports.getAllTriggers = asyncHandler(async (_req, res) => {
  const triggers = serviceRegistry.getAllTriggers();

  res.json({
    success: true,
    data: triggers,
    count: triggers.length,
  });
});

/**
 * Get all actions from all services
 * GET /api/services/actions
 */
exports.getAllActions = asyncHandler(async (_req, res) => {
  const actions = serviceRegistry.getAllActions();

  res.json({
    success: true,
    data: actions,
    count: actions.length,
  });
});

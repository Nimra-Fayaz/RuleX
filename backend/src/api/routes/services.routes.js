/**
 * Services Routes
 * /api/services
 */

const router = require('express').Router();
const servicesController = require('../controllers/services.controller');

// GET /api/services - List all available services
router.get('/', servicesController.getAll);

// GET /api/services/triggers - Get all triggers from all services
router.get('/triggers', servicesController.getAllTriggers);

// GET /api/services/actions - Get all actions from all services
router.get('/actions', servicesController.getAllActions);

// GET /api/services/:id - Get single service details (must be after /triggers and /actions)
router.get('/:id', servicesController.getById);

module.exports = router;

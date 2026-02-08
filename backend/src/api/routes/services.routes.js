/**
 * Services Routes
 * /api/services
 */

const router = require('express').Router();
const servicesController = require('../controllers/services.controller');

// GET /api/services - List all available services
router.get('/', servicesController.getAll);

// GET /api/services/:id - Get single service details
router.get('/:id', servicesController.getById);

module.exports = router;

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

// GET /api/services/slack/channels - List Slack workspace channels
router.get('/slack/channels', servicesController.getSlackChannels);

// GET /api/services/discord/channels - List Discord server channels
router.get('/discord/channels', servicesController.getDiscordChannels);

// GET /api/services/:id - Get single service details (must be last - catches :id param)
router.get('/:id', servicesController.getById);

module.exports = router;

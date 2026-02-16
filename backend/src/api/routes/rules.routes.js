/**
 * Rules Routes
 * /api/rules
 */

const router = require('express').Router();
const rulesController = require('../controllers/rules.controller');
const validate = require('../middlewares/validate');
const { createRuleSchema, updateRuleSchema } = require('../validators/rules.validator');

// GET /api/rules - List all rules
router.get('/', rulesController.getAll);

// GET /api/rules/stats - Get rule statistics
router.get('/stats', rulesController.getStats);

// GET /api/rules/executions - Get all recent executions
router.get('/executions', rulesController.getExecutions);

// GET /api/rules/executions/failures - Get recent failed executions
router.get('/executions/failures', rulesController.getRecentFailures);

// GET /api/rules/:id - Get single rule
router.get('/:id', rulesController.getById);

// GET /api/rules/:id/executions - Get executions for a specific rule
router.get('/:id/executions', rulesController.getRuleExecutions);

// GET /api/rules/:id/executions/stats - Get execution stats for a rule
router.get('/:id/executions/stats', rulesController.getRuleExecutionStats);

// POST /api/rules - Create new rule
router.post('/', validate(createRuleSchema), rulesController.create);

// PUT /api/rules/:id - Update rule
router.put('/:id', validate(updateRuleSchema), rulesController.update);

// DELETE /api/rules/:id - Delete rule
router.delete('/:id', rulesController.delete);

// PATCH /api/rules/:id/toggle - Toggle rule enabled/disabled
router.patch('/:id/toggle', rulesController.toggle);

// POST /api/rules/:id/execute - Execute rule immediately (testing)
router.post('/:id/execute', rulesController.execute);

// POST /api/rules/:id/test - Dry run (gathers ingredients, no actions)
router.post('/:id/test', rulesController.test);

module.exports = router;

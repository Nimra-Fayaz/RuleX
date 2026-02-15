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

// GET /api/rules/:id - Get single rule
router.get('/:id', rulesController.getById);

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

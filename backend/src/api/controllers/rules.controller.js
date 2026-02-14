/**
 * Rules Controller
 * Handles HTTP requests for rules.
 * Delegates all business logic to the rules service layer.
 */

const asyncHandler = require('../../utils/asyncHandler');
const rulesService = require('../../services/rules.service');

/**
 * Get all rules
 * GET /api/rules
 *
 * Query params:
 *   isActive     - "true" | "false"  (filter by status)
 *   search       - free-text search on ruleName / description
 *   priority     - exact priority match
 *   triggerType  - SCHEDULED | EVENT | CONDITION
 *   page         - page number (default 1)
 *   limit        - items per page (default 20, max 100)
 *   sortBy       - createdAt | updatedAt | ruleName | priority
 *   sortOrder    - asc | desc (default desc)
 */
exports.getAll = asyncHandler(async (req, res) => {
  const result = await rulesService.listRules(req.query);

  res.json({
    success: true,
    data: result.data,
    count: result.data.length,
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
  });
});

/**
 * Get rule by ID
 * GET /api/rules/:id
 */
exports.getById = asyncHandler(async (req, res) => {
  const rule = await rulesService.getRuleById(req.params.id);

  res.json({
    success: true,
    data: rule,
  });
});

/**
 * Create new rule
 * POST /api/rules
 */
exports.create = asyncHandler(async (req, res) => {
  const rule = await rulesService.createRule(req.body);

  res.status(201).json({
    success: true,
    data: rule,
    message: 'Rule created successfully',
  });
});

/**
 * Update rule
 * PUT /api/rules/:id
 */
exports.update = asyncHandler(async (req, res) => {
  const rule = await rulesService.updateRule(req.params.id, req.body);

  res.json({
    success: true,
    data: rule,
    message: 'Rule updated successfully',
  });
});

/**
 * Delete rule
 * DELETE /api/rules/:id
 */
exports.delete = asyncHandler(async (req, res) => {
  await rulesService.deleteRule(req.params.id);

  res.status(204).send();
});

/**
 * Toggle rule enabled/disabled
 * PATCH /api/rules/:id/toggle
 */
exports.toggle = asyncHandler(async (req, res) => {
  const rule = await rulesService.toggleRule(req.params.id);

  res.json({
    success: true,
    data: rule,
    message: `Rule ${rule.isActive ? 'enabled' : 'disabled'} successfully`,
  });
});

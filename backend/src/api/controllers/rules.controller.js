const asyncHandler = require('../../utils/asyncHandler');
const rulesService = require('../../services/rules.service');
const ruleExecutor = require('../../core/ruleExecutor');
const ruleLogRepository = require('../../repositories/ruleLog.repository');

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

exports.getById = asyncHandler(async (req, res) => {
  const rule = await rulesService.getRuleById(req.params.id);

  res.json({
    success: true,
    data: rule,
  });
});

exports.create = asyncHandler(async (req, res) => {
  const rule = await rulesService.createRule(req.body);

  res.status(201).json({
    success: true,
    data: rule,
    message: 'Rule created successfully',
  });
});

exports.update = asyncHandler(async (req, res) => {
  const rule = await rulesService.updateRule(req.params.id, req.body);

  res.json({
    success: true,
    data: rule,
    message: 'Rule updated successfully',
  });
});

exports.delete = asyncHandler(async (req, res) => {
  await rulesService.deleteRule(req.params.id);

  res.status(204).send();
});

exports.toggle = asyncHandler(async (req, res) => {
  const rule = await rulesService.toggleRule(req.params.id);

  res.json({
    success: true,
    data: rule,
    message: `Rule ${rule.isActive ? 'enabled' : 'disabled'} successfully`,
  });
});

exports.execute = asyncHandler(async (req, res) => {
  const result = await ruleExecutor.executeRule(req.params.id);

  res.json({
    success: true,
    data: result,
  });
});

exports.test = asyncHandler(async (req, res) => {
  const result = await ruleExecutor.testRule(req.params.id);

  res.json({
    success: true,
    data: result,
  });
});

exports.getStats = asyncHandler(async (req, res) => {
  const stats = await rulesService.getStats();

  res.json({
    success: true,
    data: stats,
  });
});

/**
 * Get all recent rule executions
 * GET /api/rules/executions
 */
exports.getExecutions = asyncHandler(async (req, res) => {
  const { limit = 100, status } = req.query;
  const parsedLimit = Math.min(parseInt(limit, 10) || 100, 500);

  const executions = await ruleLogRepository.findRecent(parsedLimit, status || null);

  res.json({
    success: true,
    data: executions,
    count: executions.length,
  });
});

/**
 * Get executions for a specific rule
 * GET /api/rules/:id/executions
 */
exports.getRuleExecutions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 50 } = req.query;
  const parsedLimit = Math.min(parseInt(limit, 10) || 50, 200);

  const executions = await ruleLogRepository.findByRuleId(id, parsedLimit);

  res.json({
    success: true,
    data: executions,
    count: executions.length,
  });
});

/**
 * Get execution statistics for a rule
 * GET /api/rules/:id/executions/stats
 */
exports.getRuleExecutionStats = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { days = 7 } = req.query;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days, 10));

  const stats = await ruleLogRepository.getStats(id, startDate);

  res.json({
    success: true,
    data: stats,
  });
});

/**
 * Get recent failed executions
 * GET /api/rules/executions/failures
 */
exports.getRecentFailures = asyncHandler(async (req, res) => {
  const { limit = 20 } = req.query;
  const parsedLimit = Math.min(parseInt(limit, 10) || 20, 100);

  const failures = await ruleLogRepository.findRecentFailures(parsedLimit);

  res.json({
    success: true,
    data: failures,
    count: failures.length,
  });
});

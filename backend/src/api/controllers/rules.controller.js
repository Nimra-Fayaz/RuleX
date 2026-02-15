const asyncHandler = require('../../utils/asyncHandler');
const rulesService = require('../../services/rules.service');
const ruleExecutor = require('../../core/ruleExecutor');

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

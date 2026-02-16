/**
 * Rule Log Repository
 * Handles database operations for rule execution logs
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const {
  NotFoundError,
  handleRepositoryError,
} = require('../utils/errors');
const { emitNewExecution } = require('../websocket');

class RuleLogRepository {
  /**
   * Create execution log
   * @param {Object} data - Execution log data
   * @param {string} data.ruleId - Rule UUID
   * @param {string} data.status - SUCCESS, FAILED, or PENDING
   * @param {Object} data.triggerData - Data from the trigger
   * @param {Object} data.actionResults - Results from actions
   * @param {string} data.errorMessage - Error message if failed
   * @param {number} data.executionTimeMs - Execution time in milliseconds
   * @returns {Promise<Object>}
   */
  async create(data) {
    const prisma = getPrismaClient();
    try {
      const execution = await prisma.ruleExecution.create({
        data: {
          ruleId: data.ruleId,
          status: data.status,
          triggerData: data.triggerData || null,
          actionResults: data.actionResults || null,
          errorMessage: data.errorMessage || null,
          executionTimeMs: data.executionTimeMs || null,
        },
        include: {
          rule: {
            select: {
              id: true,
              ruleName: true,
              isActive: true,
            },
          },
        },
      });

      logger.info(
        {
          executionId: execution.id,
          ruleId: data.ruleId,
          status: data.status,
        },
        'Rule execution logged'
      );

      // Emit WebSocket event for real-time updates
      emitNewExecution(execution);

      return execution;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'create', ruleId: data.ruleId });
    }
  }

  /**
   * Find logs by rule ID
   * @param {string} ruleId - Rule UUID
   * @param {number} limit - Maximum number of logs to return
   * @returns {Promise<Array>}
   */
  async findByRuleId(ruleId, limit = 50) {
    const prisma = getPrismaClient();
    try {
      const logs = await prisma.ruleExecution.findMany({
        where: { ruleId },
        orderBy: { executedAt: 'desc' },
        take: limit,
        include: {
          rule: {
            select: {
              id: true,
              ruleName: true,
              isActive: true,
            },
          },
        },
      });

      return logs;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByRuleId', ruleId });
    }
  }

  /**
   * Find recent logs across all rules
   * @param {number} limit - Maximum number of logs to return
   * @param {string} status - Filter by status (optional)
   * @returns {Promise<Array>}
   */
  async findRecent(limit = 100, status = null) {
    const prisma = getPrismaClient();
    try {
      const logs = await prisma.ruleExecution.findMany({
        where: status ? { status } : {},
        orderBy: { executedAt: 'desc' },
        take: limit,
        include: {
          rule: {
            select: {
              id: true,
              ruleName: true,
              isActive: true,
            },
          },
        },
      });

      return logs;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findRecent', limit, status });
    }
  }

  /**
   * Get execution statistics for a rule
   * @param {string} ruleId - Rule UUID
   * @param {Date} startDate - Start date for stats (optional)
   * @returns {Promise<Object>}
   */
  async getStats(ruleId, startDate = null) {
    const prisma = getPrismaClient();
    try {
      const where = {
        ruleId,
        ...(startDate && { executedAt: { gte: startDate } }),
      };

      const [total, successful, failed, pending, avgExecutionTime] =
        await Promise.all([
          // Total executions
          prisma.ruleExecution.count({ where }),

          // Successful executions
          prisma.ruleExecution.count({
            where: { ...where, status: 'SUCCESS' },
          }),

          // Failed executions
          prisma.ruleExecution.count({
            where: { ...where, status: 'FAILED' },
          }),

          // Pending executions
          prisma.ruleExecution.count({
            where: { ...where, status: 'PENDING' },
          }),

          // Average execution time
          prisma.ruleExecution.aggregate({
            where: {
              ...where,
              executionTimeMs: { not: null },
            },
            _avg: {
              executionTimeMs: true,
            },
          }),
        ]);

      return {
        total,
        successful,
        failed,
        pending,
        successRate: total > 0 ? ((successful / total) * 100).toFixed(2) : 0,
        avgExecutionTimeMs: avgExecutionTime._avg.executionTimeMs || 0,
      };
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'getStats', ruleId });
    }
  }

  /**
   * Get recent failed executions for monitoring
   * @param {number} limit - Maximum number of logs to return
   * @returns {Promise<Array>}
   */
  async findRecentFailures(limit = 20) {
    const prisma = getPrismaClient();
    try {
      const logs = await prisma.ruleExecution.findMany({
        where: { status: 'FAILED' },
        orderBy: { executedAt: 'desc' },
        take: limit,
        include: {
          rule: {
            select: {
              id: true,
              ruleName: true,
              isActive: true,
            },
          },
        },
      });

      return logs;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findRecentFailures', limit });
    }
  }

  /**
   * Delete old execution logs (cleanup)
   * @param {Date} beforeDate - Delete logs before this date
   * @returns {Promise<number>} Number of deleted logs
   */
  async deleteOldLogs(beforeDate) {
    const prisma = getPrismaClient();
    try {
      const result = await prisma.ruleExecution.deleteMany({
        where: {
          executedAt: {
            lt: beforeDate,
          },
        },
      });

      logger.info(
        { count: result.count, beforeDate },
        'Old execution logs deleted'
      );

      return result.count;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'deleteOldLogs', beforeDate });
    }
  }
}

module.exports = new RuleLogRepository();

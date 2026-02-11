/**
 * Rule Repository
 * Handles database operations for rules
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');

class RuleRepository {
  /**
   * Find all rules with their triggers and actions
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive rules
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
    try {
      const rules = await prisma.rule.findMany({
        where: includeInactive ? {} : { isActive: true },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { triggerOrder: 'asc' },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { executionOrder: 'asc' },
          },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      });

      return rules;
    } catch (error) {
      logger.error({ error }, 'Error finding all rules');
      throw error;
    }
  }

  /**
   * Find rule by ID with full details
   * @param {string} id - Rule UUID
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    try {
      const rule = await prisma.rule.findUnique({
        where: { id },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { triggerOrder: 'asc' },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { executionOrder: 'asc' },
          },
          executions: {
            orderBy: { executedAt: 'desc' },
            take: 10, // Last 10 executions
          },
        },
      });

      return rule;
    } catch (error) {
      logger.error({ error, ruleId: id }, 'Error finding rule by ID');
      throw error;
    }
  }

  /**
   * Find all enabled/active rules
   * Used by rule engine to load active rules
   * @returns {Promise<Array>}
   */
  async findEnabled() {
    try {
      const rules = await prisma.rule.findMany({
        where: { isActive: true },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { triggerOrder: 'asc' },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { executionOrder: 'asc' },
          },
        },
        orderBy: { priority: 'desc' },
      });

      return rules;
    } catch (error) {
      logger.error({ error }, 'Error finding enabled rules');
      throw error;
    }
  }

  /**
   * Create a new rule with triggers and actions
   * @param {Object} data - Rule data
   * @param {string} data.ruleName - Rule name
   * @param {string} data.description - Rule description
   * @param {boolean} data.isActive - Is rule active
   * @param {number} data.priority - Rule priority
   * @param {string} data.createdBy - Creator name
   * @param {Array} data.triggers - Array of trigger configs
   * @param {Array} data.actions - Array of action configs
   * @returns {Promise<Object>}
   */
  async create(data) {
    try {
      const { triggers, actions, ...ruleData } = data;

      // Create rule with nested triggers and actions
      const rule = await prisma.rule.create({
        data: {
          ...ruleData,
          triggers: {
            create: triggers.map((t) => ({
              triggerId: t.triggerId,
              logicalOperator: t.logicalOperator || 'AND',
              triggerOrder: t.triggerOrder || 0,
              triggerConfig: t.triggerConfig || {},
            })),
          },
          actions: {
            create: actions.map((a) => ({
              actionId: a.actionId,
              executionOrder: a.executionOrder || 0,
              actionConfig: a.actionConfig || {},
            })),
          },
        },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
          },
        },
      });

      logger.info({ ruleId: rule.id, ruleName: rule.ruleName }, 'Rule created');
      return rule;
    } catch (error) {
      logger.error({ error, data }, 'Error creating rule');
      throw error;
    }
  }

  /**
   * Update a rule
   * @param {string} id - Rule UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    try {
      const { triggers, actions, ...ruleData } = data;

      // If triggers or actions are being updated, use a transaction
      if (triggers || actions) {
        const rule = await prisma.$transaction(async (tx) => {
          // Delete existing triggers and actions if provided
          if (triggers) {
            await tx.ruleTrigger.deleteMany({
              where: { ruleId: id },
            });
          }

          if (actions) {
            await tx.ruleAction.deleteMany({
              where: { ruleId: id },
            });
          }

          // Update rule with new triggers and actions
          return await tx.rule.update({
            where: { id },
            data: {
              ...ruleData,
              ...(triggers && {
                triggers: {
                  create: triggers.map((t) => ({
                    triggerId: t.triggerId,
                    logicalOperator: t.logicalOperator || 'AND',
                    triggerOrder: t.triggerOrder || 0,
                    triggerConfig: t.triggerConfig || {},
                  })),
                },
              }),
              ...(actions && {
                actions: {
                  create: actions.map((a) => ({
                    actionId: a.actionId,
                    executionOrder: a.executionOrder || 0,
                    actionConfig: a.actionConfig || {},
                  })),
                },
              }),
            },
            include: {
              triggers: {
                include: {
                  trigger: {
                    include: {
                      service: true,
                    },
                  },
                },
              },
              actions: {
                include: {
                  action: {
                    include: {
                      service: true,
                    },
                  },
                },
              },
            },
          });
        });

        logger.info({ ruleId: id }, 'Rule updated with triggers/actions');
        return rule;
      } else {
        // Simple update without triggers/actions
        const rule = await prisma.rule.update({
          where: { id },
          data: ruleData,
          include: {
            triggers: {
              include: {
                trigger: {
                  include: {
                    service: true,
                  },
                },
              },
            },
            actions: {
              include: {
                action: {
                  include: {
                    service: true,
                  },
                },
              },
            },
          },
        });

        logger.info({ ruleId: id }, 'Rule updated');
        return rule;
      }
    } catch (error) {
      logger.error({ error, ruleId: id }, 'Error updating rule');
      throw error;
    }
  }

  /**
   * Delete a rule (cascades to triggers and actions)
   * @param {string} id - Rule UUID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    try {
      const rule = await prisma.rule.delete({
        where: { id },
      });

      logger.info({ ruleId: id }, 'Rule deleted');
      return rule;
    } catch (error) {
      logger.error({ error, ruleId: id }, 'Error deleting rule');
      throw error;
    }
  }

  /**
   * Toggle rule enabled/disabled status
   * @param {string} id - Rule UUID
   * @returns {Promise<Object>}
   */
  async toggleEnabled(id) {
    try {
      // First get current status
      const currentRule = await prisma.rule.findUnique({
        where: { id },
        select: { isActive: true },
      });

      if (!currentRule) {
        return null;
      }

      // Toggle the status
      const rule = await prisma.rule.update({
        where: { id },
        data: { isActive: !currentRule.isActive },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
          },
        },
      });

      logger.info(
        { ruleId: id, isActive: rule.isActive },
        'Rule status toggled'
      );
      return rule;
    } catch (error) {
      logger.error({ error, ruleId: id }, 'Error toggling rule status');
      throw error;
    }
  }

  /**
   * Find rules by trigger type
   * Useful for rule engine to filter rules by trigger
   * @param {string} triggerType - SCHEDULED, EVENT, or CONDITION
   * @returns {Promise<Array>}
   */
  async findByTriggerType(triggerType) {
    try {
      const rules = await prisma.rule.findMany({
        where: {
          isActive: true,
          triggers: {
            some: {
              trigger: {
                triggerType,
                isActive: true,
              },
            },
          },
        },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { triggerOrder: 'asc' },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
            orderBy: { executionOrder: 'asc' },
          },
        },
        orderBy: { priority: 'desc' },
      });

      return rules;
    } catch (error) {
      logger.error({ error, triggerType }, 'Error finding rules by trigger type');
      throw error;
    }
  }

  /**
   * Find rules by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    try {
      const rules = await prisma.rule.findMany({
        where: {
          OR: [
            {
              triggers: {
                some: {
                  trigger: {
                    serviceId,
                  },
                },
              },
            },
            {
              actions: {
                some: {
                  action: {
                    serviceId,
                  },
                },
              },
            },
          ],
        },
        include: {
          triggers: {
            include: {
              trigger: {
                include: {
                  service: true,
                },
              },
            },
          },
          actions: {
            include: {
              action: {
                include: {
                  service: true,
                },
              },
            },
          },
        },
      });

      return rules;
    } catch (error) {
      logger.error({ error, serviceId }, 'Error finding rules by service');
      throw error;
    }
  }
}

module.exports = new RuleRepository();

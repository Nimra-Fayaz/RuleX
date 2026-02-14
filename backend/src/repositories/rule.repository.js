/**
 * Rule Repository
 * Handles database operations for rules with validation
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const { NotFoundError, ValidationError, handleRepositoryError } = require('../utils/errors');

class RuleRepository {
  /**
   * Validate that triggers exist in database
   * @private
   * @param {Array} triggers - Array of trigger objects with triggerId
   * @throws {ValidationError} If any trigger doesn't exist
   */
  async _validateTriggers(triggers) {
    if (!triggers || triggers.length === 0) {
      throw new ValidationError('At least one trigger is required');
    }

    const prisma = getPrismaClient();
    const triggerIds = triggers.map((t) => t.triggerId);

    // Check for duplicates
    const uniqueIds = new Set(triggerIds);
    if (uniqueIds.size !== triggerIds.length) {
      throw new ValidationError('Duplicate triggers are not allowed');
    }

    // Validate all triggers exist
    const existingTriggers = await prisma.trigger.findMany({
      where: { id: { in: triggerIds } },
      select: { id: true, triggerName: true },
    });

    if (existingTriggers.length !== triggerIds.length) {
      const foundIds = new Set(existingTriggers.map((t) => t.id));
      const missingIds = triggerIds.filter((id) => !foundIds.has(id));
      throw new ValidationError(`Triggers not found: ${missingIds.join(', ')}`);
    }

    return existingTriggers;
  }

  /**
   * Validate that actions exist in database
   * @private
   * @param {Array} actions - Array of action objects with actionId
   * @throws {ValidationError} If any action doesn't exist
   */
  async _validateActions(actions) {
    if (!actions || actions.length === 0) {
      throw new ValidationError('At least one action is required');
    }

    const prisma = getPrismaClient();
    const actionIds = actions.map((a) => a.actionId);

    // Check for duplicates
    const uniqueIds = new Set(actionIds);
    if (uniqueIds.size !== actionIds.length) {
      throw new ValidationError('Duplicate actions are not allowed');
    }

    // Validate all actions exist
    const existingActions = await prisma.action.findMany({
      where: { id: { in: actionIds } },
      select: { id: true, actionName: true },
    });

    if (existingActions.length !== actionIds.length) {
      const foundIds = new Set(existingActions.map((a) => a.id));
      const missingIds = actionIds.filter((id) => !foundIds.has(id));
      throw new ValidationError(`Actions not found: ${missingIds.join(', ')}`);
    }

    return existingActions;
  }

  /**
   * Reusable include clause for triggers and actions with their services
   * @private
   */
  get _fullInclude() {
    return {
      triggers: {
        include: {
          trigger: {
            include: { service: true },
          },
        },
        orderBy: { triggerOrder: 'asc' },
      },
      actions: {
        include: {
          action: {
            include: { service: true },
          },
        },
        orderBy: { executionOrder: 'asc' },
      },
    };
  }

  /**
   * Allowed fields for sorting rules
   * @private
   */
  static ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'ruleName', 'priority'];

  /**
   * Find all rules with filtering, pagination, and sorting
   * @param {Object} options - Query options
   * @param {boolean}  [options.isActive]     - Filter by active status
   * @param {string}   [options.search]       - Search in ruleName / description
   * @param {number}   [options.priority]     - Filter by exact priority
   * @param {string}   [options.triggerType]  - Filter by trigger type (SCHEDULED, EVENT, CONDITION)
   * @param {number}   [options.page=1]       - Page number
   * @param {number}   [options.limit=20]     - Items per page
   * @param {string}   [options.sortBy=createdAt]  - Sort field
   * @param {string}   [options.sortOrder=desc]    - Sort direction (asc/desc)
   * @returns {Promise<{data: Array, total: number, page: number, limit: number}>}
   */
  async findAll(options = {}) {
    const prisma = getPrismaClient();
    try {
      const {
        isActive,
        search,
        priority,
        triggerType,
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = options;

      // Build where clause
      const where = {};

      if (typeof isActive === 'boolean') {
        where.isActive = isActive;
      }

      if (search) {
        where.OR = [
          { ruleName: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      if (typeof priority === 'number') {
        where.priority = priority;
      }

      if (triggerType) {
        where.triggers = {
          some: { trigger: { triggerType } },
        };
      }

      // Validate sort field
      const safeSortBy = RuleRepository.ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
      const safeOrder = sortOrder === 'asc' ? 'asc' : 'desc';

      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        prisma.rule.findMany({
          where,
          include: this._fullInclude,
          orderBy: { [safeSortBy]: safeOrder },
          skip,
          take: limit,
        }),
        prisma.rule.count({ where }),
      ]);

      return { data, total, page, limit };
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findAll' });
    }
  }

  /**
   * Find rule by ID with full details
   * @param {string} id - Rule UUID
   * @returns {Promise<Object|null>}
   * @throws {NotFoundError} If rule doesn't exist
   */
  async findById(id) {
    const prisma = getPrismaClient();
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

      if (!rule) {
        throw new NotFoundError('Rule', id);
      }

      return rule;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findById', ruleId: id });
    }
  }

  /**
   * Find all enabled/active rules
   * Used by rule engine to load active rules
   * @returns {Promise<Array>}
   */
  async findEnabled() {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, { method: 'findEnabled' });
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
   * @throws {ValidationError} If triggers or actions don't exist
   */
  async create(data) {
    const prisma = getPrismaClient();
    try {
      const { triggers, actions, ...ruleData } = data;

      // Validate triggers and actions exist before creating
      await this._validateTriggers(triggers);
      await this._validateActions(actions);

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
      handleRepositoryError(error, logger, {
        method: 'create',
        ruleName: data.ruleName,
      });
    }
  }

  /**
   * Update a rule
   * @param {string} id - Rule UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If rule doesn't exist
   * @throws {ValidationError} If triggers or actions don't exist
   */
  async update(id, data) {
    const prisma = getPrismaClient();
    try {
      const { triggers, actions, ...ruleData } = data;

      // Validate triggers and actions if they're being updated
      if (triggers) {
        await this._validateTriggers(triggers);
      }
      if (actions) {
        await this._validateActions(actions);
      }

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
      handleRepositoryError(error, logger, { method: 'update', ruleId: id });
    }
  }

  /**
   * Delete a rule (cascades to triggers and actions)
   * @param {string} id - Rule UUID
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If rule doesn't exist
   */
  async delete(id) {
    const prisma = getPrismaClient();
    try {
      const rule = await prisma.rule.delete({
        where: { id },
      });

      logger.info({ ruleId: id }, 'Rule deleted');
      return rule;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'delete', ruleId: id });
    }
  }

  /**
   * Toggle rule enabled/disabled status
   * @param {string} id - Rule UUID
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If rule doesn't exist
   */
  async toggleEnabled(id) {
    const prisma = getPrismaClient();
    try {
      // First get current status
      const currentRule = await prisma.rule.findUnique({
        where: { id },
        select: { isActive: true },
      });

      if (!currentRule) {
        throw new NotFoundError('Rule', id);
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

      logger.info({ ruleId: id, isActive: rule.isActive }, 'Rule status toggled');
      return rule;
    } catch (error) {
      handleRepositoryError(error, logger, {
        method: 'toggleEnabled',
        ruleId: id,
      });
    }
  }

  /**
   * Find rules by trigger type
   * Useful for rule engine to filter rules by trigger
   * @param {string} triggerType - SCHEDULED, EVENT, or CONDITION
   * @returns {Promise<Array>}
   */
  async findByTriggerType(triggerType) {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, {
        method: 'findByTriggerType',
        triggerType,
      });
    }
  }

  /**
   * Find rules by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, {
        method: 'findByService',
        serviceId,
      });
    }
  }
}

module.exports = new RuleRepository();

/**
 * Trigger Repository
 * Handles database operations for triggers
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const {
  NotFoundError,
  ConflictError,
  handleRepositoryError,
} = require('../utils/errors');

class TriggerRepository {
  /**
   * Find all triggers
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive triggers
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
    const prisma = getPrismaClient();
    try {
      const triggers = await prisma.trigger.findMany({
        where: includeInactive ? {} : { isActive: true },
        include: {
          service: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return triggers;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findAll' });
    }
  }

  /**
   * Find trigger by ID
   * @param {string} id - Trigger UUID
   * @returns {Promise<Object|null>}
   * @throws {NotFoundError} If trigger doesn't exist
   */
  async findById(id) {
    const prisma = getPrismaClient();
    try {
      const trigger = await prisma.trigger.findUnique({
        where: { id },
        include: {
          service: true,
        },
      });

      if (!trigger) {
        throw new NotFoundError('Trigger', id);
      }

      return trigger;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findById', triggerId: id });
    }
  }

  /**
   * Find triggers by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    const prisma = getPrismaClient();
    try {
      const triggers = await prisma.trigger.findMany({
        where: { serviceId, isActive: true },
        include: {
          service: true,
        },
      });

      return triggers;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByService', serviceId });
    }
  }

  /**
   * Find triggers by type
   * @param {string} triggerType - Trigger type (SCHEDULED, EVENT, CONDITION)
   * @returns {Promise<Array>}
   */
  async findByType(triggerType) {
    const prisma = getPrismaClient();
    try {
      const triggers = await prisma.trigger.findMany({
        where: { triggerType, isActive: true },
        include: {
          service: true,
        },
      });

      return triggers;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByType', triggerType });
    }
  }

  /**
   * Create a new trigger
   * @param {Object} data - Trigger data
   * @returns {Promise<Object>}
   * @throws {ConflictError} If trigger name already exists
   */
  async create(data) {
    const prisma = getPrismaClient();
    try {
      const trigger = await prisma.trigger.create({
        data,
        include: {
          service: true,
        },
      });

      logger.info({ triggerId: trigger.id, triggerName: trigger.triggerName }, 'Trigger created');
      return trigger;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'create', triggerName: data.triggerName });
    }
  }

  /**
   * Update a trigger
   * @param {string} id - Trigger UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If trigger doesn't exist
   * @throws {ConflictError} If trigger name already exists
   */
  async update(id, data) {
    const prisma = getPrismaClient();
    try {
      const trigger = await prisma.trigger.update({
        where: { id },
        data,
        include: {
          service: true,
        },
      });

      logger.info({ triggerId: id }, 'Trigger updated');
      return trigger;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'update', triggerId: id });
    }
  }

  /**
   * Delete a trigger
   * @param {string} id - Trigger UUID
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If trigger doesn't exist
   */
  async delete(id) {
    const prisma = getPrismaClient();
    try {
      const trigger = await prisma.trigger.delete({
        where: { id },
      });

      logger.info({ triggerId: id }, 'Trigger deleted');
      return trigger;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'delete', triggerId: id });
    }
  }
}

module.exports = new TriggerRepository();


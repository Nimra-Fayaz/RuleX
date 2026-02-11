/**
 * Trigger Repository
 * Handles database operations for triggers
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');

class TriggerRepository {
  /**
   * Find all triggers
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive triggers
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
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
      logger.error({ error }, 'Error finding all triggers');
      throw error;
    }
  }

  /**
   * Find trigger by ID
   * @param {string} id - Trigger UUID
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    try {
      const trigger = await prisma.trigger.findUnique({
        where: { id },
        include: {
          service: true,
        },
      });

      return trigger;
    } catch (error) {
      logger.error({ error, triggerId: id }, 'Error finding trigger by ID');
      throw error;
    }
  }

  /**
   * Find triggers by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    try {
      const triggers = await prisma.trigger.findMany({
        where: { serviceId, isActive: true },
        include: {
          service: true,
        },
      });

      return triggers;
    } catch (error) {
      logger.error({ error, serviceId }, 'Error finding triggers by service');
      throw error;
    }
  }

  /**
   * Find triggers by type
   * @param {string} triggerType - Trigger type (SCHEDULED, EVENT, CONDITION)
   * @returns {Promise<Array>}
   */
  async findByType(triggerType) {
    try {
      const triggers = await prisma.trigger.findMany({
        where: { triggerType, isActive: true },
        include: {
          service: true,
        },
      });

      return triggers;
    } catch (error) {
      logger.error({ error, triggerType }, 'Error finding triggers by type');
      throw error;
    }
  }

  /**
   * Create a new trigger
   * @param {Object} data - Trigger data
   * @returns {Promise<Object>}
   */
  async create(data) {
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
      logger.error({ error, data }, 'Error creating trigger');
      throw error;
    }
  }

  /**
   * Update a trigger
   * @param {string} id - Trigger UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   */
  async update(id, data) {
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
      logger.error({ error, triggerId: id }, 'Error updating trigger');
      throw error;
    }
  }

  /**
   * Delete a trigger
   * @param {string} id - Trigger UUID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    try {
      const trigger = await prisma.trigger.delete({
        where: { id },
      });

      logger.info({ triggerId: id }, 'Trigger deleted');
      return trigger;
    } catch (error) {
      logger.error({ error, triggerId: id }, 'Error deleting trigger');
      throw error;
    }
  }
}

module.exports = new TriggerRepository();


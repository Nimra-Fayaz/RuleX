/**
 * Action Repository
 * Handles database operations for actions
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');

class ActionRepository {
  /**
   * Find all actions
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive actions
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
    try {
      const actions = await prisma.action.findMany({
        where: includeInactive ? {} : { isActive: true },
        include: {
          service: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return actions;
    } catch (error) {
      logger.error({ error }, 'Error finding all actions');
      throw error;
    }
  }

  /**
   * Find action by ID
   * @param {string} id - Action UUID
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    try {
      const action = await prisma.action.findUnique({
        where: { id },
        include: {
          service: true,
        },
      });

      return action;
    } catch (error) {
      logger.error({ error, actionId: id }, 'Error finding action by ID');
      throw error;
    }
  }

  /**
   * Find actions by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    try {
      const actions = await prisma.action.findMany({
        where: { serviceId, isActive: true },
        include: {
          service: true,
        },
      });

      return actions;
    } catch (error) {
      logger.error({ error, serviceId }, 'Error finding actions by service');
      throw error;
    }
  }

  /**
   * Find actions by type
   * @param {string} actionType - Action type (COMMAND, QUERY, WRITE)
   * @returns {Promise<Array>}
   */
  async findByType(actionType) {
    try {
      const actions = await prisma.action.findMany({
        where: { actionType, isActive: true },
        include: {
          service: true,
        },
      });

      return actions;
    } catch (error) {
      logger.error({ error, actionType }, 'Error finding actions by type');
      throw error;
    }
  }

  /**
   * Create a new action
   * @param {Object} data - Action data
   * @returns {Promise<Object>}
   */
  async create(data) {
    try {
      const action = await prisma.action.create({
        data,
        include: {
          service: true,
        },
      });

      logger.info({ actionId: action.id, actionName: action.actionName }, 'Action created');
      return action;
    } catch (error) {
      logger.error({ error, data }, 'Error creating action');
      throw error;
    }
  }

  /**
   * Update an action
   * @param {string} id - Action UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    try {
      const action = await prisma.action.update({
        where: { id },
        data,
        include: {
          service: true,
        },
      });

      logger.info({ actionId: id }, 'Action updated');
      return action;
    } catch (error) {
      logger.error({ error, actionId: id }, 'Error updating action');
      throw error;
    }
  }

  /**
   * Delete an action
   * @param {string} id - Action UUID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    try {
      const action = await prisma.action.delete({
        where: { id },
      });

      logger.info({ actionId: id }, 'Action deleted');
      return action;
    } catch (error) {
      logger.error({ error, actionId: id }, 'Error deleting action');
      throw error;
    }
  }
}

module.exports = new ActionRepository();


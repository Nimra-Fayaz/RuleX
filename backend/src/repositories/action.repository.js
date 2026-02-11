/**
 * Action Repository
 * Handles database operations for actions
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const {
  NotFoundError,
  ConflictError,
  handleRepositoryError,
} = require('../utils/errors');

class ActionRepository {
  /**
   * Find all actions
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive actions
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, { method: 'findAll' });
    }
  }

  /**
   * Find action by ID
   * @param {string} id - Action UUID
   * @returns {Promise<Object|null>}
   * @throws {NotFoundError} If action doesn't exist
   */
  async findById(id) {
    const prisma = getPrismaClient();
    try {
      const action = await prisma.action.findUnique({
        where: { id },
        include: {
          service: true,
        },
      });

      if (!action) {
        throw new NotFoundError('Action', id);
      }

      return action;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findById', actionId: id });
    }
  }

  /**
   * Find actions by service
   * @param {string} serviceId - Service UUID
   * @returns {Promise<Array>}
   */
  async findByService(serviceId) {
    const prisma = getPrismaClient();
    try {
      const actions = await prisma.action.findMany({
        where: { serviceId, isActive: true },
        include: {
          service: true,
        },
      });

      return actions;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByService', serviceId });
    }
  }

  /**
   * Find actions by type
   * @param {string} actionType - Action type (COMMAND, QUERY, WRITE)
   * @returns {Promise<Array>}
   */
  async findByType(actionType) {
    const prisma = getPrismaClient();
    try {
      const actions = await prisma.action.findMany({
        where: { actionType, isActive: true },
        include: {
          service: true,
        },
      });

      return actions;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByType', actionType });
    }
  }

  /**
   * Create a new action
   * @param {Object} data - Action data
   * @returns {Promise<Object>}
   * @throws {ConflictError} If action name already exists
   */
  async create(data) {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, { method: 'create', actionName: data.actionName });
    }
  }

  /**
   * Update an action
   * @param {string} id - Action UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If action doesn't exist
   * @throws {ConflictError} If action name already exists
   */
  async update(id, data) {
    const prisma = getPrismaClient();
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
      handleRepositoryError(error, logger, { method: 'update', actionId: id });
    }
  }

  /**
   * Delete an action
   * @param {string} id - Action UUID
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If action doesn't exist
   */
  async delete(id) {
    const prisma = getPrismaClient();
    try {
      const action = await prisma.action.delete({
        where: { id },
      });

      logger.info({ actionId: id }, 'Action deleted');
      return action;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'delete', actionId: id });
    }
  }
}

module.exports = new ActionRepository();


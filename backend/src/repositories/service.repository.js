/**
 * Service Repository
 * Handles database operations for services
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const {
  NotFoundError,
  ConflictError,
  handleRepositoryError,
} = require('../utils/errors');

class ServiceRepository {
  /**
   * Find all services
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive services
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
    const prisma = getPrismaClient();
    try {
      const services = await prisma.service.findMany({
        where: includeInactive ? {} : { isActive: true },
        include: {
          triggers: {
            where: { isActive: true },
          },
          actions: {
            where: { isActive: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return services;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findAll' });
    }
  }

  /**
   * Find service by ID
   * @param {string} id - Service UUID
   * @returns {Promise<Object|null>}
   * @throws {NotFoundError} If service doesn't exist
   */
  async findById(id) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          triggers: true,
          actions: true,
        },
      });

      if (!service) {
        throw new NotFoundError('Service', id);
      }

      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findById', serviceId: id });
    }
  }

  /**
   * Find service by name
   * @param {string} serviceName - Service name
   * @returns {Promise<Object|null>}
   */
  async findByName(serviceName) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.findFirst({
        where: { serviceName },
        include: {
          triggers: true,
          actions: true,
        },
      });

      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByName', serviceName });
    }
  }

  /**
   * Create a new service
   * @param {Object} data - Service data
   * @returns {Promise<Object>}
   * @throws {ConflictError} If service name already exists
   */
  async create(data) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.create({
        data,
        include: {
          triggers: true,
          actions: true,
        },
      });

      logger.info({ serviceId: service.id, serviceName: service.serviceName }, 'Service created');
      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'create', serviceName: data.serviceName });
    }
  }

  /**
   * Update a service
   * @param {string} id - Service UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If service doesn't exist
   * @throws {ConflictError} If service name already exists
   */
  async update(id, data) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.update({
        where: { id },
        data,
        include: {
          triggers: true,
          actions: true,
        },
      });

      logger.info({ serviceId: id }, 'Service updated');
      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'update', serviceId: id });
    }
  }

  /**
   * Delete a service
   * @param {string} id - Service UUID
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If service doesn't exist
   */
  async delete(id) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.delete({
        where: { id },
      });

      logger.info({ serviceId: id }, 'Service deleted');
      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'delete', serviceId: id });
    }
  }

  /**
   * Find services by type
   * @param {string} serviceType - Service type (WEATHER, HEATING, STORAGE, etc.)
   * @returns {Promise<Array>}
   */
  async findByType(serviceType) {
    const prisma = getPrismaClient();
    try {
      const services = await prisma.service.findMany({
        where: { serviceType, isActive: true },
        include: {
          triggers: true,
          actions: true,
        },
      });

      return services;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByType', serviceType });
    }
  }

  /**
   * Update service status
   * @param {string} id - Service UUID
   * @param {string} status - Service status (ACTIVE, INACTIVE, ERROR)
   * @returns {Promise<Object>}
   * @throws {NotFoundError} If service doesn't exist
   */
  async updateStatus(id, status) {
    const prisma = getPrismaClient();
    try {
      const service = await prisma.service.update({
        where: { id },
        data: { status },
      });

      logger.info({ serviceId: id, status }, 'Service status updated');
      return service;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'updateStatus', serviceId: id, status });
    }
  }
}

module.exports = new ServiceRepository();


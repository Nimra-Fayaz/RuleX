/**
 * Service Repository
 * Handles database operations for services
 */

const { prisma } = require('../utils/db');
const logger = require('../utils/logger');

class ServiceRepository {
  /**
   * Find all services
   * @param {Object} options - Query options
   * @param {boolean} options.includeInactive - Include inactive services
   * @returns {Promise<Array>}
   */
  async findAll({ includeInactive = false } = {}) {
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
      logger.error({ error }, 'Error finding all services');
      throw error;
    }
  }

  /**
   * Find service by ID
   * @param {string} id - Service UUID
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    try {
      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          triggers: true,
          actions: true,
        },
      });

      return service;
    } catch (error) {
      logger.error({ error, serviceId: id }, 'Error finding service by ID');
      throw error;
    }
  }

  /**
   * Find service by name
   * @param {string} serviceName - Service name
   * @returns {Promise<Object|null>}
   */
  async findByName(serviceName) {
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
      logger.error({ error, serviceName }, 'Error finding service by name');
      throw error;
    }
  }

  /**
   * Create a new service
   * @param {Object} data - Service data
   * @returns {Promise<Object>}
   */
  async create(data) {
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
      logger.error({ error, data }, 'Error creating service');
      throw error;
    }
  }

  /**
   * Update a service
   * @param {string} id - Service UUID
   * @param {Object} data - Update data
   * @returns {Promise<Object>}
   */
  async update(id, data) {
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
      logger.error({ error, serviceId: id }, 'Error updating service');
      throw error;
    }
  }

  /**
   * Delete a service
   * @param {string} id - Service UUID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    try {
      const service = await prisma.service.delete({
        where: { id },
      });

      logger.info({ serviceId: id }, 'Service deleted');
      return service;
    } catch (error) {
      logger.error({ error, serviceId: id }, 'Error deleting service');
      throw error;
    }
  }

  /**
   * Find services by type
   * @param {string} serviceType - Service type (WEATHER, HEATING, STORAGE, etc.)
   * @returns {Promise<Array>}
   */
  async findByType(serviceType) {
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
      logger.error({ error, serviceType }, 'Error finding services by type');
      throw error;
    }
  }

  /**
   * Update service status
   * @param {string} id - Service UUID
   * @param {string} status - Service status (ACTIVE, INACTIVE, ERROR)
   * @returns {Promise<Object>}
   */
  async updateStatus(id, status) {
    try {
      const service = await prisma.service.update({
        where: { id },
        data: { status },
      });

      logger.info({ serviceId: id, status }, 'Service status updated');
      return service;
    } catch (error) {
      logger.error({ error, serviceId: id }, 'Error updating service status');
      throw error;
    }
  }
}

module.exports = new ServiceRepository();


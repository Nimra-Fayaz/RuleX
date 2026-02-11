/**
 * Sensor Data Repository
 * Handles database operations for sensor data storage
 */

const { getPrismaClient } = require('../utils/db');
const logger = require('../utils/logger');
const {
  handleRepositoryError,
} = require('../utils/errors');

class SensorDataRepository {
  /**
   * Store sensor data
   * @param {Object} data - Sensor data
   * @param {string} data.serviceId - Service UUID
   * @param {string} data.dataType - Type of data (temperature, humidity, etc.)
   * @param {number} data.value - Sensor value
   * @param {string} data.unit - Unit of measurement
   * @param {Object} data.rawPayload - Raw sensor payload
   * @returns {Promise<Object>}
   */
  async create(data) {
    const prisma = getPrismaClient();
    try {
      const sensorData = await prisma.sensorData.create({
        data,
        include: {
          service: true,
        },
      });

      logger.info(
        { dataId: sensorData.id, dataType: data.dataType },
        'Sensor data stored'
      );

      return sensorData;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'create', serviceId: data.serviceId });
    }
  }

  /**
   * Find sensor data by service
   * @param {string} serviceId - Service UUID
   * @param {Object} options - Query options
   * @param {number} options.limit - Maximum number of records
   * @param {Date} options.startDate - Start date filter
   * @param {Date} options.endDate - End date filter
   * @returns {Promise<Array>}
   */
  async findByService(serviceId, options = {}) {
    const prisma = getPrismaClient();
    const { limit = 100, startDate, endDate } = options;

    try {
      const where = {
        serviceId,
        ...(startDate && { timestamp: { gte: startDate } }),
        ...(endDate && { timestamp: { lte: endDate } }),
      };

      const data = await prisma.sensorData.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: limit,
        include: {
          service: true,
        },
      });

      return data;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByService', serviceId });
    }
  }

  /**
   * Find sensor data by type
   * @param {string} dataType - Data type (temperature, humidity, etc.)
   * @param {Object} options - Query options
   * @returns {Promise<Array>}
   */
  async findByType(dataType, options = {}) {
    const prisma = getPrismaClient();
    const { limit = 100, startDate, endDate } = options;

    try {
      const where = {
        dataType,
        ...(startDate && { timestamp: { gte: startDate } }),
        ...(endDate && { timestamp: { lte: endDate } }),
      };

      const data = await prisma.sensorData.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: limit,
        include: {
          service: true,
        },
      });

      return data;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'findByType', dataType });
    }
  }

  /**
   * Get latest sensor reading
   * @param {string} serviceId - Service UUID
   * @param {string} dataType - Data type
   * @returns {Promise<Object|null>}
   */
  async getLatest(serviceId, dataType = null) {
    const prisma = getPrismaClient();
    try {
      const where = {
        serviceId,
        ...(dataType && { dataType }),
      };

      const data = await prisma.sensorData.findFirst({
        where,
        orderBy: { timestamp: 'desc' },
        include: {
          service: true,
        },
      });

      return data;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'getLatest', serviceId, dataType });
    }
  }

  /**
   * Get aggregated statistics
   * @param {string} serviceId - Service UUID
   * @param {string} dataType - Data type
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<Object>}
   */
  async getStats(serviceId, dataType, startDate, endDate) {
    const prisma = getPrismaClient();
    try {
      const where = {
        serviceId,
        dataType,
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      };

      const [count, aggregates] = await Promise.all([
        prisma.sensorData.count({ where }),
        prisma.sensorData.aggregate({
          where,
          _avg: { value: true },
          _min: { value: true },
          _max: { value: true },
        }),
      ]);

      return {
        count,
        average: aggregates._avg.value,
        min: aggregates._min.value,
        max: aggregates._max.value,
        startDate,
        endDate,
      };
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'getStats', serviceId, dataType });
    }
  }

  /**
   * Delete old sensor data (cleanup)
   * @param {Date} beforeDate - Delete data before this date
   * @returns {Promise<number>} Number of deleted records
   */
  async deleteOldData(beforeDate) {
    const prisma = getPrismaClient();
    try {
      const result = await prisma.sensorData.deleteMany({
        where: {
          timestamp: {
            lt: beforeDate,
          },
        },
      });

      logger.info({ count: result.count, beforeDate }, 'Old sensor data deleted');

      return result.count;
    } catch (error) {
      handleRepositoryError(error, logger, { method: 'deleteOldData', beforeDate });
    }
  }
}

module.exports = new SensorDataRepository();


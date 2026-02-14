/**
 * Redis Connection Manager
 * Manages Redis connection for BullMQ with health checks and reconnection
 */

const IORedis = require('ioredis');
const logger = require('../utils/logger');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const MAX_RETRIES = parseInt(process.env.REDIS_MAX_RETRIES, 10) || 10;
const RETRY_DELAY = parseInt(process.env.REDIS_RETRY_DELAY, 10) || 3000;

let connection = null;
let connectionState = 'disconnected'; // disconnected | connecting | connected | error

/**
 * Get or create Redis connection (singleton)
 * @returns {IORedis} Redis connection instance
 */
function getConnection() {
  if (!connection) {
    connectionState = 'connecting';

    connection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      retryStrategy(times) {
        if (times > MAX_RETRIES) {
          logger.error(
            { attempts: times, maxRetries: MAX_RETRIES },
            'Redis max retries exceeded, giving up'
          );
          return null; // Stop retrying
        }
        const delay = Math.min(times * RETRY_DELAY, 30000);
        logger.warn({ attempt: times, nextRetryMs: delay }, 'Redis reconnecting...');
        return delay;
      },
    });

    connection.on('connect', () => {
      connectionState = 'connected';
      logger.info({ url: REDIS_URL }, 'Redis connected');
    });

    connection.on('ready', () => {
      connectionState = 'connected';
      logger.debug('Redis ready to accept commands');
    });

    connection.on('error', (err) => {
      connectionState = 'error';
      logger.error({ error: err.message }, 'Redis connection error');
    });

    connection.on('close', () => {
      connectionState = 'disconnected';
      logger.warn('Redis connection closed');
    });

    connection.on('reconnecting', () => {
      connectionState = 'connecting';
      logger.debug('Redis reconnecting...');
    });
  }

  return connection;
}

/**
 * Check if Redis connection is healthy
 * @returns {Promise<{ healthy: boolean, latencyMs?: number, error?: string }>}
 */
async function healthCheck() {
  if (!connection || connectionState !== 'connected') {
    return {
      healthy: false,
      state: connectionState,
      error: 'Redis not connected',
    };
  }

  try {
    const start = Date.now();
    await connection.ping();
    const latencyMs = Date.now() - start;

    return {
      healthy: true,
      state: connectionState,
      latencyMs,
    };
  } catch (err) {
    return {
      healthy: false,
      state: connectionState,
      error: err.message,
    };
  }
}

/**
 * Get current connection state
 * @returns {{ state: string, url: string }}
 */
function getConnectionState() {
  return {
    state: connectionState,
    url: REDIS_URL.replace(/\/\/.*:.*@/, '//***:***@'), // Mask credentials
  };
}

/**
 * Close Redis connection gracefully
 */
async function closeConnection() {
  if (connection) {
    try {
      await connection.quit();
      logger.info('Redis connection closed gracefully');
    } catch (err) {
      logger.warn({ error: err.message }, 'Redis quit failed, forcing disconnect');
      connection.disconnect();
    } finally {
      connection = null;
      connectionState = 'disconnected';
    }
  }
}

module.exports = {
  getConnection,
  closeConnection,
  healthCheck,
  getConnectionState,
};

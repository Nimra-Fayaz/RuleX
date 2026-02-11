/**
 * Database Client
 * Centralizes Prisma Client instance with lazy initialization
 */

const { PrismaClient } = require('@prisma/client');
const logger = require('./logger');

// Singleton Prisma Client
let prismaInstance = null;
let isShutdownRegistered = false;

/**
 * Get Prisma Client instance (lazy initialization)
 * @returns {PrismaClient}
 */
function getPrismaClient() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'error', 'warn']
          : ['error'],
      errorFormat: 'minimal',
    });

    // Log database connection
    logger.info('Prisma Client initialized');

    // Register graceful shutdown only once
    if (!isShutdownRegistered) {
      isShutdownRegistered = true;

      const shutdown = async () => {
        if (prismaInstance) {
          await prismaInstance.$disconnect();
          logger.info('Prisma Client disconnected');
          prismaInstance = null;
        }
      };

      process.on('beforeExit', shutdown);
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    }
  }

  return prismaInstance;
}

/**
 * Connect to database explicitly
 * Call this during application startup
 * @returns {Promise<PrismaClient>}
 */
async function connectDatabase() {
  const client = getPrismaClient();
  
  try {
    // Test connection
    await client.$connect();
    logger.info('Database connection established');
    return client;
  } catch (error) {
    logger.error({ error }, 'Failed to connect to database');
    throw error;
  }
}

/**
 * Disconnect from database
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    logger.info('Database connection closed');
    prismaInstance = null;
  }
}

// Export getter function and utility functions
module.exports = {
  getPrismaClient,
  connectDatabase,
  disconnectDatabase,
  // Lazy getter for convenience
  get prisma() {
    return getPrismaClient();
  },
};


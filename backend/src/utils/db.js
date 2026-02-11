/**
 * Database Client
 * Centralizes Prisma Client instance
 */

const { PrismaClient } = require('@prisma/client');
const logger = require('./logger');

// Singleton Prisma Client
let prisma = null;

/**
 * Get Prisma Client instance
 * @returns {PrismaClient}
 */
function getDbClient() {
  if (!prisma) {
    prisma = new PrismaClient({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'error', 'warn']
          : ['error'],
    });

    // Log database connection
    logger.info('Prisma Client initialized');

    // Graceful shutdown
    process.on('beforeExit', async () => {
      await prisma.$disconnect();
      logger.info('Prisma Client disconnected');
    });
  }

  return prisma;
}

module.exports = { getDbClient, prisma: getDbClient() };


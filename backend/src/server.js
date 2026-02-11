/**
 * Server Entry Point
 * Starts the Express server
 */

require('dotenv').config();

const path = require('path');
const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config');
const { connectDatabase, disconnectDatabase } = require('./utils/db');
const serviceRegistry = require('./core/serviceRegistry');
const ruleEngine = require('./core/ruleEngine');
const { startWorker, stopWorker } = require('./workers/ruleWorker');
const { setupBullBoard } = require('./routes/admin.routes');
const { closeQueue } = require('./queues/ruleQueue');
const { closeConnection } = require('./queues/connection');

const PORT = config.port || 3000;
const ENABLE_SCHEDULER = process.env.ENABLE_SCHEDULER !== 'false';

// Initialize services
async function initializeServices() {
  const servicesPath = path.join(__dirname, 'services');

  // Auto-discover and register services
  serviceRegistry.autoDiscover(servicesPath);

  // Initialize all services
  await serviceRegistry.initializeAll();

  logger.info(
    {
      services: serviceRegistry.getAllServices().map((s) => s.id),
    },
    'Services initialized'
  );
}

// Initialize scheduler (Bull Queue + Worker)
async function initializeScheduler() {
  if (!ENABLE_SCHEDULER) {
    logger.info('Scheduler disabled via ENABLE_SCHEDULER=false');
    return;
  }

  try {
    // Setup Bull Board dashboard
    setupBullBoard(app);

    // Start the worker
    startWorker();

    logger.info('Scheduler initialized (Bull Queue + Worker)');
  } catch (error) {
    logger.error(
      { error: error.message },
      'Failed to initialize scheduler - Redis may not be running'
    );
    logger.info('Scheduler disabled. Start Redis with: docker compose up -d');
  }
}

// Start server
async function startServer() {
  try {
    // Connect to database
    await connectDatabase();

    // Initialize services
    await initializeServices();

    // Initialize scheduler
    await initializeScheduler();

    // Initialize Rule Engine (loads rules, schedules triggers)
    await ruleEngine.initialize();

    // Start server
    const server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      if (ENABLE_SCHEDULER) {
        logger.info('Bull Board available at /admin/queues');
      }
    });

    return server;
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
}

// Graceful shutdown
const shutdown = async (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);

  try {
    // Shutdown Rule Engine
    await ruleEngine.shutdown();

    // Stop worker
    await stopWorker();

    // Close queue
    await closeQueue();

    // Close Redis connection
    await closeConnection();

    // Shutdown services
    await serviceRegistry.shutdownAll();

    // Disconnect database
    await disconnectDatabase();

    process.exit(0);
  } catch (error) {
    logger.error({ error }, 'Error during shutdown');
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled rejection');
  process.exit(1);
});

startServer();

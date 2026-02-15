require('dotenv').config();

const path = require('path');
const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config');
const { connectDatabase, disconnectDatabase } = require('./utils/db');
const serviceRegistry = require('./core/serviceRegistry');
const { syncDefinitions } = require('./core/syncDefinitions');
const ruleEngine = require('./core/ruleEngine');
const { startWorker, stopWorker } = require('./workers/ruleWorker');
const { setupBullBoard } = require('./routes/admin.routes');
const { closeQueue } = require('./queues/ruleQueue');
const { closeConnection } = require('./queues/connection');

const PORT = config.port || 3000;
const ENABLE_SCHEDULER = process.env.ENABLE_SCHEDULER !== 'false';

async function initializeServices() {
  const servicesPath = path.join(__dirname, 'services');
  serviceRegistry.autoDiscover(servicesPath);
  await serviceRegistry.initializeAll();

  logger.info(
    {
      services: serviceRegistry.getAllServices().map((s) => s.id),
    },
    'Services initialized'
  );
}

async function initializeScheduler() {
  if (!ENABLE_SCHEDULER) {
    logger.info('Scheduler disabled via ENABLE_SCHEDULER=false');
    return;
  }

  try {
    setupBullBoard(app);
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

async function startServer() {
  try {
    await connectDatabase();
    await initializeServices();
    await syncDefinitions();
    await initializeScheduler();
    await ruleEngine.initialize();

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

const shutdown = async (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);

  try {
    await ruleEngine.shutdown();
    await stopWorker();
    await closeQueue();
    await closeConnection();
    await serviceRegistry.shutdownAll();
    await disconnectDatabase();

    process.exit(0);
  } catch (error) {
    logger.error({ error }, 'Error during shutdown');
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled rejection');
  process.exit(1);
});

startServer();


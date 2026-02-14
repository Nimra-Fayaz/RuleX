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
const mqttClient = require('./mqtt/mqttClient');
const { isConfigured: isMqttConfigured } = require('./config/mqtt.config');

const PORT = config.port || 3000;
const ENABLE_SCHEDULER = process.env.ENABLE_SCHEDULER !== 'false';
const ENABLE_MQTT = process.env.ENABLE_MQTT !== 'false';

// Initialize MQTT broker connection
async function initializeMqtt() {
  if (!ENABLE_MQTT) {
    logger.info('MQTT disabled via ENABLE_MQTT=false');
    return false;
  }

  if (!isMqttConfigured()) {
    logger.warn('MQTT not configured - skipping MQTT initialization');
    return false;
  }

  try {
    await mqttClient.connect();
    logger.info('MQTT broker connected successfully');
    return true;
  } catch (error) {
    logger.error(
      { error: error.message },
      'Failed to connect to MQTT broker - MQTT features will be unavailable'
    );
    logger.info('Start MQTT broker with: docker compose up -d mqtt');
    return false;
  }
}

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

    // Initialize MQTT (before services, as services may depend on it)
    const mqttConnected = await initializeMqtt();

    // Initialize services
    await initializeServices();
    await syncDefinitions();
    await initializeScheduler();
    await ruleEngine.initialize();

    const server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info(`MQTT: ${mqttConnected ? 'connected' : 'not connected'}`);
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

    // Shutdown services (which may use MQTT)
    await serviceRegistry.shutdownAll();

    // Disconnect from MQTT broker
    if (mqttClient.isConnected) {
      await mqttClient.disconnect();
      logger.info('MQTT broker disconnected');
    }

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

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled rejection');
  process.exit(1);
});

startServer();

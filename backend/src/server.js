/**
 * Server Entry Point
 * Starts the Express server
 */

require('dotenv').config();

const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config');

const PORT = config.port || 3000;

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${config.nodeEnv}`);
});

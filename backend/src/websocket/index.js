/**
 * WebSocket Server Module
 * Provides real-time communication for rule execution events
 */

const { Server } = require('socket.io');
const logger = require('../utils/logger');

/** @type {Server|null} */
let io = null;

/**
 * Initialize WebSocket server
 * @param {import('http').Server} httpServer - HTTP server instance
 */
function initializeWebSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'Client connected to WebSocket');

    // Join execution updates room
    socket.join('executions');

    socket.on('disconnect', (reason) => {
      logger.info({ socketId: socket.id, reason }, 'Client disconnected from WebSocket');
    });

    socket.on('error', (error) => {
      logger.error({ socketId: socket.id, error: error.message }, 'WebSocket error');
    });
  });

  logger.info('WebSocket server initialized');
  return io;
}

/**
 * Emit a new execution event to all connected clients
 * @param {Object} execution - Execution data
 */
function emitNewExecution(execution) {
  if (!io) {
    logger.warn('WebSocket server not initialized, cannot emit execution');
    return;
  }

  const connectedClients = io.sockets.sockets.size;
  logger.info({ executionId: execution.id, connectedClients }, 'Emitting new execution via WebSocket');

  // Broadcast to all connected clients
  io.emit('execution:new', {
    type: 'NEW_EXECUTION',
    data: execution,
    timestamp: new Date().toISOString(),
  });

  logger.info({ executionId: execution.id }, 'Execution event emitted successfully');
}

/**
 * Emit execution update event (e.g., status change)
 * @param {Object} execution - Updated execution data
 */
function emitExecutionUpdate(execution) {
  if (!io) return;

  io.to('executions').emit('execution:update', {
    type: 'EXECUTION_UPDATE',
    data: execution,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Emit stats update
 * @param {Object} stats - Updated stats
 */
function emitStatsUpdate(stats) {
  if (!io) return;

  io.to('executions').emit('stats:update', {
    type: 'STATS_UPDATE',
    data: stats,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Get the Socket.IO server instance
 * @returns {Server|null}
 */
function getIO() {
  return io;
}

/**
 * Get connection status
 * @returns {Object}
 */
function getStatus() {
  if (!io) {
    return { initialized: false, connections: 0 };
  }

  return {
    initialized: true,
    connections: io.sockets.sockets.size,
  };
}

module.exports = {
  initializeWebSocket,
  emitNewExecution,
  emitExecutionUpdate,
  emitStatsUpdate,
  getIO,
  getStatus,
};


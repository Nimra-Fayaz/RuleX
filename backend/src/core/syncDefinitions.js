/**
 * Service Registry → Database Sync
 *
 * On startup, ensures every service, trigger, and action defined in the
 * in-memory service registry has a corresponding record in the database.
 *
 * This bridges the gap between the service registry (string IDs) and
 * the database (UUID primary keys) so that the rule creation flow works:
 *   Frontend → sends DB UUIDs → backend validates → Prisma stores.
 */

const { getPrismaClient } = require('../utils/db');
const serviceRegistry = require('./serviceRegistry');
const logger = require('../utils/logger');

/**
 * Map a service-registry trigger type to a Prisma TriggerType enum value.
 * Falls back to CONDITION when the type isn't recognised.
 */
function mapTriggerType(registryType) {
  const map = {
    SCHEDULED: 'SCHEDULED',
    EVENT: 'EVENT',
    CONDITION: 'CONDITION',
  };
  return map[registryType] || 'CONDITION';
}

/**
 * Map a service-registry action type to a Prisma ActionType enum value.
 * Falls back to COMMAND when the type isn't recognised.
 */
function mapActionType(registryType) {
  const map = {
    COMMAND: 'COMMAND',
    QUERY: 'QUERY',
    WRITE: 'WRITE',
    NOTIFY: 'NOTIFY',
    WEBHOOK: 'WEBHOOK',
  };
  return map[registryType] || 'COMMAND';
}

/**
 * Sync all service registry definitions into the database.
 * Uses upsert so it is safe to run on every startup.
 *
 * @returns {Promise<{ services: number, triggers: number, actions: number }>}
 */
async function syncDefinitions() {
  const prisma = getPrismaClient();
  const services = serviceRegistry.getAllServices();

  let serviceCount = 0;
  let triggerCount = 0;
  let actionCount = 0;

  for (const svc of services) {
    // 1. Upsert the Service record
    const dbService = await prisma.service.upsert({
      where: { serviceName: svc.name },
      update: {
        serviceType: svc.serviceType || 'SENSOR',
        protocol: svc.protocol || 'INTERNAL',
        isActive: true,
        status: 'ACTIVE',
      },
      create: {
        serviceName: svc.name,
        serviceType: svc.serviceType || 'SENSOR',
        protocol: svc.protocol || 'INTERNAL',
        connectionConfig: {},
        isActive: true,
        status: 'ACTIVE',
      },
    });
    serviceCount++;

    // 2. Upsert triggers
    if (Array.isArray(svc.triggers)) {
      for (const trigger of svc.triggers) {
        await prisma.trigger.upsert({
          where: { triggerName: trigger.id },
          update: {
            description: trigger.description || null,
            parameterSchema: trigger.configSchema || {},
            isActive: true,
          },
          create: {
            serviceId: dbService.id,
            triggerName: trigger.id,
            triggerType: mapTriggerType(trigger.triggerType),
            description: trigger.description || null,
            parameterSchema: trigger.configSchema || {},
            isActive: true,
          },
        });
        triggerCount++;
      }
    }

    // 3. Upsert actions
    if (Array.isArray(svc.actions)) {
      for (const action of svc.actions) {
        await prisma.action.upsert({
          where: { actionName: action.id },
          update: {
            description: action.description || null,
            parameterSchema: action.configSchema || {},
            isActive: true,
          },
          create: {
            serviceId: dbService.id,
            actionName: action.id,
            actionType: mapActionType(action.actionType),
            description: action.description || null,
            parameterSchema: action.configSchema || {},
            isActive: true,
          },
        });
        actionCount++;
      }
    }
  }

  logger.info(
    { services: serviceCount, triggers: triggerCount, actions: actionCount },
    'Service definitions synced to database'
  );

  return { services: serviceCount, triggers: triggerCount, actions: actionCount };
}

module.exports = { syncDefinitions };

/**
 * Database Seed Script
 * Populates database with initial services, triggers, and actions
 */

const { getPrismaClient, connectDatabase, disconnectDatabase } = require('../utils/db');
const logger = require('../utils/logger');

async function seedDatabase() {
  const prisma = getPrismaClient();
  
  try {
    logger.info('Starting database seed...');

    // Clean existing data (optional - comment out if you want to keep existing data)
    // await prisma.ruleExecution.deleteMany();
    // await prisma.ruleAction.deleteMany();
    // await prisma.ruleTrigger.deleteMany();
    // await prisma.rule.deleteMany();
    // await prisma.action.deleteMany();
    // await prisma.trigger.deleteMany();
    // await prisma.sensorData.deleteMany();
    // await prisma.service.deleteMany();

    // 1. Create Services
    logger.info('Creating services...');

    const weatherService = await prisma.service.upsert({
      where: { serviceName: 'Weather Service' },
      update: {},
      create: {
        serviceName: 'Weather Service',
        serviceType: 'WEATHER',
        protocol: 'HTTP',
        connectionConfig: {
          apiUrl: process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5',
          apiKey: process.env.WEATHER_API_KEY || 'your_api_key',
        },
        status: 'ACTIVE',
        isActive: true,
      },
    });

    const heatingService = await prisma.service.upsert({
      where: { serviceName: 'Heating Service' },
      update: {},
      create: {
        serviceName: 'Heating Service',
        serviceType: 'HEATING',
        protocol: 'MQTT',
        connectionConfig: {
          topic: 'heating/control',
          brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
        },
        status: 'ACTIVE',
        isActive: true,
      },
    });

    const storageService = await prisma.service.upsert({
      where: { serviceName: 'Storage Service' },
      update: {},
      create: {
        serviceName: 'Storage Service',
        serviceType: 'STORAGE',
        protocol: 'INTERNAL',
        connectionConfig: {
          storageType: 'csv',
          basePath: './data',
        },
        status: 'ACTIVE',
        isActive: true,
      },
    });

    const timeService = await prisma.service.upsert({
      where: { serviceName: 'Time Service' },
      update: {},
      create: {
        serviceName: 'Time Service',
        serviceType: 'TIME',
        protocol: 'INTERNAL',
        connectionConfig: {},
        status: 'ACTIVE',
        isActive: true,
      },
    });

    logger.info('Services created successfully');

    // 2. Create Triggers
    logger.info('Creating triggers...');

    const scheduledTrigger = await prisma.trigger.upsert({
      where: { triggerName: 'Scheduled Interval' },
      update: {},
      create: {
        serviceId: timeService.id,
        triggerName: 'Scheduled Interval',
        triggerType: 'SCHEDULED',
        description: 'Triggers at regular time intervals',
        parameterSchema: {
          minutes: { type: 'number', required: true, description: 'Interval in minutes' },
        },
        isActive: true,
      },
    });

    const presenceDetectedTrigger = await prisma.trigger.upsert({
      where: { triggerName: 'Presence Detected' },
      update: {},
      create: {
        serviceId: heatingService.id,
        triggerName: 'Presence Detected',
        triggerType: 'EVENT',
        description: 'Triggers when presence is detected',
        parameterSchema: {
          sensorId: { type: 'string', required: false, description: 'Specific sensor ID' },
        },
        isActive: true,
      },
    });

    const noPresenceTrigger = await prisma.trigger.upsert({
      where: { triggerName: 'No Presence Detected' },
      update: {},
      create: {
        serviceId: heatingService.id,
        triggerName: 'No Presence Detected',
        triggerType: 'EVENT',
        description: 'Triggers when no presence detected for specified duration',
        parameterSchema: {
          minutes: { type: 'number', required: true, description: 'Duration in minutes' },
        },
        isActive: true,
      },
    });

    await prisma.trigger.upsert({
      where: { triggerName: 'Weather Condition' },
      update: {},
      create: {
        serviceId: weatherService.id,
        triggerName: 'Weather Condition',
        triggerType: 'CONDITION',
        description: 'Triggers based on weather conditions',
        parameterSchema: {
          condition: { type: 'string', required: true, description: 'Weather condition (rain, snow, etc.)' },
          location: { type: 'string', required: false, description: 'Location to check' },
        },
        isActive: true,
      },
    });

    logger.info('Triggers created successfully');

    // 3. Create Actions
    logger.info('Creating actions...');

    const heatingOnAction = await prisma.action.upsert({
      where: { actionName: 'Turn Heating On' },
      update: {},
      create: {
        serviceId: heatingService.id,
        actionName: 'Turn Heating On',
        actionType: 'COMMAND',
        description: 'Turns the heating system on',
        parameterSchema: {
          temperature: { type: 'number', required: false, description: 'Target temperature' },
        },
        isActive: true,
      },
    });

    const heatingOffAction = await prisma.action.upsert({
      where: { actionName: 'Turn Heating Off' },
      update: {},
      create: {
        serviceId: heatingService.id,
        actionName: 'Turn Heating Off',
        actionType: 'COMMAND',
        description: 'Turns the heating system off',
        parameterSchema: {},
        isActive: true,
      },
    });

    const writeCSVAction = await prisma.action.upsert({
      where: { actionName: 'Write to CSV' },
      update: {},
      create: {
        serviceId: storageService.id,
        actionName: 'Write to CSV',
        actionType: 'WRITE',
        description: 'Writes data to a CSV file',
        parameterSchema: {
          filename: { type: 'string', required: true, description: 'CSV filename' },
          headers: { type: 'array', required: false, description: 'CSV headers' },
        },
        isActive: true,
      },
    });

    await prisma.action.upsert({
      where: { actionName: 'Get Weather Data' },
      update: {},
      create: {
        serviceId: weatherService.id,
        actionName: 'Get Weather Data',
        actionType: 'QUERY',
        description: 'Fetches current weather data',
        parameterSchema: {
          location: { type: 'string', required: true, description: 'Location to query' },
        },
        isActive: true,
      },
    });

    logger.info('Actions created successfully');

    // 4. Create Example Rules
    logger.info('Creating example rules...');

    // Rule 1: Log temperature every 10 minutes
    await prisma.rule.create({
      data: {
        ruleName: 'Log Temperature Every 10 Minutes',
        description: 'Stores temperature measurement in CSV every 10 minutes',
        isActive: true,
        priority: 5,
        createdBy: 'System',
        triggers: {
          create: [
            {
              triggerId: scheduledTrigger.id,
              logicalOperator: 'AND',
              triggerOrder: 0,
              triggerConfig: { minutes: 10 },
            },
          ],
        },
        actions: {
          create: [
            {
              actionId: writeCSVAction.id,
              executionOrder: 0,
              actionConfig: {
                filename: 'temperature_log.csv',
                headers: ['timestamp', 'temperature', 'unit'],
              },
            },
          ],
        },
      },
    });

    // Rule 2: Turn heating on when presence detected
    await prisma.rule.create({
      data: {
        ruleName: 'Turn Heating On - Presence Detected',
        description: 'Activates heating when presence is detected',
        isActive: true,
        priority: 10,
        createdBy: 'System',
        triggers: {
          create: [
            {
              triggerId: presenceDetectedTrigger.id,
              logicalOperator: 'AND',
              triggerOrder: 0,
              triggerConfig: {},
            },
          ],
        },
        actions: {
          create: [
            {
              actionId: heatingOnAction.id,
              executionOrder: 0,
              actionConfig: { temperature: 21 },
            },
          ],
        },
      },
    });

    // Rule 3: Turn heating off after 1 hour of no presence
    await prisma.rule.create({
      data: {
        ruleName: 'Turn Heating Off - No Presence',
        description: 'Deactivates heating after 1 hour of no presence',
        isActive: true,
        priority: 10,
        createdBy: 'System',
        triggers: {
          create: [
            {
              triggerId: noPresenceTrigger.id,
              logicalOperator: 'AND',
              triggerOrder: 0,
              triggerConfig: { minutes: 60 },
            },
          ],
        },
        actions: {
          create: [
            {
              actionId: heatingOffAction.id,
              executionOrder: 0,
              actionConfig: {},
            },
          ],
        },
      },
    });

    logger.info('Example rules created successfully');

    // Summary
    const summary = {
      services: await prisma.service.count(),
      triggers: await prisma.trigger.count(),
      actions: await prisma.action.count(),
      rules: await prisma.rule.count(),
    };

    logger.info({ summary }, 'Database seeded successfully!');

    return summary;
  } catch (error) {
    logger.error({ error }, 'Error seeding database');
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  (async () => {
    try {
      await connectDatabase();
      const summary = await seedDatabase();
      
      // eslint-disable-next-line no-console
      console.log('\nDatabase seeded successfully!');
      // eslint-disable-next-line no-console
      console.log(`   Services: ${summary.services}`);
      // eslint-disable-next-line no-console
      console.log(`   Triggers: ${summary.triggers}`);
      // eslint-disable-next-line no-console
      console.log(`   Actions: ${summary.actions}`);
      // eslint-disable-next-line no-console
      console.log(`   Rules: ${summary.rules}\n`);
      
      await disconnectDatabase();
      process.exit(0);
    } catch (error) {
      console.error('\nError seeding database:', error.message);
      await disconnectDatabase();
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };


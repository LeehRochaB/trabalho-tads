const amqplib = require('amqplib');
const { v4: uuidv4 } = require('uuid');
const { withRetry } = require('../lib/retry');
const logger = require('../lib/logger');

let channel = null;

async function connect() {
  const conn = await amqplib.connect(process.env.RABBITMQ_URL || 'amqp://facoffee:facoffee@localhost:5672');  channel = await conn.createChannel();
  await channel.assertExchange('users.deactivated', 'fanout', { durable: true });
  logger.info({ message: 'RabbitMQ conectado', service: 'users' });
}

async function publishUserDeactivated(userId, reason) {
  return withRetry(async () => {
    if (!channel) await connect();

    const event = {
      eventId: `evt_${uuidv4()}`,
      eventType: 'UserDeactivated',
      occurredAt: new Date().toISOString(),
      version: '1.0',
      payload: { userId, reason }
    };

    channel.publish(
      'users.deactivated', '',
      Buffer.from(JSON.stringify(event)),
      { persistent: true, contentType: 'application/json' }
    );

    logger.info({ message: 'Evento UserDeactivated publicado', userId, service: 'users' });
  }, 'RabbitMQ.publishUserDeactivated', {
    minTimeout: 500
  });
}

module.exports = { connect, publishUserDeactivated };
/**
 * Seed script entry point.
 * Run with: npm run seed
 */
require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const logger = require('../utils/logger');
const seedAdmin = require('./admin.seed');
const seedTables = require('./table.seed');

const run = async () => {
  await connectDB();

  await seedAdmin();
  await seedTables();
  // Future: await require('./restaurant.seed')();

  await disconnectDB();
  process.exit(0);
};

run().catch((err) => {
  logger.error(`Seeding failed: ${err.stack}`);
  process.exit(1);
});

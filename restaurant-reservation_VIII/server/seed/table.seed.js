const Table = require('../models/table.model');
const { TABLE_STATUS } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Initial table layout, as specified for this phase.
 */
const TABLE_LAYOUT = [
  { tableNumber: 1, capacity: 2 },
  { tableNumber: 2, capacity: 4 },
  { tableNumber: 3, capacity: 4 },
  { tableNumber: 4, capacity: 6 },
  { tableNumber: 5, capacity: 8 },
];

/**
 * Creates the initial set of tables if they don't already exist.
 * Idempotent: uses upsert on `tableNumber` so re-running `npm run seed`
 * never creates duplicates or errors out on a unique-index collision.
 * Existing tables are left untouched apart from having their capacity
 * synced to the spec (status is NOT overwritten, so an admin who has
 * manually deactivated a table won't have that undone by re-seeding).
 */
const seedTables = async () => {
  const results = await Promise.all(
    TABLE_LAYOUT.map((table) =>
      Table.findOneAndUpdate(
        { tableNumber: table.tableNumber },
        {
          $set: { capacity: table.capacity },
          $setOnInsert: { status: TABLE_STATUS.ACTIVE },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
    )
  );

  logger.info(`Tables seeded: ${results.length} tables ensured (1 through ${results.length}).`);
};

module.exports = seedTables;

const Table = require('../models/table.model');
const Reservation = require('../models/reservation.model');
const ApiError = require('../utils/ApiError');

const listTables = async () => Table.find().sort({ tableNumber: 1 });

const createTable = async ({ tableNumber, capacity, status }) => {
  return Table.create({ tableNumber, capacity, status });
};

const updateTable = async (tableId, updates) => {
  const table = await Table.findById(tableId);
  if (!table) {
    throw ApiError.notFound('Table not found');
  }

  Object.assign(table, updates);
  await table.save();

  return table;
};

/**
 * Deletes a table only if it has no reservation history at all —
 * cancelled and completed reservations still reference it, and
 * removing the table out from under them would leave those records
 * pointing at nothing. If an admin wants to retire a table while
 * keeping its history intact, they should set status to `inactive`
 * instead (via updateTable), not delete it.
 */
const deleteTable = async (tableId) => {
  const table = await Table.findById(tableId);
  if (!table) {
    throw ApiError.notFound('Table not found');
  }

  const hasReservationHistory = await Reservation.exists({ table: tableId });
  if (hasReservationHistory) {
    throw ApiError.conflict(
      'This table has reservation history and cannot be deleted. Set it to inactive instead.'
    );
  }

  await table.deleteOne();

  return table;
};

module.exports = { listTables, createTable, updateTable, deleteTable };

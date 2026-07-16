const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const tableService = require('../../services/table.service');

/**
 * @route   GET /api/admin/tables
 * @access  Private (admin)
 */
const listTables = asyncHandler(async (req, res) => {
  const tables = await tableService.listTables();
  new ApiResponse(200, { tables, count: tables.length }, 'Tables retrieved successfully').send(
    res
  );
});

/**
 * @route   POST /api/admin/tables
 * @access  Private (admin)
 */
const createTable = asyncHandler(async (req, res) => {
  const table = await tableService.createTable(req.body);
  new ApiResponse(201, { table }, 'Table created successfully').send(res);
});

/**
 * @route   PATCH /api/admin/tables/:id
 * @access  Private (admin)
 */
const updateTable = asyncHandler(async (req, res) => {
  const table = await tableService.updateTable(req.params.id, req.body);
  new ApiResponse(200, { table }, 'Table updated successfully').send(res);
});

/**
 * @route   DELETE /api/admin/tables/:id
 * @access  Private (admin)
 */
const deleteTable = asyncHandler(async (req, res) => {
  await tableService.deleteTable(req.params.id);
  new ApiResponse(200, null, 'Table deleted successfully').send(res);
});

module.exports = { listTables, createTable, updateTable, deleteTable };

const { Router } = require('express');
const handleValidation = require('../../middlewares/handleValidation');
const {
  createTableValidator,
  updateTableValidator,
  tableIdValidator,
} = require('../../validators/admin/table.validator');
const {
  listTables,
  createTable,
  updateTable,
  deleteTable,
} = require('../../controllers/admin/table.controller');

const router = Router();

router.get('/', listTables);
router.post('/', createTableValidator, handleValidation, createTable);
router.patch('/:id', updateTableValidator, handleValidation, updateTable);
router.delete('/:id', tableIdValidator, handleValidation, deleteTable);

module.exports = router;

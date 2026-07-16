const mongoose = require('mongoose');
const { TABLE_STATUS } = require('../config/constants');
const toJSON = require('./plugins/toJSON.plugin');

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: [true, 'Table number is required'],
      unique: true,
      min: [1, 'Table number must be at least 1'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [50, 'Capacity must be at most 50'],
    },
    status: {
      type: String,
      enum: Object.values(TABLE_STATUS),
      default: TABLE_STATUS.ACTIVE,
    },
  },
  { timestamps: true }
);

tableSchema.plugin(toJSON);

const Table = mongoose.model('Table', tableSchema);

module.exports = Table;

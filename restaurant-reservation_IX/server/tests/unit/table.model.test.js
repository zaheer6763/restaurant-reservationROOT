const Table = require('../../models/table.model');

describe('Table model', () => {
  it('rejects a tableNumber below 1', () => {
    const table = new Table({ tableNumber: 0, capacity: 4 });
    const err = table.validateSync();
    expect(err.errors.tableNumber).toBeDefined();
  });

  it('rejects a capacity below 1', () => {
    const table = new Table({ tableNumber: 1, capacity: 0 });
    const err = table.validateSync();
    expect(err.errors.capacity).toBeDefined();
  });

  it('rejects a capacity above 50', () => {
    const table = new Table({ tableNumber: 1, capacity: 51 });
    const err = table.validateSync();
    expect(err.errors.capacity).toBeDefined();
  });

  it('rejects an invalid status', () => {
    const table = new Table({ tableNumber: 1, capacity: 4, status: 'closed' });
    const err = table.validateSync();
    expect(err.errors.status).toBeDefined();
  });

  it('accepts a fully valid document', () => {
    const table = new Table({ tableNumber: 1, capacity: 4 });
    expect(table.validateSync()).toBeUndefined();
  });

  it('defaults status to "active"', () => {
    const table = new Table({ tableNumber: 1, capacity: 4 });
    expect(table.status).toBe('active');
  });

  it('toJSON exposes "id" instead of "_id", and no "__v"', () => {
    const table = new Table({ tableNumber: 1, capacity: 4 });
    const json = table.toJSON();
    expect(json).toHaveProperty('id');
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
  });
});

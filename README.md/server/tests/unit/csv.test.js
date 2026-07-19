const { toCsv } = require('../../utils/csv');

describe('csv.toCsv', () => {
  it('serializes basic rows with a header line', () => {
    const csv = toCsv([{ a: 1, b: 'hello' }], [
      { key: 'a', header: 'A' },
      { key: 'b', header: 'B' },
    ]);
    expect(csv).toBe('A,B\r\n1,hello');
  });

  it('quotes a value containing a comma', () => {
    const csv = toCsv([{ a: 'has, comma' }], [{ key: 'a', header: 'A' }]);
    expect(csv).toBe('A\r\n"has, comma"');
  });

  it('doubles internal quotes and wraps the value in quotes', () => {
    const csv = toCsv([{ a: 'has "quote"' }], [{ key: 'a', header: 'A' }]);
    expect(csv).toBe('A\r\n"has ""quote"""');
  });

  it('quotes a value containing a newline', () => {
    const csv = toCsv([{ a: 'line1\nline2' }], [{ key: 'a', header: 'A' }]);
    expect(csv).toContain('"line1\nline2"');
  });

  it('renders null and undefined as empty strings, not the literal text', () => {
    const csv = toCsv([{ a: null, b: undefined }], [
      { key: 'a', header: 'A' },
      { key: 'b', header: 'B' },
    ]);
    expect(csv).toBe('A,B\r\n,');
  });

  it('supports a computed value() column instead of a plain key', () => {
    const csv = toCsv([{ x: 5 }], [{ header: 'Computed', value: (row) => row.x * 2 }]);
    expect(csv).toBe('Computed\r\n10');
  });

  it('produces just the header line for an empty row set', () => {
    const csv = toCsv([], [{ key: 'a', header: 'A' }]);
    expect(csv).toBe('A');
  });

  it('does not quote a plain value with no special characters', () => {
    const csv = toCsv([{ a: 'plain' }], [{ key: 'a', header: 'A' }]);
    expect(csv).toBe('A\r\nplain');
  });
});

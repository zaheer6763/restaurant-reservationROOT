/**
 * Converts an array of flat objects into a CSV string. No external
 * dependency — the escaping rules needed here are simple (RFC 4180:
 * wrap in quotes and double up internal quotes if the value contains a
 * comma, quote, or newline).
 */
const escapeCsvValue = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * @param {Array<Object>} rows
 * @param {Array<{key: string, header: string}>} columns
 */
const toCsv = (rows, columns) => {
  const headerLine = columns.map((col) => escapeCsvValue(col.header)).join(',');
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsvValue(col.value ? col.value(row) : row[col.key])).join(',')
  );
  return [headerLine, ...lines].join('\r\n');
};

module.exports = { toCsv };

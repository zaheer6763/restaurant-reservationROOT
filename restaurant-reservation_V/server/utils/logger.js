const winston = require('winston');

// env is required lazily-safe: logger must exist before env validation
// logs in some edge cases, so we avoid a circular require by reading
// process.env directly here with sane fallbacks.
const NODE_ENV = process.env.NODE_ENV || 'development';
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack }) => {
    return `${ts} [${level}]: ${stack || message}`;
  })
);

const prodFormat = combine(timestamp(), errors({ stack: true }), json());

const logger = winston.createLogger({
  level: LOG_LEVEL,
  format: NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [new winston.transports.Console()],
  exitOnError: false,
});

/**
 * Stream adapter so Morgan (HTTP request logging) can pipe into Winston.
 */
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

module.exports = logger;

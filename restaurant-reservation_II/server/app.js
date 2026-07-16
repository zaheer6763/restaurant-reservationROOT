const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');

const env = require('./config/env');
const logger = require('./utils/logger');
const apiRouter = require('./routes');
const notFound = require('./middlewares/notFound');
const globalErrorHandler = require('./middlewares/errorHandler');
const requestId = require('./middlewares/requestId');
const { apiLimiter } = require('./middlewares/rateLimiter');

const app = express();

// Trust first proxy (needed for correct client IPs behind Render/Heroku/Nginx, and for rate-limit + secure cookies)
app.set('trust proxy', 1);

// ---- Request correlation (must be first, so every subsequent log line — including
// Morgan's — can be tied back to a single request) ----
app.use(requestId);

// ---- Security middlewares ----
app.use(
  helmet({
    // This is a pure JSON API consumed by a separate frontend origin
    // (never serves HTML/scripts itself), so the default same-origin
    // Cross-Origin-Resource-Policy would be overly strict for no
    // security benefit here — explicitly widen it rather than leaving
    // the interaction with CORS implicit.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600, // cache preflight (OPTIONS) responses for 10 minutes
  })
);
app.use(mongoSanitize()); // strips $ / . operators from req.body/query/params to prevent NoSQL injection
app.use(hpp()); // collapses duplicate query params (?status=a&status=b) to a single value, preventing HTTP parameter pollution

// ---- Body & cookie parsing ----
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ---- Performance ----
app.use(compression());

// ---- Logging ----
morgan.token('id', (req) => req.id);
const morganFormat =
  env.NODE_ENV === 'production'
    ? ':id :remote-addr :method :url :status :res[content-length] - :response-time ms ":referrer" ":user-agent"'
    : ':id :method :url :status :response-time ms';
app.use(
  morgan(morganFormat, {
    stream: logger.stream,
    skip: () => env.NODE_ENV === 'test',
  })
);

// ---- Rate limiting (applied to all /api routes) ----
app.use('/api', apiLimiter);

// ---- Routes ----
app.use('/api', apiRouter);

// ---- 404 + Global error handler (must be last) ----
app.use(notFound);
app.use(globalErrorHandler);

module.exports = app;

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');

const env = require('./config/env');
const logger = require('./utils/logger');
const apiRouter = require('./routes');
const notFound = require('./middlewares/notFound');
const globalErrorHandler = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimiter');

const app = express();

// Trust first proxy (needed for correct client IPs behind Render/Heroku/Nginx, and for rate-limit + secure cookies)
app.set('trust proxy', 1);

// ---- Security middlewares ----
app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(mongoSanitize()); // strips $ / . operators from req.body/query/params to prevent NoSQL injection

// ---- Body & cookie parsing ----
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ---- Performance ----
app.use(compression());

// ---- Logging ----
app.use(
  morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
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

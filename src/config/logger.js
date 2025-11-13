/**
 * Winston Logger Configuration
 * Structured logging for production and development
 */

const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');

// Define log levels
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
};

// Define colors for each level
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
};

winston.addColors(colors);

// Define log format
const format = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
    winston.format.colorize({ all: true }),
    winston.format.printf((info) => `${info.timestamp} ${info.level}: ${info.message}`)
);

// Define transports
const transports = [
    // Console transport
    new winston.transports.Console({
        format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),

    // Error log file
    new DailyRotateFile({
        filename: path.join('logs', 'error-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        level: 'error',
        maxSize: '20m',
        maxFiles: '14d',
        format: winston.format.combine(winston.format.uncolorize(), winston.format.json()),
    }),

    // Combined log file
    new DailyRotateFile({
        filename: path.join('logs', 'combined-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        maxSize: '20m',
        maxFiles: '14d',
        format: winston.format.combine(winston.format.uncolorize(), winston.format.json()),
    }),
];

// Create the logger
const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
    levels,
    format,
    transports,
});

// Helper functions for structured logging
logger.logError = (message, error, context = {}) => {
    logger.error(`${message}`, {
        error: error.message,
        stack: error.stack,
        ...context,
    });
};

logger.logAuth = (message, userId, context = {}) => {
    logger.info(`[AUTH] ${message}`, {
        userId,
        timestamp: new Date().toISOString(),
        ...context,
    });
};

logger.logSecurity = (message, context = {}) => {
    logger.warn(`[SECURITY] ${message}`, {
        timestamp: new Date().toISOString(),
        ...context,
    });
};

logger.logTransaction = (message, transactionId, context = {}) => {
    logger.info(`[TRANSACTION] ${message}`, {
        transactionId,
        timestamp: new Date().toISOString(),
        ...context,
    });
};

logger.logApi = (method, path, statusCode, duration, context = {}) => {
    const level = statusCode >= 400 ? 'warn' : 'http';
    logger[level](`${method} ${path} ${statusCode} - ${duration}ms`, context);
};

module.exports = logger;

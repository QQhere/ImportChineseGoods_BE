const rateLimit = require('express-rate-limit');

// ============================================
// ⚠️ DEVELOPMENT MODE - RATE LIMITING DISABLED
// ============================================
// Set to true to disable rate limiting during development
const DISABLE_RATE_LIMIT = true;

/**
 * Rate limiter for login endpoints
 * Prevents brute force attacks
 */
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: DISABLE_RATE_LIMIT ? 10000 : 5, // DEV: 10000 | PROD: 5 requests per windowMs
    message: {
        EC: -1,
        EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
        DT: null,
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skipSuccessfulRequests: true, // Don't count successful requests
    skip: (req) => DISABLE_RATE_LIMIT, // Skip rate limiting in dev mode
    handler: (req, res) => {
        console.warn(`Rate limit exceeded for IP: ${req.ip} on ${req.path}`);
        res.status(429).json({
            EC: -1,
            EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
            DT: null,
        });
    },
});

/**
 * Rate limiter for general API endpoints
 * More lenient than login limiter
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: DISABLE_RATE_LIMIT ? 10000 : 100, // DEV: 10000 | PROD: 100 requests per windowMs
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu từ địa chỉ IP này. Vui lòng thử lại sau.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => DISABLE_RATE_LIMIT, // Skip rate limiting in dev mode
});

/**
 * Strict rate limiter for sensitive operations
 * (e.g., password reset, email verification)
 */
const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: DISABLE_RATE_LIMIT ? 10000 : 3, // DEV: 10000 | PROD: 3 requests per hour
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu. Vui lòng thử lại sau 1 giờ.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => DISABLE_RATE_LIMIT, // Skip rate limiting in dev mode
});

/**
 * Rate limiter for transaction/payment endpoints
 */
const transactionLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: DISABLE_RATE_LIMIT ? 10000 : 10, // DEV: 10000 | PROD: 10 transactions per 10 minutes
    message: {
        EC: -1,
        EM: 'Quá nhiều giao dịch. Vui lòng thử lại sau 10 phút.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => DISABLE_RATE_LIMIT, // Skip rate limiting in dev mode
});

module.exports = {
    loginLimiter,
    apiLimiter,
    strictLimiter,
    transactionLimiter,
};

/**
 * ============================================
 * ⚠️ IMPORTANT - DEVELOPMENT CONFIGURATION
 * ============================================
 *
 * Rate limiting is currently DISABLED for development.
 *
 * To ENABLE rate limiting (for production):
 * 1. Change line 7: const DISABLE_RATE_LIMIT = false;
 * 2. Restart the server
 *
 * Production Limits:
 * - loginLimiter: 5 requests per 15 minutes
 * - apiLimiter: 100 requests per 15 minutes
 * - strictLimiter: 3 requests per hour
 * - transactionLimiter: 10 requests per 10 minutes
 *
 * Development Limits (current):
 * - All limiters: 10000 requests (effectively unlimited)
 *
 * REMEMBER: Set DISABLE_RATE_LIMIT = false before deploying to production!
 * ============================================
 */

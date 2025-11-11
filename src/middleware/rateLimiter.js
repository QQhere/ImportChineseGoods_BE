const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for login endpoints
 * Prevents brute force attacks
 */
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
        EC: -1,
        EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
        DT: null
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skipSuccessfulRequests: true, // Don't count successful requests
    handler: (req, res) => {
        console.warn(`Rate limit exceeded for IP: ${req.ip} on ${req.path}`);
        res.status(429).json({
            EC: -1,
            EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
            DT: null
        });
    }
});

/**
 * Rate limiter for general API endpoints
 * More lenient than login limiter
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu từ địa chỉ IP này. Vui lòng thử lại sau.',
        DT: null
    },
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * Strict rate limiter for sensitive operations
 * (e.g., password reset, email verification)
 */
const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Limit each IP to 3 requests per hour
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu. Vui lòng thử lại sau 1 giờ.',
        DT: null
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
});

/**
 * Rate limiter for transaction/payment endpoints
 */
const transactionLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 10, // Limit each IP to 10 transactions per 10 minutes
    message: {
        EC: -1,
        EM: 'Quá nhiều giao dịch. Vui lòng thử lại sau 10 phút.',
        DT: null
    },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = {
    loginLimiter,
    apiLimiter,
    strictLimiter,
    transactionLimiter
};

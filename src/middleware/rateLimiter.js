const rateLimit = require('express-rate-limit');

const DISABLE_RATE_LIMIT = true;

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 5,
    message: {
        EC: -1,
        EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => DISABLE_RATE_LIMIT,
    handler: (req, res) => {
        console.warn(`Rate limit exceeded for IP: ${req.ip} on ${req.path}`);
        res.status(429).json({
            EC: -1,
            EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
            DT: null,
        });
    },
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 100,
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu từ địa chỉ IP này. Vui lòng thử lại sau.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => DISABLE_RATE_LIMIT,
});

const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 3,
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu. Vui lòng thử lại sau 1 giờ.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => DISABLE_RATE_LIMIT,
});

const transactionLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 10,
    message: {
        EC: -1,
        EM: 'Quá nhiều giao dịch. Vui lòng thử lại sau 10 phút.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => DISABLE_RATE_LIMIT,
});

module.exports = {
    loginLimiter,
    apiLimiter,
    strictLimiter,
    transactionLimiter,
};

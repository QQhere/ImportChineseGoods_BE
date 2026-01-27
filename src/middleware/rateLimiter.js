const rateLimit = require('express-rate-limit');

const DISABLE_RATE_LIMIT = false;

const loginLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 5,
    message: {
        EC: -1,
        EM: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 60 giây.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req) => DISABLE_RATE_LIMIT,
    handler: (req, res) => {
        const retryAfter = Math.ceil(res.getHeader('Retry-After') || 60);
        console.warn(`Rate limit exceeded for IP: ${req.ip} on ${req.path}`);
        res.status(429).json({
            EC: -1,
            EM: `Quá nhiều lần đăng nhập thất bại (tối đa 5 lần/phút). Vui lòng thử lại sau ${retryAfter} giây.`,
            DT: { retryAfter },
        });
    },
});

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: DISABLE_RATE_LIMIT ? 10000 : 100,
    message: {
        EC: -1,
        EM: 'Quá nhiều yêu cầu từ địa chỉ IP này. Vui lòng thử lại sau 60 giây.',
        DT: null,
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => DISABLE_RATE_LIMIT,
    handler: (req, res) => {
        const retryAfter = Math.ceil(res.getHeader('Retry-After') || 60);
        res.status(429).json({
            EC: -1,
            EM: `Quá nhiều yêu cầu (tối đa 100 lần/phút). Vui lòng thử lại sau ${retryAfter} giây.`,
            DT: { retryAfter },
        });
    },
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
    handler: (req, res) => {
        const retryAfter = Math.ceil(res.getHeader('Retry-After') || 3600);
        const minutes = Math.ceil(retryAfter / 60);
        res.status(429).json({
            EC: -1,
            EM: `Quá nhiều yêu cầu (tối đa 3 lần/giờ). Vui lòng thử lại sau ${minutes} phút.`,
            DT: { retryAfter },
        });
    },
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
    handler: (req, res) => {
        const retryAfter = Math.ceil(res.getHeader('Retry-After') || 600);
        const minutes = Math.ceil(retryAfter / 60);
        res.status(429).json({
            EC: -1,
            EM: `Quá nhiều giao dịch (tối đa 10 lần/10 phút). Vui lòng thử lại sau ${minutes} phút.`,
            DT: { retryAfter },
        });
    },
});

module.exports = {
    loginLimiter,
    apiLimiter,
    strictLimiter,
    transactionLimiter,
};

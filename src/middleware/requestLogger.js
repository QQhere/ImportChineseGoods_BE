const logger = require('../config/logger');

const requestLogger = (req, res, next) => {
    const startTime = Date.now();

    logger.http(`Incoming ${req.method} ${req.url}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
    });

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const { method, url } = req;
        const { statusCode } = res;

        logger.logApi(method, url, statusCode, duration, {
            ip: req.ip,
            userId: req.user?.id,
            userRole: req.user?.role,
        });
    });

    next();
};

module.exports = requestLogger;

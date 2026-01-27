require('dotenv').config();
const jwt = require('jsonwebtoken');
const authorizationService = require('../services/authorizationService');

const whiteLists = [
    '/',
    '/customer/login',
    '/customer/register',
    '/customer/forgot-password',
    '/customer/reset-password',
    '/employee/login',
    '/employee/refresh',
    '/oauth/google',
    '/oauth/google/callback',
    '/auth/refresh',
    '/payment/momo/ipn',
    '/payment/momo/callback',
];

const auth = async (req, res, next) => {
    const isWhitelisted = whiteLists.some((path) => {
        return req.path === path || req.path.startsWith(path + '/');
    });

    if (isWhitelisted) {
        return next();
    }

    let token = req.cookies?.access_token;

    if (!token && req.headers && req.headers.authorization) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({
            EC: -1,
            EM: 'Token không hợp lệ hoặc chưa được cung cấp',
            DT: null,
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, async (err, user) => {
        if (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({
                    EC: -2,
                    EM: 'Access token đã hết hạn, vui lòng refresh token',
                    DT: { tokenExpired: true },
                });
            }

            return res.status(403).json({
                EC: -1,
                EM: 'Token không hợp lệ',
                DT: null,
            });
        }
        req.user = user;

        if (user.role) {
            req.user.userType = 'employee';
            try {
                req.user.permissions = await authorizationService.getEffectivePermissionsMap(
                    user.id,
                    user.role
                );
            } catch (error) {
                console.error('Error loading permissions:', error);
                req.user.permissions = {};
            }
        } else {
            req.user.userType = 'customer';
        }

        next();
    });
};

module.exports = auth;

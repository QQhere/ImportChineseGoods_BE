require('dotenv').config();
const jwt = require('jsonwebtoken');
const authorizationService = require('../services/authorizationService');

const auth = async (req, res, next) => {
    const whiteLists = ['/', '/customer/login', '/customer/register', '/employee/login'];

    if (whiteLists.includes(req.path)) {
        return next();
    }

    // Try to get token from HTTP-only cookie first, then fallback to Authorization header
    let token = req.cookies?.access_token;

    // Fallback to Authorization header for backward compatibility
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

    // Verify token
    jwt.verify(token, process.env.JWT_SECRET, async (err, user) => {
        if (err) {
            return res.status(403).json({
                EC: -1,
                EM: 'Token hết hạn hoặc không hợp lệ',
                DT: null,
            });
        }
        req.user = user;

        // Xác định userType dựa trên có role hay không
        // Employee có role, customer không có role
        if (user.role) {
            req.user.userType = 'employee';
            // Load permissions cho employee dạng map { "orders.view": true, ... }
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

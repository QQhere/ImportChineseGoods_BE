require('dotenv').config();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sequelize = require('../config');
const RefreshToken = sequelize.models.RefreshToken;

const ACCESS_TOKEN_EXPIRE = process.env.ACCESS_TOKEN_EXPIRE || '15m';
const REFRESH_TOKEN_EXPIRE = process.env.REFRESH_TOKEN_EXPIRE || '30d';

// Parse REFRESH_TOKEN_EXPIRE to milliseconds
const parseExpireToMs = (expire) => {
    const match = expire.match(/^(\d+)([smhd])$/);
    if (!match) return 30 * 24 * 60 * 60 * 1000; // default 30 days
    const value = parseInt(match[1]);
    const unit = match[2];
    switch (unit) {
        case 's': return value * 1000;
        case 'm': return value * 60 * 1000;
        case 'h': return value * 60 * 60 * 1000;
        case 'd': return value * 24 * 60 * 60 * 1000;
        default: return 30 * 24 * 60 * 60 * 1000;
    }
};
const REFRESH_TOKEN_EXPIRE_MS = parseExpireToMs(REFRESH_TOKEN_EXPIRE);

const generateAccessToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: ACCESS_TOKEN_EXPIRE,
    });
};

const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString('hex');
};

const hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

const createRefreshToken = async (userId, userType, deviceInfo = null, ipAddress = null) => {
    const refreshToken = generateRefreshToken();
    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRE_MS);

    await RefreshToken.create({
        token_hash: tokenHash,
        user_id: userId.toString(),
        user_type: userType,
        expires_at: expiresAt,
        device_info: deviceInfo,
        ip_address: ipAddress,
    });

    return refreshToken;
};

const verifyRefreshToken = async (refreshToken) => {
    const tokenHash = hashToken(refreshToken);

    const storedToken = await RefreshToken.findOne({
        where: {
            token_hash: tokenHash,
            is_revoked: false,
        },
    });

    if (!storedToken) {
        return null;
    }

    if (storedToken.isExpired()) {
        await storedToken.destroy();
        return null;
    }

    await storedToken.update({ last_used_at: new Date() });

    return {
        userId: storedToken.user_id,
        userType: storedToken.user_type,
        tokenId: storedToken.id,
    };
};

const rotateRefreshToken = async (oldRefreshToken, deviceInfo = null, ipAddress = null) => {
    const tokenHash = hashToken(oldRefreshToken);

    // Tìm token (bao gồm cả đã revoked để detect reuse)
    const storedToken = await RefreshToken.findOne({
        where: {
            token_hash: tokenHash,
        },
    });

    if (!storedToken) {
        return null;
    }

    // SECURITY: Phát hiện token reuse - token đã bị revoked nhưng vẫn được sử dụng
    // Đây có thể là dấu hiệu của hacker đang cố sử dụng token bị đánh cắp
    if (storedToken.is_revoked) {
        // Revoke TẤT CẢ token của user này (buộc đăng nhập lại trên mọi thiết bị)
        await revokeAllUserTokens(storedToken.user_id, storedToken.user_type);

        return {
            error: 'TOKEN_REUSE_DETECTED',
            userId: storedToken.user_id,
            userType: storedToken.user_type,
        };
    }

    if (storedToken.isExpired()) {
        await storedToken.destroy();
        return null;
    }

    await storedToken.update({ is_revoked: true });

    const newRefreshToken = await createRefreshToken(
        storedToken.user_id,
        storedToken.user_type,
        deviceInfo || storedToken.device_info,
        ipAddress || storedToken.ip_address
    );

    return {
        refreshToken: newRefreshToken,
        userId: storedToken.user_id,
        userType: storedToken.user_type,
    };
};

const revokeRefreshToken = async (refreshToken) => {
    const tokenHash = hashToken(refreshToken);

    const result = await RefreshToken.update(
        { is_revoked: true },
        { where: { token_hash: tokenHash } }
    );

    return result[0] > 0;
};

const revokeAllUserTokens = async (userId, userType) => {
    const result = await RefreshToken.update(
        { is_revoked: true },
        {
            where: {
                user_id: userId.toString(),
                user_type: userType,
                is_revoked: false,
            },
        }
    );

    return result[0];
};

const getUserSessions = async (userId, userType) => {
    const { Op } = require('sequelize');

    const sessions = await RefreshToken.findAll({
        where: {
            user_id: userId.toString(),
            user_type: userType,
            is_revoked: false,
            expires_at: { [Op.gt]: new Date() },
        },
        attributes: ['id', 'device_info', 'ip_address', 'created_at', 'last_used_at'],
        order: [['last_used_at', 'DESC']],
    });

    return sessions;
};

const cleanupExpiredTokens = async () => {
    const { Op } = require('sequelize');

    const result = await RefreshToken.destroy({
        where: {
            [Op.or]: [{ expires_at: { [Op.lt]: new Date() } }, { is_revoked: true }],
        },
    });

    return result;
};

const generateTokensForLogin = async (user, userType, req) => {
    const accessTokenPayload = {
        id: user.id,
        name: user.name,
        email: user.email,
    };

    if (userType === 'employee') {
        accessTokenPayload.username = user.username;
        accessTokenPayload.role = user.role;
    }

    const accessToken = generateAccessToken(accessTokenPayload);
    const deviceInfo = req.headers['user-agent'] || null;
    const ipAddress = req.ip || req.connection?.remoteAddress || null;
    const refreshToken = await createRefreshToken(user.id, userType, deviceInfo, ipAddress);

    return { accessToken, refreshToken };
};

const ACCESS_TOKEN_EXPIRE_MS = parseExpireToMs(ACCESS_TOKEN_EXPIRE);

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    createRefreshToken,
    verifyRefreshToken,
    rotateRefreshToken,
    revokeRefreshToken,
    revokeAllUserTokens,
    getUserSessions,
    cleanupExpiredTokens,
    generateTokensForLogin,
    ACCESS_TOKEN_EXPIRE,
    REFRESH_TOKEN_EXPIRE,
    ACCESS_TOKEN_EXPIRE_MS,
    REFRESH_TOKEN_EXPIRE_MS,
};

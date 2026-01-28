require('dotenv').config();
const passport = require('../config/passport');
const oauthService = require('../services/oauthService');
const { handleServiceResponse } = require('../utils/responseWrapper');
const logger = require('../config/logger');
const crypto = require('crypto');
const { ACCESS_TOKEN_EXPIRE_MS, REFRESH_TOKEN_EXPIRE_MS } = require('../services/tokenService');

const generateErrorId = () => crypto.randomBytes(8).toString('hex');

const getCookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
});

const googleAuth = passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
});

const googleCallback = (req, res, next) => {
    const failureRedirect = process.env.OAUTH_FAILURE_REDIRECT;

    if (req.query.error) {
        const errorMessage =
            req.query.error === 'access_denied' ? 'Đăng nhập bị hủy' : 'Lỗi xác thực Google';
        return res.redirect(`${failureRedirect}&message=${encodeURIComponent(errorMessage)}`);
    }

    passport.authenticate('google', async (err, customer, info) => {
        try {
            const successRedirect = process.env.OAUTH_SUCCESS_REDIRECT;

            logger.logAuth('Google OAuth callback', customer?.id || 'unknown', {
                hasError: !!err,
                hasCustomer: !!customer,
                infoMessage: info?.message,
            });

            if (err) {
                logger.logError('Google OAuth authentication error', err);

                let errorMessage = err.message || 'Lỗi xác thực Google';
                if (err.message?.includes('Malformed auth code') || err.message?.includes('invalid_grant')) {
                    errorMessage = 'Mã xác thực đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.';
                }

                return res.redirect(`${failureRedirect}&message=${encodeURIComponent(errorMessage)}`);
            }

            if (!customer) {
                const message = info?.message || 'Đăng nhập thất bại';
                logger.warn(`OAuth callback: No customer returned - ${message}`);
                return res.redirect(`${failureRedirect}&message=${encodeURIComponent(message)}`);
            }

            const { accessToken, refreshToken } = await oauthService.generateOAuthTokens(
                customer,
                req
            );

            logger.logAuth('OAuth tokens generated', customer.id);

            res.cookie('access_token', accessToken, getCookieOptions(ACCESS_TOKEN_EXPIRE_MS));
            res.cookie('refresh_token', refreshToken, getCookieOptions(REFRESH_TOKEN_EXPIRE_MS));

            if (!customer.phone) {
                const redirectUrl = `${process.env.FRONTEND_URL}/customer/information?complete=true&oauth_success=true`;
                return res.redirect(redirectUrl);
            }

            const redirectUrl = new URL(successRedirect);
            redirectUrl.searchParams.set('oauth_success', 'true');
            return res.redirect(redirectUrl.toString());
        } catch (error) {
            const errorId = generateErrorId();
            logger.logError(`Google callback error [${errorId}]`, error);
            return res.redirect(process.env.OAUTH_FAILURE_REDIRECT);
        }
    })(req, res, next);
};

const linkAccount = async (req, res) => {
    try {
        const { provider, providerId, email, accessToken, refreshToken, profileData } = req.body;

        if (!provider || !providerId) {
            return res.status(400).json({
                EC: -1,
                EM: 'Thiếu thông tin provider',
                DT: null,
            });
        }

        const result = await oauthService.linkOAuthAccount(req.user.id, {
            provider,
            providerId,
            email,
            accessToken,
            refreshToken,
            profileData,
        });

        return res.status(result.success ? 200 : 400).json({
            EC: result.success ? 0 : -1,
            EM: result.message,
            DT: null,
        });
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Link account error [${errorId}]`, error, { customerId: req.user?.id });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi liên kết tài khoản. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

const unlinkAccount = async (req, res) => {
    try {
        const { provider } = req.params;

        if (!provider) {
            return res.status(400).json({
                EC: -1,
                EM: 'Thiếu thông tin provider',
                DT: null,
            });
        }

        const result = await oauthService.unlinkOAuthAccount(req.user.id, provider);

        return res.status(result.success ? 200 : 400).json({
            EC: result.success ? 0 : -1,
            EM: result.message,
            DT: null,
        });
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Unlink account error [${errorId}]`, error, { customerId: req.user?.id });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi hủy liên kết. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

const getLinkedProviders = async (req, res) => {
    try {
        const result = await oauthService.getLinkedProviders(req.user.id);

        return res.status(200).json({
            EC: 0,
            EM: 'Lấy thông tin thành công',
            DT: result.providers,
        });
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Get providers error [${errorId}]`, error, { customerId: req.user?.id });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi lấy thông tin. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

module.exports = {
    googleAuth,
    googleCallback,
    linkAccount,
    unlinkAccount,
    getLinkedProviders,
};

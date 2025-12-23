require('dotenv').config();
const passport = require('../config/passport');
const oauthService = require('../services/oauthService');
const { handleServiceResponse } = require('../utils/responseWrapper');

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

            console.log('OAuth callback - err:', err);
            console.log('OAuth callback - customer:', customer?.id || customer);
            console.log('OAuth callback - info:', info);

            if (err) {
                console.error('Google OAuth error:', err);
                return res.redirect(`${failureRedirect}&message=${encodeURIComponent(err.message)}`);
            }

            if (!customer) {
                const message = info?.message || 'Đăng nhập thất bại';
                console.log('No customer, redirecting with message:', message);
                return res.redirect(`${failureRedirect}&message=${encodeURIComponent(message)}`);
            }

            const { accessToken, refreshToken } = await oauthService.generateOAuthTokens(
                customer,
                req
            );

            console.log('OAuth - Generated tokens for customer:', customer.id);
            console.log('OAuth - Customer phone:', customer.phone);

            res.cookie('access_token', accessToken, getCookieOptions(15 * 60 * 1000));
            res.cookie('refresh_token', refreshToken, getCookieOptions(30 * 24 * 60 * 60 * 1000));

            if (!customer.phone) {
                const redirectUrl = `${process.env.FRONTEND_URL}/customer/information?complete=true&oauth_success=true`;
                console.log('OAuth - Redirecting to complete profile:', redirectUrl);
                return res.redirect(redirectUrl);
            }

            const redirectUrl = new URL(successRedirect);
            redirectUrl.searchParams.set('oauth_success', 'true');
            console.log('OAuth - Redirecting to success:', redirectUrl.toString());
            return res.redirect(redirectUrl.toString());
        } catch (error) {
            console.error('Google callback error:', error);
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
        console.error('Link account error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi liên kết tài khoản',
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
        console.error('Unlink account error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi hủy liên kết',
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
        console.error('Get providers error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi lấy thông tin',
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

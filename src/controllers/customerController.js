const {
    createCustomerService,
    loginCustomerService,
    getAllCustomerService,
    updateCustomerService,
    deleteCustomerService,
    changePasswordService,
    getCustomerByIdService,
    searchCustomerService,
    editInfoService,
    refreshTokenService,
    logoutService,
    forgotPasswordService,
    resetPasswordService,
    getCustomerInfoService,
} = require('../services/customerService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');
const emailService = require('../services/emailService');
const { ACCESS_TOKEN_EXPIRE_MS, REFRESH_TOKEN_EXPIRE_MS } = require('../services/tokenService');

const getCookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
});

const createCustomer = async (req, res) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await createCustomerService(req.body);
    return handleServiceResponse(res, result);
};

const handleLogin = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await loginCustomerService(req.body, req);

    if (result.EC === 0 && result.DT?.access_token) {
        res.cookie('access_token', result.DT.access_token, getCookieOptions(ACCESS_TOKEN_EXPIRE_MS));
        res.cookie('refresh_token', result.DT.refresh_token, getCookieOptions(REFRESH_TOKEN_EXPIRE_MS));

        return res.status(result.status || 200).json({
            EC: result.EC,
            EM: result.EM,
            DT: {
                user: result.DT.user,
            },
        });
    }

    return handleServiceResponse(res, result);
};

const getAllCustomer = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await getAllCustomerService(page, pageSize, req.user);
    return handleServiceResponse(res, result);
};

const getCustomerById = async (req, res) => {
    const result = await getCustomerByIdService(req.params.id || req.user.id);
    return handleServiceResponse(res, result);
};

const updateCustomer = async (req, res) => {
    const data = {
        employee_id: req.body?.employee_id,
        purchase_discount: req.body?.purchase_discount,
        shipping_discount: req.body?.shipping_discount,
        note: req.body?.note,
        deposit_rate: req.body?.deposit_rate,
    };

    if (
        data.purchase_discount < 0 ||
        data.purchase_discount > 100 ||
        data.shipping_discount < 0 ||
        data.shipping_discount > 100 ||
        data.deposit_rate < 0 ||
        data.deposit_rate > 100
    ) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }
    const result = await updateCustomerService(req.params.id, data);
    return handleServiceResponse(res, result);
};

const deleteCustomer = async (req, res) => {
    const result = await deleteCustomerService(req.params.id);
    return handleServiceResponse(res, result);
};

const searchCustomer = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await searchCustomerService(req.query, page, pageSize, req.user);
    return handleServiceResponse(res, result);
};

const editInfo = async (req, res) => {
    const data = {
        name: req.body?.name,
        email: req.body?.email,
        phone: req.body?.phone,
        address: req.body?.address,
        avatar: req.body?.avatar,
    };

    const result = await editInfoService(req.user, data);
    return handleServiceResponse(res, result);
};

const changePassword = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await changePasswordService(req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const handleLogout = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refresh_token;
        await logoutService(refreshToken);

        const clearOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
        };

        res.clearCookie('access_token', clearOptions);
        res.clearCookie('refresh_token', clearOptions);

        return res.status(200).json({
            EC: 0,
            EM: 'Đăng xuất thành công',
            DT: null,
        });
    } catch (error) {
        return res.status(500).json({
            EC: -1,
            EM: 'Đăng xuất thất bại',
            DT: null,
        });
    }
};

const handleRefreshToken = async (req, res) => {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
        return res.status(401).json({
            EC: -1,
            EM: 'Refresh token không được cung cấp',
            DT: null,
        });
    }

    const result = await refreshTokenService(refreshToken, req);

    if (result.EC === 0) {
        res.cookie('access_token', result.DT.access_token, getCookieOptions(ACCESS_TOKEN_EXPIRE_MS));
        res.cookie('refresh_token', result.DT.refresh_token, getCookieOptions(REFRESH_TOKEN_EXPIRE_MS));

        return res.status(200).json({
            EC: 0,
            EM: result.EM,
            DT: { user_type: result.DT.user_type },
        });
    }

    // Clear cookies for any error
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');

    // Token reuse detected - return 403 with special code
    if (result.EC === -3) {
        return res.status(403).json(result);
    }

    return res.status(401).json(result);
};

const handleForgotPassword = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return badRequestResponse(res, 'Email là bắt buộc');
    }

    const result = await forgotPasswordService(email);

    if (result.DT?.resetToken) {
        try {
            const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${result.DT.resetToken}`;
            await emailService.sendPasswordResetEmail(result.DT.email, result.DT.name, resetUrl);
        } catch (error) {
            console.error('Error sending password reset email:', error);
        }
    }

    return res.status(200).json({
        EC: 0,
        EM: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu',
        DT: null,
    });
};

const handleResetPassword = async (req, res) => {
    const { token, password } = req.body;

    if (!token || !password) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await resetPasswordService(token, password);
    return handleServiceResponse(res, result);
};

const getCustomerInfo = async (req, res) => {
    const result = await getCustomerInfoService(req.user.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createCustomer,
    handleLogin,
    handleLogout,
    handleRefreshToken,
    handleForgotPassword,
    handleResetPassword,
    getCustomerInfo,
    getAllCustomer,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
    editInfo,
    changePassword,
    searchCustomer,
};

const {
    createEmployeeService,
    loginEmployeeService,
    getAllEmployeeService,
    updateEmployeeService,
    deleteEmployeeService,
    changePasswordService,
    getEmployeeByIdService,
    searchEmployeeService,
    editInfoService,
    refreshTokenService,
    logoutService,
} = require('../services/employeeService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');
const { ACCESS_TOKEN_EXPIRE_MS, REFRESH_TOKEN_EXPIRE_MS } = require('../services/tokenService');

const getCookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
});

const createEmployee = async (req, res) => {
    const { name, email, username, phone, password, role } = req.body;
    if (!name || !email || !username || !phone || !password || !role) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await createEmployeeService(req.body);
    return handleServiceResponse(res, result);
};

const handleLogin = async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await loginEmployeeService(req.body, req);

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

const getAllEmployee = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await getAllEmployeeService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getEmployeeById = async (req, res) => {
    const result = await getEmployeeByIdService(req.params.id, req.user);
    return handleServiceResponse(res, result);
};

const updateEmployee = async (req, res) => {
    if (req.body.password) {
        return badRequestResponse(res, 'Không thể cập nhật mật khẩu thông qua endpoint này');
    }
    const result = await updateEmployeeService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteEmployee = async (req, res) => {
    const result = await deleteEmployeeService(req.params.id);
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

const searchEmployee = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await searchEmployeeService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const editInfo = async (req, res) => {
    const data = {
        name: req.body?.name,
        email: req.body?.email,
        phone: req.body?.phone,
        avatar: req.body?.avatar,
        id: req.user.id,
    };

    const result = await editInfoService(data);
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

module.exports = {
    createEmployee,
    handleLogin,
    handleLogout,
    handleRefreshToken,
    getAllEmployee,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    changePassword,
    editInfo,
    searchEmployee,
};

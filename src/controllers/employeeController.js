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
} = require('../services/employeeService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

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

    const result = await loginEmployeeService(req.body);

    // If login successful, set HTTP-only cookie
    if (result.EC === 0 && result.DT?.access_token) {
        const cookieOptions = {
            httpOnly: true, // Cannot be accessed by JavaScript
            secure: process.env.NODE_ENV === 'production', // HTTPS only in production
            sameSite: 'lax', // CSRF protection
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
        };

        res.cookie('access_token', result.DT.access_token, cookieOptions);

        // Remove token from response body for security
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
        // Clear the HTTP-only cookie
        res.clearCookie('access_token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
        });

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

module.exports = {
    createEmployee,
    handleLogin,
    handleLogout,
    getAllEmployee,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    changePassword,
    editInfo,
    searchEmployee,
};

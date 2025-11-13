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
} = require('../services/customerService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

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

    const result = await loginCustomerService(req.body);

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
        const responseData = {
            ...result.DT,
            access_token: undefined, // Don't send token in response
        };

        return res.status(result.status || 200).json({
            EC: result.EC,
            EM: result.EM,
            DT: {
                user: responseData.user,
            },
        });
    }

    return handleServiceResponse(res, result);
};

const getAllCustomer = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await getAllCustomerService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getCustomerById = async (req, res) => {
    const result = await getCustomerByIdService(req.params.id || req.user.id);
    return handleServiceResponse(res, result);
};

const updateCustomer = async (req, res) => {
    const data = {
        sales_id: req.body?.sales_id,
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

    const result = await searchCustomerService(req.query, page, pageSize);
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
    createCustomer,
    handleLogin,
    handleLogout,
    getAllCustomer,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
    editInfo,
    changePassword,
    searchCustomer,
};

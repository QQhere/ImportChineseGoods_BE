const express = require('express');
const {
    createCustomer,
    handleLogin,
    handleLogout,
    getAllCustomer,
    editInfo,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
    changePassword,
    searchCustomer,
} = require('../../controllers/customerController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const { loginLimiter, strictLimiter } = require('../../middleware/rateLimiter');
const {
    validateCustomerRegistration,
    validateCustomerLogin,
    validateChangePassword,
} = require('../../middleware/validators/authValidator');

const router = express.Router(); // /v1/api

// Employee: xem danh sách khách hàng - cần quyền customers.view
router.get(
    '/',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    getAllCustomer
);
// Public: đăng ký khách hàng mới
router.post('/register', strictLimiter, validateCustomerRegistration, createCustomer);
// Public: đăng nhập khách hàng
router.post('/login', loginLimiter, validateCustomerLogin, handleLogin);
// Customer: đăng xuất
router.post('/logout', checkRole('include', ['customer']), handleLogout);
// Employee: tìm kiếm khách hàng - cần quyền customers.view
router.get(
    '/search',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    searchCustomer
);
// Customer: xem thông tin của mình
router.get('/customer', checkRole('include', ['customer']), getCustomerById);
// Employee: xem chi tiết khách hàng - cần quyền customers.view
router.get(
    '/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    getCustomerById
);
// Customer: tự chỉnh sửa thông tin
router.patch('/edit-info', checkRole('include', ['customer']), editInfo);
// Đổi mật khẩu
router.patch('/change-password', validateChangePassword, changePassword);
// Employee: cập nhật thông tin khách hàng - cần quyền customers.edit
router.patch(
    '/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.CUSTOMERS.EDIT),
    updateCustomer
);
// Admin: khóa/mở khóa khách hàng - cần quyền customers.delete
router.patch(
    '/lock/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.CUSTOMERS.DELETE),
    deleteCustomer
);

module.exports = router;

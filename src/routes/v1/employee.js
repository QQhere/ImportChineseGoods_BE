const express = require('express');
const {
    createEmployee,
    handleLogin,
    handleLogout,
    getAllEmployee,
    getEmployeeById,
    editInfo,
    updateEmployee,
    deleteEmployee,
    changePassword,
    searchEmployee,
} = require('../../controllers/employeeController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const { loginLimiter, strictLimiter } = require('../../middleware/rateLimiter');

const router = express.Router(); // /v1/api

// Xem danh sách nhân viên - cần quyền employees.view
router.get(
    '/',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    getAllEmployee
);
// Tạo nhân viên mới - cần quyền employees.create
router.post(
    '/register',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.EMPLOYEES.CREATE),
    strictLimiter,
    createEmployee
);
// Đăng nhập - public cho employee
router.post('/login', loginLimiter, handleLogin);
// Đăng xuất
router.post('/logout', checkRole('exclude', ['customer']), handleLogout);
// Tìm kiếm nhân viên - cần quyền employees.view
router.get(
    '/search',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    searchEmployee
);
// Xem chi tiết nhân viên - cần quyền employees.view (hoặc xem chính mình)
router.get('/:id', checkRole('exclude', ['customer']), getEmployeeById);
// Tự chỉnh sửa thông tin của mình
router.patch('/edit-info', checkRole('exclude', ['customer']), editInfo);
// Khóa/mở khóa nhân viên - cần quyền employees.delete
router.patch(
    '/lock/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.EMPLOYEES.DELETE),
    deleteEmployee
);
// Đổi mật khẩu (của chính mình)
router.patch('/change-password', checkRole('exclude', ['customer']), changePassword);
// Cập nhật thông tin nhân viên khác - cần quyền employees.edit
router.patch(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.EMPLOYEES.EDIT),
    updateEmployee
);

module.exports = router;

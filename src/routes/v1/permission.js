const express = require('express');
const router = express.Router();
const permissionController = require('../../controllers/permissionController');
const { checkPermission, checkRole } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

// Lấy permissions của user đang đăng nhập (không cần check permission)
router.get('/me', permissionController.getMyPermissions);

// Lấy danh sách tất cả permissions trong hệ thống
router.get('/all', checkRole('admin'), permissionController.getAllPermissions);

// Lấy permissions theo role
router.get('/roles', checkRole('admin'), permissionController.getRolePermissions);

// Cập nhật permissions cho role
router.put('/roles/:role', checkRole('admin'), permissionController.updateRolePermissions);

// Lấy permissions của một employee
router.get(
    '/employees/:employeeId',
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    permissionController.getEmployeePermissions
);

// Cập nhật custom permissions cho employee
router.put(
    '/employees/:employeeId',
    checkRole('admin'),
    permissionController.updateEmployeePermissions
);

// Reset permissions của employee về mặc định
router.delete(
    '/employees/:employeeId',
    checkRole('admin'),
    permissionController.resetEmployeePermissions
);

// Seed default permissions (chỉ admin)
router.post('/seed', checkRole('admin'), permissionController.seedPermissions);

// Initialize permissions nếu table trống (không cần auth, chỉ chạy khi empty)
router.post('/init', permissionController.initPermissions);

module.exports = router;

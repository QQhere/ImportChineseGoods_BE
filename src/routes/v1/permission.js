const express = require('express');
const router = express.Router();
const permissionController = require('../../controllers/permissionController');
const { checkPermission, checkRole } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

router.get('/me', permissionController.getMyPermissions);
router.get('/all', checkRole('admin'), permissionController.getAllPermissions);
router.get('/roles', checkRole('admin'), permissionController.getRolePermissions);
router.put('/roles/:role', checkRole('admin'), permissionController.updateRolePermissions);
router.get(
    '/employees/:employeeId',
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    permissionController.getEmployeePermissions
);
router.put(
    '/employees/:employeeId',
    checkRole('admin'),
    permissionController.updateEmployeePermissions
);
router.delete(
    '/employees/:employeeId',
    checkRole('admin'),
    permissionController.resetEmployeePermissions
);
router.post('/seed', checkRole('admin'), permissionController.seedPermissions);
router.post('/init', permissionController.initPermissions);

module.exports = router;

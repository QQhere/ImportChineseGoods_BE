const express = require('express');
const {
    createEmployee,
    handleLogin,
    handleLogout,
    handleRefreshToken,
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

const router = express.Router();

router.get(
    '/',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    getAllEmployee
);
router.post(
    '/register',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.EMPLOYEES.CREATE),
    strictLimiter,
    createEmployee
);
router.post('/login', loginLimiter, handleLogin);
router.post('/refresh', handleRefreshToken);
router.post('/logout', checkRole('exclude', ['customer']), handleLogout);
router.get(
    '/search',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.EMPLOYEES.VIEW),
    searchEmployee
);
router.get('/:id', checkRole('exclude', ['customer']), getEmployeeById);
router.patch('/edit-info', checkRole('exclude', ['customer']), editInfo);
router.patch(
    '/lock/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.EMPLOYEES.DELETE),
    deleteEmployee
);
router.patch('/change-password', checkRole('exclude', ['customer']), changePassword);
router.patch(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.EMPLOYEES.EDIT),
    updateEmployee
);

module.exports = router;

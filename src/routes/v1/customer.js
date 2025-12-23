const express = require('express');
const {
    createCustomer,
    handleLogin,
    handleLogout,
    handleRefreshToken,
    handleForgotPassword,
    handleResetPassword,
    getCustomerInfo,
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

const router = express.Router();

router.get(
    '/',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    getAllCustomer
);
router.post('/register', strictLimiter, validateCustomerRegistration, createCustomer);
router.post('/login', loginLimiter, validateCustomerLogin, handleLogin);
router.post('/logout', checkRole('include', ['customer']), handleLogout);
router.post('/forgot-password', strictLimiter, handleForgotPassword);
router.post('/reset-password', handleResetPassword);
router.get(
    '/search',
    checkRole('exclude', ['customer']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    searchCustomer
);
router.get('/customer', checkRole('include', ['customer']), getCustomerById);
router.get(
    '/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.CUSTOMERS.VIEW),
    getCustomerById
);
router.patch('/edit-info', checkRole('include', ['customer']), editInfo);
router.patch('/change-password', validateChangePassword, changePassword);
router.patch(
    '/:id',
    checkRole('include', ['admin', 'accountant']),
    checkPermission(PERMISSIONS.CUSTOMERS.EDIT),
    updateCustomer
);
router.patch(
    '/lock/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.CUSTOMERS.DELETE),
    deleteCustomer
);

module.exports = router;

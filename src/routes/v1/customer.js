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
const { loginLimiter, strictLimiter } = require('../../middleware/rateLimiter');
const {
    validateCustomerRegistration,
    validateCustomerLogin,
    validateChangePassword,
} = require('../../middleware/validators/authValidator');

const router = express.Router(); // /v1/api

router.get('/', checkRole('exclude', ['customer']), getAllCustomer);
router.post('/register', strictLimiter, validateCustomerRegistration, createCustomer);
router.post('/login', loginLimiter, validateCustomerLogin, handleLogin);
router.post('/logout', checkRole('include', ['customer']), handleLogout);
router.get('/search', checkRole('exclude', ['customer']), searchCustomer);
router.get('/customer', checkRole('include', ['customer']), getCustomerById);
router.get('/:id', checkRole('include', ['admin', 'accountant']), getCustomerById);
router.patch('/edit-info', checkRole('include', ['customer']), editInfo);
router.patch('/change-password', validateChangePassword, changePassword);
router.patch('/:id', checkRole('include', ['admin', 'accountant']), updateCustomer);
router.patch('/lock/:id', checkRole('include', ['admin']), deleteCustomer);

module.exports = router;

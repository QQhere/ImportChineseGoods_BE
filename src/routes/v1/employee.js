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
const { loginLimiter, strictLimiter } = require('../../middleware/rateLimiter');

const router = express.Router(); // /v1/api

router.get('/', checkRole('include', ['admin', 'accountant']), getAllEmployee);
router.post('/register', checkRole('include', ['admin']), strictLimiter, createEmployee);
router.post('/login', loginLimiter, handleLogin);
router.post('/logout', checkRole('exclude', ['customer']), handleLogout);
router.get('/search', checkRole('exclude', ['customer']), searchEmployee);
router.get('/:id', checkRole('exclude', ['customer']), getEmployeeById);
router.patch('/edit-info', checkRole('exclude', ['customer']), editInfo);
router.patch('/lock/:id', checkRole('include', ['admin', 'accountant']), deleteEmployee);
router.patch('/change-password', checkRole('exclude', ['customer']), changePassword);
router.patch('/:id', checkRole('include', ['admin']), updateEmployee);

module.exports = router;

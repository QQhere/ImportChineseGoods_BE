const express = require('express');
const {
    createConsignment,
    getAllConsignment,
    getConsignmentByCustomerId,
    getConsignmentById,
    queryConsignment,
    updateConsignment,
    cancelConsignment,
    customerCancelConsignment,
    deleteConsignment,
    confirmConsignmentPayment,
    getConsignmentPaymentHistory,
} = require('../../controllers/consignmentController');
const checkRole = require('../../middleware/checkRole');
const {
    validateCreateConsignment,
    validateUpdateConsignment,
    validatePagination,
} = require('../../middleware/validators/consignmentValidator');

const router = express.Router(); // /v1/api

router.get('/', checkRole('exclude', ['customer']), validatePagination, getAllConsignment);
router.post('/new', validateCreateConsignment, createConsignment);
router.get('/query', validatePagination, queryConsignment);
router.get('/customer', validatePagination, getConsignmentByCustomerId);
router.get('/:id', getConsignmentById);
router.patch('/cancel/:id', checkRole('include', ['admin']), cancelConsignment);
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelConsignment);
router.patch(
    '/:id',
    checkRole('exclude', ['customer']),
    validateUpdateConsignment,
    updateConsignment
);
router.delete('/:id', checkRole('include', ['customer']), deleteConsignment);

// Payment API
router.post(
    '/:id/confirm-payment',
    checkRole('include', ['admin', 'accountant']),
    confirmConsignmentPayment
);

// Payment history
router.get(
    '/:id/payment-history',
    checkRole('exclude', ['warehouse']),
    getConsignmentPaymentHistory
);

module.exports = router;

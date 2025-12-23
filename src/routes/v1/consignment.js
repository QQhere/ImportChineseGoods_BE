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
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const {
    validateCreateConsignment,
    validateUpdateConsignment,
    validatePagination,
} = require('../../middleware/validators/consignmentValidator');

const router = express.Router();

router.get(
    '/',
    checkPermission(PERMISSIONS.CONSIGNMENTS.VIEW),
    validatePagination,
    getAllConsignment
);
router.post('/new', validateCreateConsignment, createConsignment);
router.get('/query', validatePagination, queryConsignment);
router.get('/customer', validatePagination, getConsignmentByCustomerId);
router.get('/:id', getConsignmentById);
router.patch('/cancel/:id', checkPermission(PERMISSIONS.CONSIGNMENTS.CANCEL), cancelConsignment);
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelConsignment);
router.patch(
    '/:id',
    checkPermission(PERMISSIONS.CONSIGNMENTS.EDIT),
    validateUpdateConsignment,
    updateConsignment
);
router.delete('/:id', checkRole('include', ['customer']), deleteConsignment);

router.post(
    '/:id/confirm-payment',
    checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE),
    confirmConsignmentPayment
);

router.get(
    '/:id/payment-history',
    checkPermission([PERMISSIONS.CONSIGNMENTS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW]),
    getConsignmentPaymentHistory
);

module.exports = router;

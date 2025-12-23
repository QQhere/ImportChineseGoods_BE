const express = require('express');
const {
    withdrawTransaction,
    createTransaction,
    getTransactionsByStatus,
    depositTransaction,
    approveTransaction,
    cancelTransaction,
    getAllTransation,
    getTransactionByCustomerId,
    queryTransaction,
    updateRecordDate,
    getRevenueReport,
} = require('../../controllers/transactionController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const { transactionLimiter } = require('../../middleware/rateLimiter');
const {
    validateWithdraw,
    validateCreateTransaction,
    validateApproveTransaction,
    validateDeposit,
} = require('../../middleware/validators/transactionValidator');

const router = express.Router();

router.get('/', checkPermission(PERMISSIONS.TRANSACTIONS.VIEW), getAllTransation);
router.get(
    '/customer/:customerId',
    checkPermission(PERMISSIONS.TRANSACTIONS.VIEW),
    getTransactionByCustomerId
);
router.get('/my-transactions', checkRole('include', ['customer']), queryTransaction);
router.post('/my-cancel/:id', checkRole('include', ['customer']), cancelTransaction);
router.post(
    '/withdraw',
    checkRole('include', ['customer']),
    transactionLimiter,
    validateWithdraw,
    withdrawTransaction
);
router.post(
    '/deposit/:orderId',
    checkRole('include', ['customer']),
    transactionLimiter,
    validateDeposit,
    depositTransaction
);
router.post(
    '/approve/:id',
    checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE),
    validateApproveTransaction,
    approveTransaction
);
router.post('/cancel/:id', checkPermission(PERMISSIONS.TRANSACTIONS.DELETE), cancelTransaction);
router.post(
    '/new',
    checkPermission(PERMISSIONS.TRANSACTIONS.CREATE),
    transactionLimiter,
    validateCreateTransaction,
    createTransaction
);
router.get(
    '/status/:status',
    checkPermission(PERMISSIONS.TRANSACTIONS.VIEW),
    getTransactionsByStatus
);
router.get('/query', checkPermission(PERMISSIONS.TRANSACTIONS.VIEW), queryTransaction);

router.get('/revenue-report', checkPermission(PERMISSIONS.STATISTICS.VIEW), getRevenueReport);

router.put('/:id/record-date', checkPermission(PERMISSIONS.TRANSACTIONS.EDIT), updateRecordDate);

module.exports = router;

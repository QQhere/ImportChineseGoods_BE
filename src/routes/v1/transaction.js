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
const { transactionLimiter } = require('../../middleware/rateLimiter');
const {
    validateWithdraw,
    validateCreateTransaction,
    validateApproveTransaction,
    validateDeposit,
} = require('../../middleware/validators/transactionValidator');

const router = express.Router(); // /v1/api

router.get('/', checkRole('exclude', ['customer', 'warehouse']), getAllTransation);
router.get(
    '/customer/:customerId',
    checkRole('exclude', ['warehouse']),
    getTransactionByCustomerId
);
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
    checkRole('include', ['admin', 'accountant']),
    validateApproveTransaction,
    approveTransaction
);
router.post('/cancel/:id', checkRole('exclude', ['warehouse']), cancelTransaction);
router.post(
    '/new',
    checkRole('include', ['admin', 'accountant']),
    transactionLimiter,
    validateCreateTransaction,
    createTransaction
);
router.get('/status/:status', checkRole('exclude', ['customer']), getTransactionsByStatus);
router.get('/query', checkRole('exclude', ['warehouse']), queryTransaction);

// Báo cáo doanh thu
router.get('/revenue-report', checkRole('include', ['admin', 'accountant']), getRevenueReport);

// Cập nhật ngày ghi nhận doanh thu
router.put('/:id/record-date', checkRole('include', ['admin', 'accountant']), updateRecordDate);

module.exports = router;

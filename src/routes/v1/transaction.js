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

const router = express.Router(); // /v1/api

// Employee: xem tất cả giao dịch - cần quyền transactions.view
router.get('/', checkPermission(PERMISSIONS.TRANSACTIONS.VIEW), getAllTransation);
// Employee: xem giao dịch của khách hàng - cần quyền transactions.view
router.get(
    '/customer/:customerId',
    checkPermission(PERMISSIONS.TRANSACTIONS.VIEW),
    getTransactionByCustomerId
);
// Customer: tạo yêu cầu rút tiền
router.post(
    '/withdraw',
    checkRole('include', ['customer']),
    transactionLimiter,
    validateWithdraw,
    withdrawTransaction
);
// Customer: đặt cọc cho đơn hàng
router.post(
    '/deposit/:orderId',
    checkRole('include', ['customer']),
    transactionLimiter,
    validateDeposit,
    depositTransaction
);
// Employee: duyệt giao dịch - cần quyền transactions.approve
router.post(
    '/approve/:id',
    checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE),
    validateApproveTransaction,
    approveTransaction
);
// Employee: hủy giao dịch - cần quyền transactions.delete
router.post('/cancel/:id', checkPermission(PERMISSIONS.TRANSACTIONS.DELETE), cancelTransaction);
// Employee: tạo giao dịch mới (nạp/rút tiền cho khách) - cần quyền transactions.create
router.post(
    '/new',
    checkPermission(PERMISSIONS.TRANSACTIONS.CREATE),
    transactionLimiter,
    validateCreateTransaction,
    createTransaction
);
// Employee: xem giao dịch theo trạng thái - cần quyền transactions.view
router.get(
    '/status/:status',
    checkPermission(PERMISSIONS.TRANSACTIONS.VIEW),
    getTransactionsByStatus
);
// Query giao dịch - cần quyền transactions.view
router.get('/query', checkPermission(PERMISSIONS.TRANSACTIONS.VIEW), queryTransaction);

// Báo cáo doanh thu - cần quyền statistics.view
router.get('/revenue-report', checkPermission(PERMISSIONS.STATISTICS.VIEW), getRevenueReport);

// Cập nhật ngày ghi nhận doanh thu - cần quyền transactions.edit
router.put('/:id/record-date', checkPermission(PERMISSIONS.TRANSACTIONS.EDIT), updateRecordDate);

module.exports = router;

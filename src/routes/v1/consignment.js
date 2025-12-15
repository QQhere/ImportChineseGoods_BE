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

const router = express.Router(); // /v1/api

// Employee: xem tất cả đơn ký gửi - cần quyền consignments.view
router.get(
    '/',
    checkPermission(PERMISSIONS.CONSIGNMENTS.VIEW),
    validatePagination,
    getAllConsignment
);
// Customer/Employee: tạo đơn ký gửi mới
router.post('/new', validateCreateConsignment, createConsignment);
// Query đơn ký gửi
router.get('/query', validatePagination, queryConsignment);
// Customer: xem đơn ký gửi của mình
router.get('/customer', validatePagination, getConsignmentByCustomerId);
// Xem chi tiết đơn ký gửi
router.get('/:id', getConsignmentById);
// Employee: hủy đơn ký gửi - cần quyền consignments.cancel
router.patch('/cancel/:id', checkPermission(PERMISSIONS.CONSIGNMENTS.CANCEL), cancelConsignment);
// Customer: hủy đơn ký gửi của mình
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelConsignment);
// Employee: cập nhật đơn ký gửi - cần quyền consignments.edit
router.patch(
    '/:id',
    checkPermission(PERMISSIONS.CONSIGNMENTS.EDIT),
    validateUpdateConsignment,
    updateConsignment
);
// Customer: xóa đơn ký gửi (chỉ trạng thái draft)
router.delete('/:id', checkRole('include', ['customer']), deleteConsignment);

// Payment API - cần quyền transactions.approve
router.post(
    '/:id/confirm-payment',
    checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE),
    confirmConsignmentPayment
);

// Payment history - cần quyền consignments.view hoặc transactions.view
router.get(
    '/:id/payment-history',
    checkPermission([PERMISSIONS.CONSIGNMENTS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW]),
    getConsignmentPaymentHistory
);

module.exports = router;

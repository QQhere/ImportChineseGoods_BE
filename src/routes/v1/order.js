const express = require('express');
const {
    createOrder,
    getAllOrder,
    getOrderByCustomerId,
    getOrderById,
    queryOrder,
    updateOrder,
    cancelOrder,
    customerCancelOrder,
    assignContractCode,
    assignBOL,
    approveOrder,
    updateOrderDestinationWarehouse,
    updateOrderSourceWarehouse,
    confirmOrderPayment,
    createOrderRefund,
    getOrderPaymentHistory,
    getOrderRefundHistory,
} = require('../../controllers/orderController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const {
    validateCreateOrder,
    validateUpdateOrder,
    validateAssignContractCode,
    validateAssignBOL,
    validatePagination,
} = require('../../middleware/validators/orderValidator');

const router = express.Router(); // /v1/api

// Employee: xem tất cả đơn hàng - cần quyền orders.view
router.get('/', checkPermission(PERMISSIONS.ORDERS.VIEW), validatePagination, getAllOrder);

// Customer: tạo đơn hàng mới
router.post('/new', checkRole('include', ['customer']), validateCreateOrder, createOrder);

// Query đơn hàng (customer xem của mình, employee xem tất cả)
router.get('/query', validatePagination, queryOrder);

// Customer: xem đơn hàng của mình
router.get(
    '/customer',
    checkRole('include', ['customer']),
    validatePagination,
    getOrderByCustomerId
);

// Xem chi tiết đơn hàng
router.get('/:id', getOrderById);

// Employee: hủy đơn hàng - cần quyền orders.cancel
router.patch('/cancel/:id', checkPermission(PERMISSIONS.ORDERS.CANCEL), cancelOrder);

// Customer: hủy đơn hàng của mình
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelOrder);

// Employee: gán mã hợp đồng - cần quyền orders.edit
router.patch(
    '/assign-contract-code/:id',
    checkPermission(PERMISSIONS.ORDERS.EDIT),
    validateAssignContractCode,
    assignContractCode
);

// Employee: gán mã vận đơn - cần quyền orders.edit
router.patch(
    '/assign-bol/:id',
    checkPermission(PERMISSIONS.ORDERS.EDIT),
    validateAssignBOL,
    assignBOL
);

// Employee: duyệt đơn hàng - cần quyền orders.approve
router.patch('/approve/:id', checkPermission(PERMISSIONS.ORDERS.APPROVE), approveOrder);

// Khách hàng cập nhật kho đích (chỉ khi status chưa ordered)
router.patch(
    '/:id/destination-warehouse',
    checkRole('include', ['customer']),
    updateOrderDestinationWarehouse
);

// Nhân viên cập nhật kho nguồn (chỉ khi status chưa ordered) - cần quyền orders.edit
router.patch(
    '/:id/source-warehouse',
    checkPermission(PERMISSIONS.ORDERS.EDIT),
    updateOrderSourceWarehouse
);

// Employee: cập nhật đơn hàng - cần quyền orders.edit
router.patch('/:id', checkPermission(PERMISSIONS.ORDERS.EDIT), validateUpdateOrder, updateOrder);

// Payment & Refund APIs
// Xác nhận thanh toán đơn hàng - cần quyền transactions.approve
router.post(
    '/:id/confirm-payment',
    checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE),
    confirmOrderPayment
);

// Tạo hoàn tiền cho đơn hàng - cần quyền transactions.create
router.post('/:id/refund', checkPermission(PERMISSIONS.TRANSACTIONS.CREATE), createOrderRefund);

// Lấy lịch sử thanh toán của đơn hàng - cần quyền orders.view hoặc transactions.view
router.get(
    '/:id/payment-history',
    checkPermission([PERMISSIONS.ORDERS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW]),
    getOrderPaymentHistory
);

// Lấy lịch sử hoàn tiền của đơn hàng - cần quyền orders.view hoặc transactions.view
router.get(
    '/:id/refund-history',
    checkPermission([PERMISSIONS.ORDERS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW]),
    getOrderRefundHistory
);

module.exports = router;

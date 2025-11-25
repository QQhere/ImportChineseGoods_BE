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
} = require('../../controllers/orderController');
const checkRole = require('../../middleware/checkRole');
const {
    validateCreateOrder,
    validateUpdateOrder,
    validateAssignContractCode,
    validateAssignBOL,
    validatePagination,
} = require('../../middleware/validators/orderValidator');

const router = express.Router(); // /v1/api

router.get('/', checkRole('exclude', ['customer']), validatePagination, getAllOrder);
router.post('/new', checkRole('include', ['customer']), validateCreateOrder, createOrder);
router.get('/query', validatePagination, queryOrder);
router.get('/customer', validatePagination, getOrderByCustomerId);
router.get('/:id', getOrderById);
router.patch('/cancel/:id', checkRole('exclude', ['customer', 'warehouse']), cancelOrder);
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelOrder);
router.patch(
    '/assign-contract-code/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateAssignContractCode,
    assignContractCode
);
router.patch(
    '/assign-bol/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateAssignBOL,
    assignBOL
);
router.patch('/approve/:id', checkRole('exclude', ['customer', 'warehouse']), approveOrder);

// Khách hàng cập nhật kho đích (chỉ khi status chưa ordered)
router.patch(
    '/:id/destination-warehouse',
    checkRole('include', ['customer']),
    updateOrderDestinationWarehouse
);

// Nhân viên cập nhật kho nguồn (chỉ khi status chưa ordered)
router.patch(
    '/:id/source-warehouse',
    checkRole('exclude', ['customer', 'warehouse']),
    updateOrderSourceWarehouse
);

router.patch(
    '/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateUpdateOrder,
    updateOrder
);

module.exports = router;

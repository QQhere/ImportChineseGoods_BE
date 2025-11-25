const express = require('express');
const {
    receiveOrderAtWarehouse,
    transferOrderBetweenWarehouses,
    getOrderWarehouseTracking,
    getOrdersInWarehouse,
} = require('../../controllers/warehouseTrackingController');
const checkRole = require('../../middleware/checkRole');

const router = express.Router(); // /v1/api/warehouse-tracking

// All routes require admin or employee role
router.all('*', checkRole('include', ['admin', 'employee']));

// Ghi nhận đơn hàng đã đến kho
router.post('/receive', receiveOrderAtWarehouse);

// Chuyển đơn hàng giữa các kho
router.post('/transfer', transferOrderBetweenWarehouses);

// Lấy lịch sử tracking của đơn hàng
router.get('/order/:orderId', getOrderWarehouseTracking);

// Lấy danh sách đơn hàng trong kho
router.get('/warehouse/:warehouseId/orders', getOrdersInWarehouse);

module.exports = router;
